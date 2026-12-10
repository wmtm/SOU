import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, lt } from "drizzle-orm";
import Decimal from "decimal.js";
import { db, schema } from "@/db";
import type { Ctx } from "@/lib/session";
import { loadPortfolio, daysSince } from "@/lib/data";
import { allocation, ROUTE_TO_MIX } from "@/lib/money/portfolio";
import { minEfficientAmount, monthKey, potsAfter, shiftMonth, PLAN_KEYS, type PlanKey } from "@/lib/money/plan";
import { FEE_PRESETS } from "@/content/fee-presets";
import { FACTS_BY_ID } from "@/content/facts";
import { MRA_USD_FALLBACK } from "@/content/fx";
import { MONTHLY_CHECKLIST } from "@/content/monthly-checklist";
import { OPEN_STATUSES } from "@/content/labels";
import { canDecide } from "@/lib/charter";

const MIX_TO_ROUTE: Record<PlanKey, string> = { gov: "gov", funds: "funds", local: "sem", global: "global" };

export type MinimumInfo = {
  key: PlanKey;
  value: string | null;
  source: "vous" | "frais" | "aucun";
  presetLabel: string | null;
  explain: string;
  toVerify: boolean;
  factIds: string[];
  /** minimum computed from the fee preset, whatever the household chose */
  computed: string | null;
};

/** Minimum purchase per route: the household's own value, else computed from the fee preset. */
export function minimumsFor(h: Ctx["household"], usdRate: string): Record<PlanKey, MinimumInfo> {
  const own = (h.planMinimums ?? {}) as Partial<Record<PlanKey, number>>;
  const out = {} as Record<PlanKey, MinimumInfo>;
  for (const k of PLAN_KEYS) {
    const preset = FEE_PRESETS.find((p) => p.route === MIX_TO_ROUTE[k]);
    const factIds = preset?.factIds ?? [];
    const toVerify = factIds.some((id) => FACTS_BY_ID[id]?.status === "a_verifier");
    const m = preset && !preset.placeholder ? minEfficientAmount(preset.build(Number(usdRate)), h.feeAlertPct) : null;
    // A minimum of Rs 1 means a pure percentage fee under the alert: no need to group purchases.
    const noGrouping = Boolean(m && m.lte(1));
    const computed = m && !noGrouping ? m.toFixed(0) : null;
    if (own[k] != null) {
      out[k] = { key: k, value: String(own[k]), source: "vous", presetLabel: preset?.label ?? null, explain: "Minimum saisi par vous.", toVerify: false, factIds, computed };
    } else if (preset && !preset.placeholder) {
      out[k] = {
        computed,
        key: k,
        value: computed,
        source: "frais",
        presetLabel: preset.label,
        explain: noGrouping
          ? `Frais en pourcentage (${preset.label}) sous votre seuil de ${Number(h.feeAlertPct)} % : pas besoin de regrouper les achats. Le fonds peut avoir son propre minimum de souscription : vérifiez sa fiche.`
          : m
          ? `Montant à partir duquel les frais (${preset.label}) restent sous votre seuil d'alerte de ${Number(h.feeAlertPct)} %.`
          : `Avec ce barème, les frais dépassent toujours votre seuil de ${Number(h.feeAlertPct)} %.`,
        toVerify,
        factIds,
      };
    } else {
      out[k] = {
        key: k,
        value: null,
        source: "aucun",
        presetLabel: preset?.label ?? null,
        explain: "Barème non confirmé : saisissez le minimum que votre courtier vous a indiqué (ou celui où ses frais restent raisonnables pour vous).",
        toVerify: true,
        factIds,
        computed,
      };
    }
  }
  return out;
}

