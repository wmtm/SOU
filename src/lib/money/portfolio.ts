/**
 * Pure portfolio calculations. No database, no I/O: everything is derived from the
 * transaction list, the latest prices and the latest FX rates, so results can never
 * drift out of sync with what was actually entered.
 *
 * Conventions
 * - All amounts are decimal strings or Decimal; never JS floats.
 * - fxRate on a transaction = MUR per 1 unit of the transaction currency, on that date.
 * - Cost basis uses the weighted-average cost method, tracked both in the instrument's
 *   currency and in MUR (at historical rates), so we can separate price effect and FX effect.
 */
import Decimal from "decimal.js";

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_EVEN });

export const D = (v: Decimal.Value | null | undefined) => new Decimal(v ?? 0);
export const ZERO = new Decimal(0);

export type TxnType =
  | "depot"
  | "retrait"
  | "achat"
  | "vente"
  | "dividende"
  | "interet"
  | "frais"
  | "impot"
  | "change"
  | "echeance";

export type TxnInput = {
  id: string;
  date: string; // YYYY-MM-DD
  type: TxnType;
  accountId?: string | null;
  instrumentId?: string | null;
  quantity?: string | null;
  price?: string | null;
  amount?: string | null;
  fees?: string | null;
  tax?: string | null;
  currency: string;
  fxRate: string;
  counterAmount?: string | null;
  counterCurrency?: string | null;
  externalFunding?: boolean;
  country?: string | null;
};

export type InstrumentInput = {
  id: string;
  name: string;
  route: string;
  kind: string;
  currency: string;
  riskLevel: number;
};

export type Holding = {
  instrumentId: string;
  quantity: Decimal;
  /** Average cost per unit, instrument currency, fees included. */
  avgCost: Decimal;
  costBasis: Decimal; // instrument currency
  costBasisMur: Decimal; // at historical FX
  price: Decimal | null;
  priceDate: string | null;
  marketValue: Decimal | null; // instrument currency
  marketValueMur: Decimal | null; // at current FX
  unrealized: Decimal | null; // instrument currency
  unrealizedMur: Decimal | null;
  /** Part of unrealizedMur that comes purely from FX moves. */
  fxEffectMur: Decimal | null;
  realizedMur: Decimal;
  incomeMur: Decimal; // net dividends + interest received
  feesMur: Decimal;
  totalReturnMur: Decimal | null; // unrealized + realized + income
  /** Total return as % of the MUR invested (cost of current position + cost of sold units). */
  totalReturnPct: Decimal | null;
};

export type CashBalance = { accountId: string | null; currency: string; balance: Decimal };

export type IncomeEvent = {
  date: string;
  instrumentId: string | null;
  type: "dividende" | "interet";
  grossMur: Decimal;
  taxMur: Decimal;
  netMur: Decimal;
  country: string | null;
  currency: string;
};

export type PortfolioResult = {
  holdings: Holding[];
  cash: CashBalance[];
  cashMur: Decimal;
  holdingsValueMur: Decimal;
  totalValueMur: Decimal;
  /** Money that came from our own pocket (deposits + buys paid straight from the bank − withdrawals). */
  contributionsMur: Decimal;
  costBasisMur: Decimal;
  unrealizedMur: Decimal;
  realizedMur: Decimal;
  incomeNetMur: Decimal;
  incomeGrossMur: Decimal;
  taxWithheldMur: Decimal;
  feesMur: Decimal;
  /** Fees as % of money invested (contributions). */
  feesPctOfContrib: Decimal | null;
  /** Total value − contributions. */
  totalGainMur: Decimal;
  income: IncomeEvent[];
  warnings: string[];
};

export class PortfolioError extends Error {}

/** Converts an amount in `currency` to MUR using a "MUR per unit" rate. */
export function toMur(amount: Decimal.Value, fxRate: Decimal.Value): Decimal {
  return D(amount).mul(D(fxRate));
}

/** Gross value of a buy/sell: quantity × price when both are given, else `amount`. */
export function grossTradeValue(t: Pick<TxnInput, "quantity" | "price" | "amount">): Decimal {
  if (t.quantity != null && t.price != null && t.quantity !== "" && t.price !== "") {
    return D(t.quantity).mul(D(t.price));
  }
  return D(t.amount);
}

type Pos = {
  qty: Decimal;
  cost: Decimal; // instrument ccy
  costMur: Decimal;
  realizedMur: Decimal;
  incomeMur: Decimal;
  feesMur: Decimal;
  investedMur: Decimal; // cumulative cost of everything bought
};

const newPos = (): Pos => ({
  qty: ZERO,
  cost: ZERO,
  costMur: ZERO,
  realizedMur: ZERO,
  incomeMur: ZERO,
  feesMur: ZERO,
  investedMur: ZERO,
});

