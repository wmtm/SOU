import { describe, it, expect } from "vitest";
import Decimal from "decimal.js";
import { splitContribution, minEfficientAmount, planRow, potsAfter, shiftMonth, monthLabel, isMonthKey, PLAN_KEYS } from "@/lib/money/plan";
import { feeFor } from "@/lib/money/fees";

const mix = { gov: 30, funds: 40, local: 15, global: 15 };
const sum = (r: Record<string, Decimal>) => PLAN_KEYS.reduce((a, k) => a.add(r[k]), new Decimal(0)).toNumber();

describe("splitContribution", () => {
  it("follows the target mix when nothing is invested yet", () => {
    const r = splitContribution(2000, mix, { gov: 0, funds: 0, local: 0, global: 0 });
    expect(PLAN_KEYS.map((k) => r[k].toNumber())).toEqual([600, 800, 300, 300]);
  });
  it("fills the routes below target first, without selling anything", () => {
    // funds far above target, gov far below
    const r = splitContribution(2000, mix, { gov: 0, funds: 20000, local: 3000, global: 3000 });
    // gaps after adding 2000 (total 28000): gov 8400, local 1200, global 1200 → shared in proportion
    expect(PLAN_KEYS.map((k) => r[k].toNumber())).toEqual([1556, 0, 222, 222]);
  });
  it("adds the remainder by target once every gap is filled", () => {
    // total after = 12000; desired gov 3600 (gap 600), funds 4800 (gap 800), local 1800 (gap 300), global 1800 (gap 300)
    const r = splitContribution(2000, mix, { gov: 3000, funds: 4000, local: 1500, global: 1500 });
    expect(PLAN_KEYS.map((k) => r[k].toNumber())).toEqual([600, 800, 300, 300]);
  });
  it("always gives whole rupees that add up to the amount", () => {
    const r = splitContribution(1999, { gov: 33, funds: 33, local: 34, global: 0 }, { gov: 0, funds: 0, local: 0, global: 0 });
    expect(sum(r)).toBe(1999);
    expect(r.global.toNumber()).toBe(0);
    for (const k of PLAN_KEYS) expect(r[k].isInteger()).toBe(true);
  });
  it("returns zeros for a month without contribution", () => {
    expect(sum(splitContribution(0, mix, { gov: 1, funds: 1, local: 1, global: 1 }))).toBe(0);
  });
});

describe("minEfficientAmount", () => {
  it("fixed Rs 100 fee at a 2 % alert needs Rs 5,000", () => {
    expect(minEfficientAmount({ fixed: 100 }, 2)?.toNumber()).toBe(5000);
  });
  it("a pure percentage fee under the alert is efficient from Rs 1", () => {
    expect(minEfficientAmount({ pct: 0.75 }, 2)?.toNumber()).toBe(1);
  });
  it("finds the exact boundary with a minimum fee", () => {
    const m = minEfficientAmount({ pct: 1, pctMin: 150 }, 2)!;
    expect(feeFor(m, { pct: 1, pctMin: 150 }).pctOfAmount.lte(2)).toBe(true);
    expect(feeFor(m.sub(1), { pct: 1, pctMin: 150 }).pctOfAmount.gt(2)).toBe(true);
    expect(m.toNumber()).toBe(7500);
  });
  it("returns null when a percentage fee alone is above the alert", () => {
    expect(minEfficientAmount({ pct: 3 }, 2)).toBeNull();
  });
});

describe("planRow and potsAfter", () => {
  it("sets aside until the minimum is reached, then buys everything", () => {
    const r1 = planRow("gov", 600, 0, 5000);
    expect(r1.action).toBe("mettre_de_cote");
    expect(r1.amount.toNumber()).toBe(600);
    expect(r1.monthsToGo).toBe(8); // (5000-600)/600 = 7.33 → 8
    const r2 = planRow("gov", 600, 4800, 5000);
    expect(r2.action).toBe("acheter");
    expect(r2.amount.toNumber()).toBe(5400);
    const pots = potsAfter([r1, { ...r2, key: "funds" }]);
    expect(pots.gov.toNumber()).toBe(600);
    expect(pots.funds.toNumber()).toBe(0);
  });
  it("buys straight away without a minimum, and does nothing with nothing", () => {
    expect(planRow("funds", 800, 0, null).action).toBe("acheter");
    expect(planRow("global", 0, 0, 1000).action).toBe("rien");
  });
});

describe("months", () => {
  it("shifts across years and labels in French", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(monthLabel("2026-12")).toBe("décembre 2026");
    expect(isMonthKey("2026-13")).toBe(false);
    expect(isMonthKey("2026-07")).toBe(true);
  });
});