export async function loadPlan(ctx: Ctx, month: string) {
  const h = ctx.household;
  const p = await loadPortfolio(h.id);
  const usdRate = p.fx.USD ? String(p.fx.USD.rate) : MRA_USD_FALLBACK;
  const current: Record<PlanKey, string> = { gov: "0", funds: "0", local: "0", global: "0" };
  if (p.result) {
    for (const a of allocation(p.result.holdings, p.instMap, "route")) {
      const k = ROUTE_TO_MIX[a.key] as PlanKey | undefined;
      if (k) current[k] = new Decimal(current[k]).add(a.value).toFixed(2);
    }
  }
  const [plan] = await db.select().from(schema.monthPlan).where(and(eq(schema.monthPlan.householdId, h.id), eq(schema.monthPlan.month, month)));
  const [previous] = await db
    .select()
    .from(schema.monthPlan)
    .where(and(eq(schema.monthPlan.householdId, h.id), lt(schema.monthPlan.month, month)))
    .orderBy(desc(schema.monthPlan.month))
    .limit(1);
  const carried = previous ? potsAfter(previous.lines) : null;
  const checks = await db
    .select()
    .from(schema.monthCheck)
    .where(and(eq(schema.monthCheck.householdId, h.id), eq(schema.monthCheck.month, month)))
    .orderBy(asc(schema.monthCheck.doneAt));

  // Automatic detection from what is already recorded.
  const monthTxns = p.txns.filter((t) => t.date.startsWith(month));
  const isCurrent = month === monthKey();
  const held = p.result?.holdings.filter((x) => x.quantity.gt(0)) ?? [];
  const stale = held.filter((x) => !x.priceDate || daysSince(x.priceDate) > h.stalePriceDays);
  const openDecisions = await db
    .select()
    .from(schema.decision)
    .where(and(eq(schema.decision.householdId, h.id), inArray(schema.decision.status, ["en_attente"])));
  const toAnswer = openDecisions.filter((d) => canDecide(d, ctx.user.id, ctx.members.length));
  const today = new Date().toISOString().slice(0, 10);
  const openReqs = await db.select().from(schema.request).where(and(eq(schema.request.householdId, h.id), inArray(schema.request.status, OPEN_STATUSES)));
  const dueFollowUps = openReqs.filter((r) => r.followUpDate && r.followUpDate <= today);

  const auto: Record<string, { done: boolean; hint: string }> = {
    plan: plan ? { done: true, hint: `Validé par ${plan.validatedByName}` } : { done: false, hint: "Pas encore validé" },
    depot: monthTxns.some((t) => t.type === "depot" || (t.type === "achat" && t.externalFunding))
      ? { done: true, hint: "Versement trouvé dans les transactions" }
      : { done: false, hint: "Aucun versement enregistré ce mois" },
    achat: monthTxns.some((t) => t.type === "achat")
      ? { done: true, hint: `${monthTxns.filter((t) => t.type === "achat").length} achat(s) enregistré(s)` }
      : { done: false, hint: "Aucun achat enregistré ce mois" },
    cours: !isCurrent
      ? { done: false, hint: "" }
      : held.length && stale.length === 0
        ? { done: true, hint: "Tous les cours sont à jour" }
        : { done: false, hint: held.length ? `${stale.length} cours à mettre à jour` : "Aucun placement détenu" },
    decisions: { done: false, hint: toAnswer.length ? `${toAnswer.length} décision(s) attendent votre réponse` : openDecisions.length ? `${openDecisions.length} décision(s) en attente` : "" },
    demarches: { done: false, hint: dueFollowUps.length ? `${dueFollowUps.length} relance(s) à faire` : openReqs.length ? `${openReqs.length} démarche(s) en cours` : "" },
  };
  const items = MONTHLY_CHECKLIST.map((it) => {
    const tick = checks.find((c) => c.item === it.key) ?? null;
    const a = it.auto ? auto[it.auto] : null;
    return { ...it, tick, autoDone: Boolean(a?.done), hint: a?.hint ?? "", done: Boolean(tick) || Boolean(a?.done) };
  });

  return {
    month,
    portfolio: p,
    current,
    usdRate,
    usdFallback: !p.fx.USD,
    minimums: minimumsFor(h, usdRate),
    plan: plan ?? null,
    previous: previous ?? null,
    carried,
    items,
    doneCount: items.filter((i) => i.done).length,
  };
}

/** Light version for the dashboard. */
export async function checklistProgress(householdId: string, month: string) {
  const [checks, [plan]] = await Promise.all([
    db.select({ item: schema.monthCheck.item }).from(schema.monthCheck).where(and(eq(schema.monthCheck.householdId, householdId), eq(schema.monthCheck.month, month))),
    db.select({ id: schema.monthPlan.id }).from(schema.monthPlan).where(and(eq(schema.monthPlan.householdId, householdId), eq(schema.monthPlan.month, month))),
  ]);
  const txns = await db
    .select({ type: schema.txn.type, ext: schema.txn.externalFunding })
    .from(schema.txn)
    .where(and(eq(schema.txn.householdId, householdId), isNull(schema.txn.deletedAt), gte(schema.txn.date, month + "-01"), lt(schema.txn.date, shiftMonth(month, 1) + "-01")));
  const ticked = new Set(checks.map((c) => c.item));
  if (plan) ticked.add("plan");
  if (txns.some((t) => t.type === "depot" || (t.type === "achat" && t.ext))) ticked.add("depot");
  if (txns.some((t) => t.type === "achat")) ticked.add("achats");
  const done = MONTHLY_CHECKLIST.filter((i) => ticked.has(i.key)).length;
  return { done, total: MONTHLY_CHECKLIST.length, planValidated: Boolean(plan) };
}
