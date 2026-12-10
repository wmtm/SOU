"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { loadPlan } from "@/lib/plan-data";
import { isMonthKey, monthLabel, planRow, shiftMonth, monthKey, splitContribution, PLAN_KEYS, type PlanKey } from "@/lib/money/plan";
import { parseAmount } from "@/lib/money/format";
import { MONTHLY_CHECKLIST } from "@/content/monthly-checklist";
import { MIX_LABELS } from "@/content/onboarding";
import type { PlanLine, TargetMix } from "@/db/schema";

export type PlanState = { error?: string; ok?: string } | undefined;

const ACTION_FR = { acheter: "acheter", mettre_de_cote: "mettre de côté", rien: "rien" } as const;

function refresh(month: string) {
  revalidatePath("/plan");
  revalidatePath("/");
  void month;
}

/** Only this month, next month, or past months can be planned. */
function allowedMonth(m: string) {
  return isMonthKey(m) && m <= shiftMonth(monthKey(), 1);
}

export async function validatePlan(_: PlanState, fd: FormData): Promise<PlanState> {
  const ctx = await requireHousehold();
  const month = String(fd.get("month") ?? "");
  if (!allowedMonth(month)) return { error: "Mois invalide." };
  const target = ctx.household.targetMix as TargetMix | null;
  if (!target) return { error: "Définissez d'abord votre répartition cible (questionnaire Bienvenue)." };
  const amount = parseAmount(String(fd.get("amount") ?? ""));
  if (amount == null || Number(amount) < 0) return { error: "Indiquez le montant de ce mois (0 si vous sautez ce mois)." };
  if (Number(amount) > 10_000_000) return { error: "Montant trop élevé." };
  const pots = {} as Record<PlanKey, string>;
  for (const k of PLAN_KEYS) {
    const v = parseAmount(String(fd.get(`pot_${k}`) ?? "0")) ?? "0";
    if (Number(v) < 0) return { error: "Un montant mis de côté ne peut pas être négatif." };
    pots[k] = v;
  }
  // Recompute on the server with the same rules as the preview.
  const data = await loadPlan(ctx, month);
  const shares = splitContribution(amount, target, data.current);
  const lines: PlanLine[] = PLAN_KEYS.map((k) => {
    const r = planRow(k, shares[k], pots[k], data.minimums[k].value);
    return { key: k, share: r.share.toFixed(0), potBefore: r.potBefore.toFixed(0), minimum: r.minimum?.toFixed(0) ?? null, action: r.action, amount: r.amount.toFixed(0) };
  });
  const note = String(fd.get("note") ?? "").trim().slice(0, 1000) || null;
  const summaryLines = lines.filter((l) => l.action !== "rien").map((l) => `${MIX_LABELS[l.key]} : ${ACTION_FR[l.action]} Rs ${Number(l.amount).toLocaleString("fr-FR")}`);
  await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(schema.monthPlan).where(and(eq(schema.monthPlan.householdId, ctx.household.id), eq(schema.monthPlan.month, month)));
    const values = { amount, lines, note, validatedBy: ctx.user.id, validatedByName: ctx.actor.name, validatedAt: new Date() };
    let pid = existing?.id;
    if (existing) {
      await tx.update(schema.monthPlan).set(values).where(eq(schema.monthPlan.id, existing.id));
    } else {
      pid = nanoid(16);
      await tx.insert(schema.monthPlan).values({ id: pid, householdId: ctx.household.id, month, demo: ctx.isDemo, ...values });
    }
    await logActivity(tx, {
      householdId: ctx.household.id,
      actor: ctx.actor,
      type: "plan",
      entity: "month_plan",
      entityId: pid,
      summary: `${ctx.actor.name} a ${existing ? "mis à jour" : "validé"} le plan de ${monthLabel(month)} (Rs ${Number(amount).toLocaleString("fr-FR")}) — ${summaryLines.join(" · ") || "rien à investir"}`,
      before: existing ? { montant: existing.amount, lignes: existing.lines } : undefined,
      after: { montant: amount, lignes: lines, note },
    });
  });
  refresh(month);
  return { ok: "Plan validé. Il apparaît dans le journal pour vous deux." };
}

export async function toggleCheck(fd: FormData) {
  const ctx = await requireHousehold();
  const month = String(fd.get("month") ?? "");
  const item = String(fd.get("item") ?? "");
  const it = MONTHLY_CHECKLIST.find((i) => i.key === item);
  if (!allowedMonth(month) || !it) return;
  const done = fd.get("done") === "1";
  await db.transaction(async (tx) => {
    const where = and(eq(schema.monthCheck.householdId, ctx.household.id), eq(schema.monthCheck.month, month), eq(schema.monthCheck.item, item));
    const [existing] = await tx.select().from(schema.monthCheck).where(where);
    if (done && !existing) {
      await tx.insert(schema.monthCheck).values({ id: nanoid(16), householdId: ctx.household.id, month, item, doneBy: ctx.user.id, doneByName: ctx.actor.name, demo: ctx.isDemo });
      await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "plan", entity: "month_check", summary: `${ctx.actor.name} a coché « ${it.label} » (${monthLabel(month)})` });
    } else if (!done && existing) {
      await tx.delete(schema.monthCheck).where(eq(schema.monthCheck.id, existing.id));
      await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "plan", entity: "month_check", summary: `${ctx.actor.name} a décoché « ${it.label} » (${monthLabel(month)}), cochée par ${existing.doneByName}` });
    }
  });
  refresh(month);
}

export async function saveMinimums(_: PlanState, fd: FormData): Promise<PlanState> {
  const ctx = await requireHousehold();
  const next: Partial<Record<PlanKey, number>> = {};
  for (const k of PLAN_KEYS) {
    const raw = String(fd.get(`min_${k}`) ?? "").trim();
    if (!raw) continue;
    const v = parseAmount(raw);
    if (v == null || Number(v) < 0 || Number(v) > 10_000_000) return { error: `Minimum invalide pour « ${MIX_LABELS[k]} ».` };
    next[k] = Math.round(Number(v));
  }
  const before = ctx.household.planMinimums;
  await db.transaction(async (tx) => {
    await tx.update(schema.household).set({ planMinimums: next }).where(eq(schema.household.id, ctx.household.id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "plan", entity: "household", entityId: ctx.household.id, summary: `${ctx.actor.name} a modifié nos minimums d'achat par route`, before: { minimums: before }, after: { minimums: next } });
  });
  revalidatePath("/plan");
  return { ok: "Minimums enregistrés." };
}
