import { describe, it, expect } from "vitest";
import { feeFor, compareBatching, recommendedBatch, isFeeTooHigh } from "@/lib/money/fees";
import { futureValue, monthlyIncome, capitalNeeded, scenarios } from "@/lib/money/projection";
import { fmtMoney, fmtPct, parseAmount, fmtNumber } from "@/lib/money/format";

describe("feeFor", () => {
  it("applies a percentage with a minimum", () => {
    const f = feeFor(2000, { pct: 1, pctMin: 50 });
    expect(f.pctFee.toString()).toBe("50");
    expect(f.pctOfAmount.toString()).toBe("2.5");
    expect(f.invested.toString()).toBe("1950");
  });

  it("applies a percentage with a maximum", () => {
    expect(feeFor(1_000_000, { pct: 1, pctMax: 3000 }).total.toString()).toBe("3000");
  });

  it("adds fixed, second percentage and FX costs", () => {
    // fixed 250 + 0.125 % (min 460) + 0.5 % FX on 6000
    const f = feeFor(6000, { fixed: 250, pct2: 0.125, pct2Min: 460, fxPct: 0.5 });
    expect(f.fixedFee.toString()).toBe("250");
    expect(f.pct2Fee.toString()).toBe("460");
    expect(f.fxFee.toString()).toBe("30");
    expect(f.total.toString()).toBe("740");
    expect(f.pctOfAmount.toFixed(2)).toBe("12.33");
    expect(isFeeTooHigh(f, 2)).toBe(true);
  });

  it("handles zero amount", () => {
    expect(feeFor(0, { fixed: 100 }).total.toString()).toBe("0");
  });
});

describe("compareBatching", () => {
  it("shows that batching reduces fixed-fee drag", () => {
    const rows = compareBatching(2000, { fixed: 250 });
    const monthly = rows.find((r) => r.months === 1)!;
    const yearly = rows.find((r) => r.months === 12)!;
    expect(monthly.feesPerYear.toString()).toBe("3000");
    expect(monthly.pctOfAmount.toString()).toBe("12.5");
    expect(yearly.feesPerYear.toString()).toBe("250");
    expect(yearly.savedPerYear.toString()).toBe("2750");
    expect(yearly.pctOfAmount.toFixed(3)).toBe("1.042");
  });

  it("recommends the most frequent batch under the threshold", () => {
    const rows = compareBatching(2000, { fixed: 100 });
    // monthly 5 %, quarterly 1.67 %, …
    expect(recommendedBatch(rows, 2)!.months).toBe(3);
    expect(recommendedBatch(rows, 0.1)).toBeNull();
  });
});

describe("projections", () => {
  it("future value with zero rate is simple sum", () => {
    expect(futureValue(2000, 10, 0).toString()).toBe("240000");
  });

  it("future value with compounding", () => {
    // 2000/month, 5 %/yr, 10 yrs ≈ 310 565
    expect(futureValue(2000, 10, 5).toFixed(0)).toBe("310565");
  });

  it("monthly income and capital needed are inverse", () => {
    const cap = capitalNeeded(1000, 4)!;
    expect(cap.toString()).toBe("300000");
    expect(monthlyIncome(cap, 4).toString()).toBe("1000");
    expect(capitalNeeded(1000, 0)).toBeNull();
  });

  it("builds three scenarios", () => {
    const s = scenarios(2000, 5, 0);
    expect(s.map((x) => x.key)).toEqual(["pessimiste", "central", "optimiste"]);
    expect(s[0].value.lt(s[2].value)).toBe(true);
    expect(s[1].contributed.toString()).toBe("120000");
  });
});

describe("formatting and parsing", () => {
  it("formats MUR the French way", () => {
    expect(fmtMoney("2000")).toBe("Rs 2 000");
    expect(fmtMoney("1234567.891", "USD")).toBe("US$ 1 234 567,89");
    expect(fmtMoney("-5", "MUR")).toBe("Rs −5");
    expect(fmtPct("12.345")).toBe("12,3 %");
    expect(fmtNumber("-0.001", 2)).toBe("0,00");
  });

  it("parses user input in either notation", () => {
    expect(parseAmount("2 000,50")).toBe("2000.5");
    expect(parseAmount("2,000.50")).toBe("2000.5");
    expect(parseAmount("1.234,5")).toBe("1234.5");
    expect(parseAmount("Rs 300")).toBe("300");
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("")).toBeNull();
  });
});

import { hostingShare } from "@/lib/money/hosting";
describe("hostingShare", () => {
  it("converts USD to MUR and gives the share of the monthly contribution", () => {
    const r = hostingShare("7", "47.8163", "2000");
    expect(r.mur.toFixed(2)).toBe("334.71");
    expect(r.pct!.toFixed(2)).toBe("16.74");
    expect(r.yearlyMur.toFixed(2)).toBe("4016.57");
  });
  it("returns no percentage without a contribution", () => {
    expect(hostingShare("13", "47", "0").pct).toBeNull();
  });
});
