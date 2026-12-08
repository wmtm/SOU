import { describe, it, expect } from "vitest";
import Decimal from "decimal.js";
import {
  computePortfolio,
  incomeByMonth,
  trailing12mIncome,
  yieldOnCost,
  allocation,
  driftFromTarget,
  PortfolioError,
  type TxnInput,
} from "@/lib/money/portfolio";

const t = (o: Partial<TxnInput> & Pick<TxnInput, "id" | "date" | "type">): TxnInput => ({
  currency: "MUR",
  fxRate: "1",
  ...o,
});

describe("computePortfolio – local MUR shares", () => {
  const txns: TxnInput[] = [
    t({ id: "1", date: "2026-01-05", type: "depot", accountId: "sem", amount: "6000" }),
    t({ id: "2", date: "2026-01-06", type: "achat", accountId: "sem", instrumentId: "MCBG", quantity: "10", price: "400", fees: "50" }),
    t({ id: "3", date: "2026-02-06", type: "achat", accountId: "sem", instrumentId: "MCBG", quantity: "5", price: "430", fees: "40" }),
    t({ id: "4", date: "2026-06-20", type: "dividende", accountId: "sem", instrumentId: "MCBG", amount: "150" }),
  ];

  it("computes weighted average cost including fees", () => {
    const r = computePortfolio(txns, { MCBG: { value: "450", date: "2026-07-01" } }, {});
    const h = r.holdings[0];
    // cost = 10*400+50 + 5*430+40 = 4050 + 2190 = 6240 ; qty 15 → 416
    expect(h.quantity.toString()).toBe("15");
    expect(h.costBasis.toString()).toBe("6240");
    expect(h.avgCost.toString()).toBe("416");
  });

  it("computes market value, unrealised gain, income and total return", () => {
    const r = computePortfolio(txns, { MCBG: { value: "450", date: "2026-07-01" } }, {});
    const h = r.holdings[0];
    expect(h.marketValueMur!.toString()).toBe("6750");
    expect(h.unrealizedMur!.toString()).toBe("510");
    expect(h.incomeMur.toString()).toBe("150");
    expect(h.totalReturnMur!.toString()).toBe("660");
    expect(h.totalReturnPct!.toFixed(4)).toBe("10.5769"); // 660 / 6240
  });

  it("tracks cash left in the account and total value", () => {
    const r = computePortfolio(txns, { MCBG: { value: "450", date: "2026-07-01" } }, {});
    // 6000 − 4050 − 2190 + 150 = −90 → overdrawn: shows as negative cash
    expect(r.cashMur.toString()).toBe("-90");
    expect(r.contributionsMur.toString()).toBe("6000");
    expect(r.totalValueMur.toString()).toBe("6660");
    expect(r.totalGainMur.toString()).toBe("660");
  });

  it("sums fees and fee % of contributions", () => {
    const r = computePortfolio(txns, { MCBG: { value: "450", date: "2026-07-01" } }, {});
    expect(r.feesMur.toString()).toBe("90");
    expect(r.feesPctOfContrib!.toString()).toBe("1.5");
  });
});

describe("computePortfolio – sells and realised gains", () => {
  it("realises gain against average cost, net of sell fees", () => {
    const txns: TxnInput[] = [
      t({ id: "1", date: "2026-01-01", type: "achat", instrumentId: "A", quantity: "10", price: "100", fees: "0", externalFunding: true }),
      t({ id: "2", date: "2026-02-01", type: "achat", instrumentId: "A", quantity: "10", price: "200", fees: "0", externalFunding: true }),
      t({ id: "3", date: "2026-03-01", type: "vente", instrumentId: "A", quantity: "5", price: "180", fees: "10" }),
    ];
    const r = computePortfolio(txns, { A: { value: "180", date: "2026-03-01" } }, {});
    const h = r.holdings[0];
    // avg cost 150 ; proceeds 900 − 10 = 890 ; cost out 750 → realised 140
    expect(h.realizedMur.toString()).toBe("140");
    expect(h.quantity.toString()).toBe("15");
    expect(h.costBasis.toString()).toBe("2250");
    expect(r.contributionsMur.toString()).toBe("3000");
  });

  it("refuses to sell more than held", () => {
    const txns: TxnInput[] = [
      t({ id: "1", date: "2026-01-01", type: "achat", instrumentId: "A", quantity: "1", price: "100", externalFunding: true }),
      t({ id: "2", date: "2026-01-02", type: "vente", instrumentId: "A", quantity: "2", price: "100" }),
    ];
    expect(() => computePortfolio(txns, {}, {})).toThrow(PortfolioError);
  });

  it("closes a bond at maturity and zeroes the cost basis", () => {
    const txns: TxnInput[] = [
      t({ id: "1", date: "2025-01-01", type: "achat", instrumentId: "B", quantity: "50000", price: "0.98", externalFunding: true }),
      t({ id: "2", date: "2025-07-01", type: "interet", instrumentId: "B", amount: "875" }),
      t({ id: "3", date: "2026-01-01", type: "echeance", instrumentId: "B", quantity: "50000", price: "1" }),
    ];
    const r = computePortfolio(txns, {}, {});
    const h = r.holdings[0];
    expect(h.quantity.isZero()).toBe(true);
    expect(h.costBasisMur.isZero()).toBe(true);
    expect(h.realizedMur.toString()).toBe("1000"); // 50 000 − 49 000
    expect(h.totalReturnMur!.toString()).toBe("1875");
  });
});

