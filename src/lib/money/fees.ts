/**
 * Fee maths for small monthly budgets.
 *
 * With ~MUR 2,000/month, fixed fees (bank transfer charges, broker minimums) can eat a large
 * share of each contribution. These helpers compute the all-in cost of one purchase and compare
 * investing monthly vs in batches (quarterly, half-yearly, yearly).
 */
import Decimal from "decimal.js";
import { D, ZERO } from "./portfolio";

/** A fee schedule. All fixed amounts are in MUR (convert foreign minimums before calling). */
export type FeeSchedule = {
  /** Percentage fee on the amount (e.g. brokerage 1.0 = 1 %). */
  pct?: Decimal.Value;
  /** Minimum for the percentage fee, MUR. */
  pctMin?: Decimal.Value;
  /** Maximum for the percentage fee, MUR. */
  pctMax?: Decimal.Value;
  /** Fixed fee per operation, MUR (e.g. a SWIFT transfer charge). */
  fixed?: Decimal.Value;
  /** Additional percentage with its own min/max (e.g. bank transfer commission). */
  pct2?: Decimal.Value;
  pct2Min?: Decimal.Value;
  pct2Max?: Decimal.Value;
  /** FX spread / conversion cost as a percentage. */
  fxPct?: Decimal.Value;
};

const clamp = (v: Decimal, min?: Decimal.Value, max?: Decimal.Value) => {
  let r = v;
  if (min != null && r.lt(D(min))) r = D(min);
  if (max != null && r.gt(D(max))) r = D(max);
  return r;
};

export type FeeBreakdown = {
  amount: Decimal;
  pctFee: Decimal;
  pct2Fee: Decimal;
  fixedFee: Decimal;
  fxFee: Decimal;
  total: Decimal;
  /** Total fees as a % of the amount. */
  pctOfAmount: Decimal;
  /** What is actually invested after fees. */
  invested: Decimal;
};

export function feeFor(amountMur: Decimal.Value, s: FeeSchedule): FeeBreakdown {
  const amount = D(amountMur);
  if (amount.lte(0)) {
    return {
      amount,
      pctFee: ZERO,
      pct2Fee: ZERO,
      fixedFee: ZERO,
      fxFee: ZERO,
      total: ZERO,
      pctOfAmount: ZERO,
      invested: ZERO,
    };
  }
  const pctFee = s.pct != null ? clamp(amount.mul(D(s.pct)).div(100), s.pctMin, s.pctMax) : ZERO;
  const pct2Fee = s.pct2 != null ? clamp(amount.mul(D(s.pct2)).div(100), s.pct2Min, s.pct2Max) : ZERO;
  const fixedFee = D(s.fixed);
  const fxFee = s.fxPct != null ? amount.mul(D(s.fxPct)).div(100) : ZERO;
  const total = pctFee.add(pct2Fee).add(fixedFee).add(fxFee);
  return {
    amount,
    pctFee,
    pct2Fee,
    fixedFee,
    fxFee,
    total,
    pctOfAmount: total.div(amount).mul(100),
    invested: Decimal.max(amount.sub(total), ZERO),
  };
}

export function isFeeTooHigh(b: FeeBreakdown, thresholdPct: Decimal.Value) {
  return b.pctOfAmount.gt(D(thresholdPct));
}

export type BatchOption = {
  months: number;
  label: string;
  batchAmount: Decimal;
  feePerBatch: Decimal;
  batchesPerYear: number;
  feesPerYear: Decimal;
  pctOfAmount: Decimal;
  /** Fees saved per year compared to investing every month. */
  savedPerYear: Decimal;
};

const LABELS: Record<number, string> = {
  1: "Chaque mois",
  2: "Tous les 2 mois",
  3: "Chaque trimestre",
  6: "Chaque semestre",
  12: "Une fois par an",
};

/** Compares investing `monthly` every month vs saving up and investing every N months. */
export function compareBatching(
  monthlyMur: Decimal.Value,
  s: FeeSchedule,
  options: number[] = [1, 3, 6, 12],
): BatchOption[] {
  const monthly = D(monthlyMur);
  const rows = options.map((months) => {
    const batchAmount = monthly.mul(months);
    const f = feeFor(batchAmount, s);
    const batchesPerYear = 12 / months;
    return {
      months,
      label: LABELS[months] ?? `Tous les ${months} mois`,
      batchAmount,
      feePerBatch: f.total,
      batchesPerYear,
      feesPerYear: f.total.mul(batchesPerYear),
      pctOfAmount: f.pctOfAmount,
      savedPerYear: ZERO,
    };
  });
  const base = rows.find((r) => r.months === 1)?.feesPerYear ?? rows[0]?.feesPerYear ?? ZERO;
  for (const r of rows) r.savedPerYear = base.sub(r.feesPerYear);
  return rows;
}

/** Smallest batch frequency (in months) whose fee % is at or under the threshold, or null. */
export function recommendedBatch(rows: BatchOption[], thresholdPct: Decimal.Value): BatchOption | null {
  return [...rows].sort((a, b) => a.months - b.months).find((r) => r.pctOfAmount.lte(D(thresholdPct))) ?? null;
}
