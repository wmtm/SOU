"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { logActivity, diff } from "@/lib/activity";
import { parseAmount } from "@/lib/money/format";
import { computePortfolio, PortfolioError, type TxnInput } from "@/lib/money/portfolio";
import { TXN_LABEL, KINDS, CURRENCIES } from "@/content/labels";
import { loadLatestPrices, loadLatestFx } from "@/lib/data";
import { loadCharter } from "@/lib/charter-data";
import { decisionCovers, needsDecision, earliestAt } from "@/lib/charter";

export type TxnState = { error?: string; fields?: Record<string, string> } | undefined;

const TYPES = Object.keys(TXN_LABEL);
const NEEDS_INSTRUMENT = ["achat", "vente", "echeance"];
const NEEDS_QTY = ["achat", "vente", "echeance"];

function str(fd: FormData, k: string) {
  const v = fd.get(k);
  return v == null ? "" : String(v).trim();
}

export async function saveTxn(_: TxnState, fd: FormData): Promise<TxnState> {
  const ctx = await requireHousehold();
  const hid = ctx.household.id;
  const editId = str(fd, "id") || null;
  const fields = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));
  const fail = (error: string): TxnState => ({ error, fields });

  const type = str(fd, "type");
  if (!TYPES.includes(type)) return fail("Choisissez un type de transaction.");
  const date = str(fd, "date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("Date invalide.");
  if (date > new Date(Date.now() + 86400000).toISOString().slice(0, 10)) return fail("La date est dans le futur.");
  const currency = str(fd, "currency") || "MUR";
  if (!(CURRENCIES as readonly string[]).includes(currency)) return fail("Devise non prise en charge.");

  const instrumentId = str(fd, "instrumentId") || null;
  const accountId = str(fd, "accountId") || null;
  if (NEEDS_INSTRUMENT.includes(type) && !instrumentId) return fail("Choisissez le placement concerné.");
  if (instrumentId) {
    const [i] = await db.select().from(schema.instrument).where(and(eq(schema.instrument.id, instrumentId), eq(schema.instrument.householdId, hid)));
    if (!i) return fail("Placement introuvable.");
    if (NEEDS_INSTRUMENT.includes(type) && i.currency !== currency)
      return fail(`Ce placement est coté en ${i.currency} : saisissez la transaction en ${i.currency}.`);
  }
  if (accountId) {
    const [a] = await db.select().from(schema.investAccount).where(and(eq(schema.investAccount.id, accountId), eq(schema.investAccount.householdId, hid)));
    if (!a) return fail("Compte introuvable.");
  }

  const quantity = parseAmount(str(fd, "quantity"));
  const price = parseAmount(str(fd, "price"));
  let amount = parseAmount(str(fd, "amount"));
  const fees = parseAmount(str(fd, "fees")) ?? "0";
  const tax = parseAmount(str(fd, "tax")) ?? "0";
  const fxRate = currency === "MUR" ? "1" : parseAmount(str(fd, "fxRate"));
  const counterAmount = parseAmount(str(fd, "counterAmount"));
  const counterCurrency = str(fd, "counterCurrency") || null;

  if (NEEDS_QTY.includes(type)) {
    if (!quantity || Number(quantity) <= 0) return fail("Indiquez une quantité positive.");
    if (!price || Number(price) < 0) return fail("Indiquez le prix unitaire.");
    amount = "0"; // for trades the amount is derived from quantity × price
  } else {
    if (!amount || Number(amount) <= 0) return fail("Indiquez un montant positif.");
  }
  if (!fxRate || Number(fxRate) <= 0) return fail(`Indiquez le taux de change du jour (combien de roupies pour 1 ${currency}).`);
  if (Number(fees) < 0 || Number(tax) < 0) return fail("Frais et impôts ne peuvent pas être négatifs.");
  if (type === "change") {
    if (!counterAmount || !counterCurrency) return fail("Indiquez le montant obtenu et sa devise.");
    if (counterCurrency === currency) return fail("Les deux devises doivent être différentes.");
  }

  const values = {
    date,
    type,
    accountId,
    instrumentId: ["depot", "retrait", "change"].includes(type) ? null : instrumentId,
    quantity: NEEDS_QTY.includes(type) ? quantity : null,
    price: NEEDS_QTY.includes(type) ? price : null,
    amount: amount ?? "0",
    fees,
    tax,
    currency,
    fxRate,
    counterAmount: type === "change" ? counterAmount : null,
    counterCurrency: type === "change" ? counterCurrency : null,
    externalFunding: fd.get("externalFunding") === "on",
    country: str(fd, "country").toUpperCase().slice(0, 2) || null,
    note: str(fd, "note") || null,
  };

  // Consistency check: recompute the whole portfolio with this change before saving.
  const existing = await db.select().from(schema.txn).where(and(eq(schema.txn.householdId, hid), isNull(schema.txn.deletedAt)));
  const toInput = (t: typeof values & { id: string }): TxnInput => ({ ...t, type: t.type as TxnInput["type"] });
  const candidate: TxnInput[] = existing.filter((t) => t.id !== editId).map((t) => toInput(t as typeof values & { id: string }));
  candidate.push(toInput({ ...values, id: editId ?? "new" }));
  try {
    const [prices, fx] = await Promise.all([loadLatestPrices(hid), loadLatestFx(hid)]);
    computePortfolio(candidate, prices, Object.fromEntries(Object.entries(fx).map(([k, v]) => [k, v.rate])));
  } catch (e) {
    if (e instanceof PortfolioError) return fail(e.message.replace(/ \((new|[\w-]+)\)$/, ""));
    throw e;
  }

  // Household charter: a new sale or withdrawal needs an approved decision (after the pause),
  // or is explicitly recorded "hors charte" with a reason. Both cases are logged.
  let coverDecisionId: string | null = null;
  let outsideReason: string | null = null;
  let charterVersion: number | null = null;
  if (!editId && (type === "vente" || type === "retrait")) {
    const { inForce } = await loadCharter(hid, ctx.members);
    if (inForce && needsDecision(inForce.needsBoth, type)) {
      charterVersion = inForce.version;
      const decisionId = str(fd, "decisionId");
      if (decisionId) {
        const [d] = await db.select().from(schema.decision).where(and(eq(schema.decision.id, decisionId), eq(schema.decision.householdId, hid)));
        if (!d) return fail("Décision introuvable.");
        const why = decisionCovers(d, { type, instrumentId });
        if (why) return fail(why);
        coverDecisionId = d.id;
      } else if (fd.get("horsCharte") === "on") {
        outsideReason = str(fd, "horsCharteReason");
        if (outsideReason.length < 10)
          return fail("Expliquez en une phrase pourquoi cette opération est enregistrée sans accord préalable (ex. vente déjà faite chez le courtier).");
      } else {
        return fail("Votre charte demande l'accord des deux avant une vente ou un retrait. Choisissez la décision approuvée, ou cochez « enregistrer hors charte » avec la raison.");
      }
    }
  }

  if (editId) {
    const [before] = await db.select().from(schema.txn).where(and(eq(schema.txn.id, editId), eq(schema.txn.householdId, hid)));
    if (!before) return fail("Transaction introuvable.");
    const d = diff(before as unknown as Record<string, unknown>, values as unknown as Record<string, unknown>);
    await db.transaction(async (tx) => {
      await tx.update(schema.txn).set({ ...values, updatedAt: new Date() }).where(eq(schema.txn.id, editId));
      await logActivity(tx, { householdId: hid, actor: ctx.actor, type: "transaction", entity: "txn", entityId: editId, summary: `${ctx.actor.name} a modifié une transaction (${TXN_LABEL[type]} du ${date})`, before: d.before, after: d.after });
    });
  } else {
    const id = nanoid(16);
    await db.transaction(async (tx) => {
      await tx.insert(schema.txn).values({ id, householdId: hid, createdBy: ctx.user.id, demo: ctx.isDemo, ...values });
      await logActivity(tx, { householdId: hid, actor: ctx.actor, type: "transaction", entity: "txn", entityId: id, summary: `${ctx.actor.name} a ajouté : ${TXN_LABEL[type]} du ${date}`, after: values });
      if (coverDecisionId) {
        await tx.update(schema.decision).set({ status: "realisee", txnId: id, doneAt: new Date() }).where(eq(schema.decision.id, coverDecisionId));
        await logActivity(tx, { householdId: hid, actor: ctx.actor, type: "decision", entity: "decision", entityId: coverDecisionId, summary: `${ctx.actor.name} a enregistré l'opération approuvée (${TXN_LABEL[type]} du ${date})`, after: { statut: "realisee", txnId: id } });
      } else if (outsideReason) {
        const did = nanoid(16);
        const now = new Date();
        await tx.insert(schema.decision).values({
          id: did, householdId: hid, kind: type, summary: `${TXN_LABEL[type]} du ${date} enregistré sans accord préalable`, reason: outsideReason,
          payload: { instrumentId, txnId: id }, charterVersion, requestedBy: ctx.user.id, requestedByName: ctx.actor.name,
          requestedAt: now, earliestAt: earliestAt(now, 0), status: "hors_charte", txnId: id, doneAt: now, demo: ctx.isDemo,
        });
        await logActivity(tx, { householdId: hid, actor: ctx.actor, type: "decision", entity: "decision", entityId: did, summary: `⚠️ ${ctx.actor.name} a enregistré ${TXN_LABEL[type].toLowerCase()} hors charte : ${outsideReason}`, after: { raison: outsideReason, txnId: id } });
      }
    });
  }
  revalidatePath("/", "layout");
  redirect(`/portefeuille/transactions?ok=${type}`);
}