describe("computePortfolio – foreign currency and FX", () => {
  // Rs 46 per USD at purchase, Rs 47 today.
  const txns: TxnInput[] = [
    t({ id: "1", date: "2026-01-10", type: "depot", accountId: "ib", amount: "9200", currency: "MUR", fxRate: "1" }),
    t({ id: "2", date: "2026-01-11", type: "change", accountId: "ib", amount: "9200", currency: "MUR", fxRate: "1", counterAmount: "200", counterCurrency: "USD" }),
    t({ id: "3", date: "2026-01-12", type: "achat", accountId: "ib", instrumentId: "VT", quantity: "1", price: "199", fees: "1", currency: "USD", fxRate: "46" }),
    t({ id: "4", date: "2026-03-30", type: "dividende", accountId: "ib", instrumentId: "VT", amount: "2", tax: "0.6", currency: "USD", fxRate: "46.5", country: "US" }),
  ];

  it("stores cost in both currencies and converts value at current FX", () => {
    const r = computePortfolio(txns, { VT: { value: "210", date: "2026-04-01" } }, { USD: "47" }, { VT: "USD" });
    const h = r.holdings[0];
    expect(h.costBasis.toString()).toBe("200");
    expect(h.costBasisMur.toString()).toBe("9200");
    expect(h.marketValue!.toString()).toBe("210");
    expect(h.marketValueMur!.toString()).toBe("9870");
    expect(h.unrealized!.toString()).toBe("10");
    expect(h.unrealizedMur!.toString()).toBe("670");
    // FX effect: 200 USD × (47 − 46) = 200
    expect(h.fxEffectMur!.toString()).toBe("200");
  });

  it("records withholding tax on foreign dividends", () => {
    const r = computePortfolio(txns, { VT: { value: "210", date: "2026-04-01" } }, { USD: "47" }, { VT: "USD" });
    expect(r.incomeGrossMur.toString()).toBe("93");
    expect(r.taxWithheldMur.toString()).toBe("27.9");
    expect(r.incomeNetMur.toString()).toBe("65.1");
    expect(r.income[0].country).toBe("US");
  });

  it("keeps USD cash after conversion and values it at current FX", () => {
    const r = computePortfolio(txns, { VT: { value: "210", date: "2026-04-01" } }, { USD: "47" }, { VT: "USD" });
    // USD cash: 200 − 200 + 1.4 = 1.4 → Rs 65.80
    const usd = r.cash.find((c) => c.currency === "USD")!;
    expect(usd.balance.toString()).toBe("1.4");
    expect(r.cashMur.toString()).toBe("65.8");
  });

  it("warns when an FX rate is missing", () => {
    const r = computePortfolio(txns, { VT: { value: "210", date: "2026-04-01" } }, {}, { VT: "USD" });
    expect(r.warnings.length).toBeGreaterThan(0);
    expect(r.holdings[0].marketValueMur).toBeNull();
  });

  it("rejects a zero FX rate", () => {
    expect(() =>
      computePortfolio([t({ id: "x", date: "2026-01-01", type: "depot", amount: "1", fxRate: "0" })], {}, {}),
    ).toThrow(PortfolioError);
  });
});

describe("income aggregates and yield", () => {
  const ev = computePortfolio(
    [
      t({ id: "1", date: "2025-11-15", type: "dividende", instrumentId: "A", amount: "100" }),
      t({ id: "2", date: "2026-03-15", type: "dividende", instrumentId: "A", amount: "120" }),
      t({ id: "3", date: "2026-03-20", type: "interet", instrumentId: "B", amount: "80" }),
      t({ id: "4", date: "2024-12-01", type: "dividende", instrumentId: "A", amount: "999" }),
    ],
    {},
    {},
  ).income;

  it("groups by month", () => {
    const m = incomeByMonth(ev);
    expect(m.map((x) => x.month)).toEqual(["2024-12", "2025-11", "2026-03"]);
    expect(m[2].net.toString()).toBe("200");
  });

  it("computes trailing 12-month income", () => {
    expect(trailing12mIncome(ev, "2026-06-30").toString()).toBe("300");
  });

  it("computes yield on cost", () => {
    expect(yieldOnCost(trailing12mIncome(ev, "2026-06-30"), new Decimal(10000))!.toString()).toBe("3");
  });
});

describe("allocation and drift", () => {
  it("computes allocation by route and flags drift", () => {
    const r = computePortfolio(
      [
        t({ id: "1", date: "2026-01-01", type: "achat", instrumentId: "G", quantity: "1", price: "6000", externalFunding: true }),
        t({ id: "2", date: "2026-01-01", type: "achat", instrumentId: "F", quantity: "1", price: "4000", externalFunding: true }),
      ],
      { G: { value: "6000", date: "2026-01-01" }, F: { value: "4000", date: "2026-01-01" } },
      {},
    );
    const inst = {
      G: { id: "G", name: "Bon", route: "gov", kind: "bon_tresor", currency: "MUR", riskLevel: 1 },
      F: { id: "F", name: "Fonds", route: "funds", kind: "fonds", currency: "MUR", riskLevel: 3 },
    };
    const byRoute = allocation(r.holdings, inst, "route");
    expect(byRoute[0]).toMatchObject({ key: "gov" });
    expect(byRoute[0].pct.toString()).toBe("60");
    const d = driftFromTarget(byRoute, { gov: 40, funds: 30, local: 15, global: 15 }, 10);
    expect(d.needsRebalancing).toBe(true);
    expect(d.rows.find((x) => x.key === "gov")!.drift.toString()).toBe("20");
    expect(d.rows.find((x) => x.key === "funds")!.alert).toBe(false);
  });
});