export function computePortfolio(
  txns: TxnInput[],
  latestPrices: Record<string, { value: string; date: string } | undefined>,
  latestFx: Record<string, string | undefined>,
  instrumentCurrency: Record<string, string> = {},
): PortfolioResult {
  const warnings: string[] = [];
  const sorted = [...txns].sort((a, b) =>
    a.date === b.date ? typeOrder(a.type) - typeOrder(b.type) : a.date < b.date ? -1 : 1,
  );

  const positions = new Map<string, Pos>();
  const cash = new Map<string, CashBalance>();
  const income: IncomeEvent[] = [];
  let contributionsMur = ZERO;
  let feesMur = ZERO;
  let taxMur = ZERO;
  let incomeGrossMur = ZERO;
  let incomeNetMur = ZERO;
  let realizedTotalMur = ZERO;

  const bump = (accountId: string | null | undefined, currency: string, delta: Decimal) => {
    const key = `${accountId ?? "-"}|${currency}`;
    const c = cash.get(key) ?? { accountId: accountId ?? null, currency, balance: ZERO };
    c.balance = c.balance.add(delta);
    cash.set(key, c);
  };
  const pos = (id: string) => {
    let p = positions.get(id);
    if (!p) {
      p = newPos();
      positions.set(id, p);
    }
    return p;
  };

  for (const t of sorted) {
    const fx = D(t.fxRate);
    if (fx.lte(0)) throw new PortfolioError(`Taux de change invalide pour la transaction ${t.id}`);
    const fees = D(t.fees);
    const tax = D(t.tax);
    const feesM = toMur(fees, fx);
    feesMur = feesMur.add(feesM);

    switch (t.type) {
      case "depot": {
        const amt = D(t.amount);
        bump(t.accountId, t.currency, amt.sub(fees));
        contributionsMur = contributionsMur.add(toMur(amt, fx));
        break;
      }
      case "retrait": {
        const amt = D(t.amount);
        bump(t.accountId, t.currency, amt.neg().sub(fees));
        contributionsMur = contributionsMur.sub(toMur(amt, fx));
        break;
      }
      case "achat": {
        if (!t.instrumentId) throw new PortfolioError(`Achat sans placement (${t.id})`);
        const qty = D(t.quantity);
        if (qty.lte(0)) throw new PortfolioError(`Quantité invalide pour l'achat ${t.id}`);
        const gross = grossTradeValue(t);
        const total = gross.add(fees);
        const p = pos(t.instrumentId);
        p.qty = p.qty.add(qty);
        p.cost = p.cost.add(total);
        p.costMur = p.costMur.add(toMur(total, fx));
        p.investedMur = p.investedMur.add(toMur(total, fx));
        p.feesMur = p.feesMur.add(feesM);
        if (t.externalFunding) contributionsMur = contributionsMur.add(toMur(total, fx));
        else bump(t.accountId, t.currency, total.neg());
        break;
      }
      case "vente":
      case "echeance": {
        if (!t.instrumentId) throw new PortfolioError(`Vente sans placement (${t.id})`);
        const p = pos(t.instrumentId);
        const qty = D(t.quantity);
        if (qty.lte(0)) throw new PortfolioError(`Quantité invalide (${t.id})`);
        if (qty.gt(p.qty)) {
          throw new PortfolioError(
            `Vous vendez ${qty.toString()} parts mais n'en détenez que ${p.qty.toString()} (${t.id})`,
          );
        }
        const gross = grossTradeValue(t);
        const proceeds = gross.sub(fees).sub(tax);
        const share = qty.div(p.qty);
        const costOut = p.cost.mul(share);
        const costOutMur = p.costMur.mul(share);
        const realizedMur = toMur(proceeds, fx).sub(costOutMur);
        p.qty = p.qty.sub(qty);
        p.cost = p.cost.sub(costOut);
        p.costMur = p.costMur.sub(costOutMur);
        if (p.qty.isZero()) {
          p.cost = ZERO;
          p.costMur = ZERO;
        }
        p.realizedMur = p.realizedMur.add(realizedMur);
        p.feesMur = p.feesMur.add(feesM);
        realizedTotalMur = realizedTotalMur.add(realizedMur);
        if (tax.gt(0)) taxMur = taxMur.add(toMur(tax, fx));
        bump(t.accountId, t.currency, proceeds);
        break;
      }
      case "dividende":
      case "interet": {
        const gross = D(t.amount);
        const net = gross.sub(tax).sub(fees);
        const grossM = toMur(gross, fx);
        const taxM = toMur(tax, fx);
        const netM = toMur(net, fx);
        incomeGrossMur = incomeGrossMur.add(grossM);
        incomeNetMur = incomeNetMur.add(netM);
        taxMur = taxMur.add(taxM);
        if (t.instrumentId) pos(t.instrumentId).incomeMur = pos(t.instrumentId).incomeMur.add(netM);
        income.push({
          date: t.date,
          instrumentId: t.instrumentId ?? null,
          type: t.type,
          grossMur: grossM,
          taxMur: taxM,
          netMur: netM,
          country: t.country ?? null,
          currency: t.currency,
        });
        if (t.externalFunding) {
          // Paid straight into the bank account: it leaves the pot, so not counted as cash here.
          contributionsMur = contributionsMur.sub(netM);
        } else bump(t.accountId, t.currency, net);
        break;
      }
      case "frais": {
        const amt = D(t.amount);
        const m = toMur(amt, fx);
        feesMur = feesMur.add(m);
        if (t.instrumentId) pos(t.instrumentId).feesMur = pos(t.instrumentId).feesMur.add(m);
        if (t.externalFunding) contributionsMur = contributionsMur.add(m);
        else bump(t.accountId, t.currency, amt.neg());
        break;
      }
      case "impot": {
        const amt = D(t.amount);
        taxMur = taxMur.add(toMur(amt, fx));
        bump(t.accountId, t.currency, amt.neg());
        break;
      }
      case "change": {
        // amount in `currency` → counterAmount in counterCurrency, fees in `currency`.
        if (!t.counterCurrency || t.counterAmount == null)
          throw new PortfolioError(`Conversion sans devise d'arrivée (${t.id})`);
        bump(t.accountId, t.currency, D(t.amount).neg().sub(fees));
        bump(t.accountId, t.counterCurrency, D(t.counterAmount));
        break;
      }
      default:
        throw new PortfolioError(`Type de transaction inconnu: ${(t as TxnInput).type}`);
    }
  }

  const holdings: Holding[] = [];
  let holdingsValueMur = ZERO;
  let costBasisMur = ZERO;
  let unrealizedMur = ZERO;

  for (const [instrumentId, p] of positions) {
    const lp = latestPrices[instrumentId];
    const instCcy = instrumentCurrency[instrumentId] ?? currencyOf(sorted, instrumentId);
    const curFx = instCcy === "MUR" ? "1" : latestFx[instCcy];
    const price = lp ? D(lp.value) : null;
    let marketValue: Decimal | null = null;
    let marketValueMur: Decimal | null = null;
    let unrealized: Decimal | null = null;
    let unrealizedM: Decimal | null = null;
    let fxEffectMur: Decimal | null = null;
    if (p.qty.gt(0)) {
      if (price) {
        marketValue = p.qty.mul(price);
        unrealized = marketValue.sub(p.cost);
        if (curFx) {
          marketValueMur = toMur(marketValue, curFx);
          unrealizedM = marketValueMur.sub(p.costMur);
          fxEffectMur = toMur(p.cost, curFx).sub(p.costMur);
        } else warnings.push(`Pas de taux de change ${instCcy}/MUR : valeur en MUR inconnue.`);
      } else warnings.push(`Pas de cours pour un placement détenu (${instrumentId}).`);
    } else {
      marketValue = ZERO;
      marketValueMur = ZERO;
      unrealized = ZERO;
      unrealizedM = ZERO;
      fxEffectMur = ZERO;
    }
    const totalReturnMur = unrealizedM == null ? null : unrealizedM.add(p.realizedMur).add(p.incomeMur);
    const totalReturnPct =
      totalReturnMur == null || p.investedMur.isZero() ? null : totalReturnMur.div(p.investedMur).mul(100);
    holdings.push({
      instrumentId,
      quantity: p.qty,
      avgCost: p.qty.gt(0) ? p.cost.div(p.qty) : ZERO,
      costBasis: p.cost,
      costBasisMur: p.costMur,
      price,
      priceDate: lp?.date ?? null,
      marketValue,
      marketValueMur,
      unrealized,
      unrealizedMur: unrealizedM,
      fxEffectMur,
      realizedMur: p.realizedMur,
      incomeMur: p.incomeMur,
      feesMur: p.feesMur,
      totalReturnMur,
      totalReturnPct,
    });
    if (marketValueMur) holdingsValueMur = holdingsValueMur.add(marketValueMur);
    else holdingsValueMur = holdingsValueMur.add(p.costMur); // fallback: value at cost
    costBasisMur = costBasisMur.add(p.costMur);
    if (unrealizedM) unrealizedMur = unrealizedMur.add(unrealizedM);
  }

  let cashMur = ZERO;
  const cashList = [...cash.values()].filter((c) => !c.balance.isZero());
  for (const c of cashList) {
    const r = c.currency === "MUR" ? "1" : latestFx[c.currency];
    if (r) cashMur = cashMur.add(toMur(c.balance, r));
    else warnings.push(`Pas de taux de change ${c.currency}/MUR pour la trésorerie.`);
  }

  const totalValueMur = holdingsValueMur.add(cashMur);
  return {
    holdings,
    cash: cashList,
    cashMur,
    holdingsValueMur,
    totalValueMur,
    contributionsMur,
    costBasisMur,
    unrealizedMur,
    realizedMur: realizedTotalMur,
    incomeNetMur,
    incomeGrossMur,
    taxWithheldMur: taxMur,
    feesMur,
    feesPctOfContrib: contributionsMur.gt(0) ? feesMur.div(contributionsMur).mul(100) : null,
    totalGainMur: totalValueMur.sub(contributionsMur),
    income,
    warnings: [...new Set(warnings)],
  };
}