export async function deleteTxn(fd: FormData) {
  const ctx = await requireHousehold();
  const id = String(fd.get("id"));
  const [t] = await db.select().from(schema.txn).where(and(eq(schema.txn.id, id), eq(schema.txn.householdId, ctx.household.id)));
  if (!t || t.deletedAt) return;
  await db.transaction(async (tx) => {
    // Soft delete: the row stays for the audit trail.
    await tx.update(schema.txn).set({ deletedAt: new Date() }).where(eq(schema.txn.id, id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "transaction", entity: "txn", entityId: id, summary: `${ctx.actor.name} a supprimé : ${TXN_LABEL[t.type]} du ${t.date}`, before: t });
  });
  revalidatePath("/", "layout");
  redirect("/portefeuille/transactions");
}

export type SimpleState = { error?: string; ok?: string } | undefined;

export async function addAccount(_: SimpleState, fd: FormData): Promise<SimpleState> {
  const ctx = await requireHousehold();
  const name = str(fd, "name");
  const route = str(fd, "route");
  const currency = str(fd, "currency") || "MUR";
  if (!name) return { error: "Donnez un nom au compte." };
  if (!["sem", "gov", "funds", "global"].includes(route)) return { error: "Choisissez le parcours." };
  const values = { name, route, currency, provider: str(fd, "provider") || null, reference: str(fd, "reference") || null, notes: str(fd, "notes") || null };
  const id = nanoid(16);
  await db.insert(schema.investAccount).values({ id, householdId: ctx.household.id, demo: ctx.isDemo, ...values });
  await logActivity(db, { householdId: ctx.household.id, actor: ctx.actor, type: "compte", entity: "account", entityId: id, summary: `${ctx.actor.name} a ajouté le compte « ${name} »`, after: values });
  revalidatePath("/portefeuille/comptes");
  return { ok: "Compte ajouté." };
}

