import Decimal from "decimal.js";

/** Monthly hosting cost in MUR and as a share of the monthly contribution. */
export function hostingShare(costUsd: Decimal.Value, usdToMur: Decimal.Value, monthlyContributionMur: Decimal.Value) {
  const mur = new Decimal(costUsd).mul(usdToMur);
  const contrib = new Decimal(monthlyContributionMur);
  const pct = contrib.gt(0) ? mur.div(contrib).mul(100) : null;
  return { mur, pct, yearlyMur: mur.mul(12) };
}