function currencyOf(txns: TxnInput[], instrumentId: string): string {
  const t = txns.find((x) => x.instrumentId === instrumentId && (x.type === "achat" || x.type === "vente"));
  return t?.currency ?? "MUR";
}

/** Same-day ordering: money in first, then buys, then everything else. */
function typeOrder(t: TxnType): number {
  return (
    {
      depot: 0,
      change: 1,
      achat: 2,
      dividende: 3,
      interet: 3,
      frais: 4,
      impot: 4,
      vente: 5,
      echeance: 5,
      retrait: 6,
    } as Record<TxnType, number>
  )[t];
}

// ---------------------------------------------------------------------------
// Income aggregates
// ---------------------------------------------------------------------------

export function incomeByMonth(events: IncomeEvent[]) {
  const m = new Map<string, { month: string; gross: Decimal; tax: Decimal; net: Decimal }>();
  for (const e of events) {
    const k = e.date.slice(0, 7);
    const row = m.get(k) ?? { month: k, gross: ZERO, tax: ZERO, net: ZERO };
    row.gross = row.gross.add(e.grossMur);
    row.tax = row.tax.add(e.taxMur);
    row.net = row.net.add(e.netMur);
    m.set(k, row);
  }
  return [...m.values()].sort((a, b) => (a.month < b.month ? -1 : 1));
}