export async function addInstrument(_: SimpleState, fd: FormData): Promise<SimpleState> {
  const ctx = await requireHousehold();
  const name = str(fd, "name");
  const route = str(fd, "route");
  const kind = str(fd, "kind");
  const currency = str(fd, "currency") || "MUR";
  const risk = Number(str(fd, "riskLevel") || 3);
  if (!name) return { error: "Donnez un nom au placement." };
  if (!["sem", "gov", "funds", "global"].includes(route)) return { error: "Choisissez le parcours." };
  if (!KINDS.some((k) => k.key === kind)) return { error: "Choisissez le type de placement." };
  if (!(risk >= 1 && risk <= 5)) return { error: "Niveau de risque entre 1 et 5." };
  const maturity = str(fd, "maturityDate");
  const values = {
    name,
    route,
    kind,
    currency,
    riskLevel: risk,
    symbol: str(fd, "symbol").toUpperCase() || null,
    country: str(fd, "country").toUpperCase().slice(0, 2) || null,
    maturityDate: /^\d{4}-\d{2}-\d{2}$/.test(maturity) ? maturity : null,
    couponRate: parseAmount(str(fd, "couponRate")),
    notes: str(fd, "notes") || null,
  };
  const id = nanoid(16);
  await db.insert(schema.instrument).values({ id, householdId: ctx.household.id, demo: ctx.isDemo, ...values });
  await logActivity(db, { householdId: ctx.household.id, actor: ctx.actor, type: "instrument", entity: "instrument", entityId: id, summary: `${ctx.actor.name} a ajouté le placement « ${name} »`, after: values });
  revalidatePath("/portefeuille/comptes");
  return { ok: "Placement ajouté." };
}
