import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { computePortfolio, PortfolioError, type TxnInput, type InstrumentInput, type PortfolioResult } from "@/lib/money/portfolio";

export async function loadInstruments(householdId: string) {
  return db.select().from(schema.instrument).where(eq(schema.instrument.householdId, householdId)).orderBy(schema.instrument.name);
}

export async function loadAccounts(householdId: string) {
  return db.select().from(schema.investAccount).where(eq(schema.investAccount.householdId, householdId)).orderBy(schema.investAccount.name);
}

export async function loadTxns(householdId: string) {
  return db
    .select()
    .from(schema.txn)
    .where(and(eq(schema.txn.householdId, householdId), isNull(schema.txn.deletedAt)))
    .orderBy(desc(schema.txn.date), desc(schema.txn.createdAt));
}

/** Latest price per instrument of the household. */
export async function loadLatestPrices(householdId: string) {
  const rows = await db.execute<{ instrument_id: string; value: string; date: string; source: string }>(sql`
    SELECT DISTINCT ON (p.instrument_id) p.instrument_id, p.value, p.date::text AS date, p.source
    FROM price p JOIN instrument i ON i.id = p.instrument_id
    WHERE i.household_id = ${householdId}
    ORDER BY p.instrument_id, p.date DESC
  `);
  const out: Record<string, { value: string; date: string; source: string }> = {};
  for (const r of rows.rows) out[r.instrument_id] = { value: r.value, date: r.date, source: r.source };
  return out;
}

/** Latest FX rate per currency (MUR per unit). */
export async function loadLatestFx(householdId: string) {
  const rows = await db.execute<{ currency: string; rate_to_mur: string; date: string; source: string }>(sql`
    SELECT DISTINCT ON (currency) currency, rate_to_mur, date::text AS date, source
    FROM fx_rate WHERE household_id = ${householdId}
    ORDER BY currency, date DESC
  `);
  const out: Record<string, { rate: string; date: string; source: string }> = {};
  for (const r of rows.rows) out[r.currency] = { rate: r.rate_to_mur, date: r.date, source: r.source };
  return out;
}

export type LoadedPortfolio = Awaited<ReturnType<typeof loadPortfolio>>;

export async function loadPortfolio(householdId: string) {
  const [txns, instruments, accounts, prices, fx] = await Promise.all([
    loadTxns(householdId),
    loadInstruments(householdId),
    loadAccounts(householdId),
    loadLatestPrices(householdId),
    loadLatestFx(householdId),
  ]);
  const inputs: TxnInput[] = txns.map((t) => ({
    id: t.id,
    date: t.date,
    type: t.type as TxnInput["type"],
    accountId: t.accountId,
    instrumentId: t.instrumentId,
    quantity: t.quantity,
    price: t.price,
    amount: t.amount,
    fees: t.fees,
    tax: t.tax,
    currency: t.currency,
    fxRate: t.fxRate,
    counterAmount: t.counterAmount,
    counterCurrency: t.counterCurrency,
    externalFunding: t.externalFunding,
    country: t.country,
  }));
  const instMap: Record<string, InstrumentInput & (typeof instruments)[number]> = Object.fromEntries(instruments.map((i) => [i.id, i]));
  const instCcy = Object.fromEntries(instruments.map((i) => [i.id, i.currency]));
  const fxRates = Object.fromEntries(Object.entries(fx).map(([k, v]) => [k, v.rate]));
  let result: PortfolioResult | null = null;
  let error: string | null = null;
  try {
    result = computePortfolio(inputs, prices, fxRates, instCcy);
  } catch (e) {
    if (e instanceof PortfolioError) error = e.message;
    else throw e;
  }
  return { txns, instruments, instMap, accounts, prices, fx, result, error };
}

export function daysSince(isoDate: string, now = new Date()) {
  const d = new Date(isoDate + "T00:00:00Z");
  return Math.floor((now.getTime() - d.getTime()) / 86400000);
}