/** Net income received in the 12 months up to and including `asOf`. */
export function trailing12mIncome(events: IncomeEvent[], asOf: string): Decimal {
  const end = new Date(asOf + "T00:00:00Z");
  const start = new Date(end);
  start.setUTCFullYear(start.getUTCFullYear() - 1);
  const s = start.toISOString().slice(0, 10);
  return events.filter((e) => e.date > s && e.date <= asOf).reduce((acc, e) => acc.add(e.netMur), ZERO);
}

/** Yield on cost (%) = trailing 12m net income / cost basis. */
export function yieldOnCost(trailingIncome: Decimal, costBasis: Decimal): Decimal | null {
  if (costBasis.lte(0)) return null;
  return trailingIncome.div(costBasis).mul(100);
}

// ---------------------------------------------------------------------------
// Allocation
// ---------------------------------------------------------------------------

export type AllocationKey = "gov" | "funds" | "local" | "global";

export const ROUTE_TO_MIX: Record<string, AllocationKey> = {
  gov: "gov",
  funds: "funds",
  sem: "local",
  global: "global",
};

export function allocation(
  holdings: Holding[],
  instruments: Record<string, InstrumentInput>,
  by: "route" | "kind" | "risk",
) {
  const total = holdings.reduce((a, h) => a.add(h.marketValueMur ?? h.costBasisMur), ZERO);
  const m = new Map<string, Decimal>();
  for (const h of holdings) {
    const inst = instruments[h.instrumentId];
    if (!inst) continue;
    const v = h.marketValueMur ?? h.costBasisMur;
    if (v.isZero()) continue;
    const k = by === "route" ? inst.route : by === "kind" ? inst.kind : String(inst.riskLevel);
    m.set(k, (m.get(k) ?? ZERO).add(v));
  }
  return [...m.entries()]
    .map(([key, value]) => ({ key, value, pct: total.gt(0) ? value.div(total).mul(100) : ZERO }))
    .sort((a, b) => b.value.cmp(a.value));
}

/** Compares actual allocation by route with the target mix (percent points). */
export function driftFromTarget(
  byRoute: { key: string; pct: Decimal }[],
  target: Record<AllocationKey, number>,
  thresholdPts: number,
) {
  const actual: Record<AllocationKey, Decimal> = { gov: ZERO, funds: ZERO, local: ZERO, global: ZERO };
  for (const r of byRoute) {
    const k = ROUTE_TO_MIX[r.key];
    if (k) actual[k] = actual[k].add(r.pct);
  }
  const rows = (Object.keys(target) as AllocationKey[]).map((k) => {
    const drift = actual[k].sub(target[k]);
    return { key: k, target: target[k], actual: actual[k], drift, alert: drift.abs().gt(thresholdPts) };
  });
  return { rows, needsRebalancing: rows.some((r) => r.alert) };
}
