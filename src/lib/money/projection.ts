/**
 * Simple projections for the "Et si…" calculator and the onboarding goal.
 * Nothing here is a forecast: these are arithmetic scenarios with assumed rates.
 */
import Decimal from "decimal.js";
import { D } from "./portfolio";

/**
 * Future value of a monthly contribution with monthly compounding.
 * annualRatePct is the assumed total return (growth + reinvested income).
 */
export function futureValue(
  monthly: Decimal.Value,
  years: number,
  annualRatePct: Decimal.Value,
  start: Decimal.Value = 0,
): Decimal {
  const n = Math.round(years * 12);
  const r = D(annualRatePct).div(100).div(12);
  if (r.isZero()) return D(start).add(D(monthly).mul(n));
  const growth = r.add(1).pow(n);
  return D(start).mul(growth).add(D(monthly).mul(growth.sub(1)).div(r));
}

/** Monthly passive income produced by a capital at a given yield. */
export function monthlyIncome(capital: Decimal.Value, yieldPct: Decimal.Value): Decimal {
  return D(capital).mul(D(yieldPct)).div(100).div(12);
}

/** Capital needed to produce a monthly income at a given yield. */
export function capitalNeeded(monthlyIncomeTarget: Decimal.Value, yieldPct: Decimal.Value): Decimal | null {
  const y = D(yieldPct);
  if (y.lte(0)) return null;
  return D(monthlyIncomeTarget).mul(12).div(y.div(100));
}

export type Scenario = { key: "pessimiste" | "central" | "optimiste"; ratePct: number; yieldPct: number };

export const DEFAULT_SCENARIOS: Scenario[] = [
  { key: "pessimiste", ratePct: 2, yieldPct: 3 },
  { key: "central", ratePct: 5, yieldPct: 4 },
  { key: "optimiste", ratePct: 7, yieldPct: 5 },
];

export function scenarios(monthly: Decimal.Value, years: number, start: Decimal.Value, list = DEFAULT_SCENARIOS) {
  const contributed = D(start).add(D(monthly).mul(Math.round(years * 12)));
  return list.map((s) => {
    const value = futureValue(monthly, years, s.ratePct, start);
    return { ...s, value, contributed, gain: value.sub(contributed), monthlyIncome: monthlyIncome(value, s.yieldPct) };
  });
}
