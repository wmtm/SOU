import { describe, it, expect } from "vitest";
import { isSignedByAll, missingSigners, charterInForce, earliestAt, isCoolingOver, hoursLeft, canDecide, canAct, needsDecision, fmtWait, decisionCovers } from "@/lib/charter";

const A = { id: "a", name: "Aisha" };
const R = { id: "r", name: "Ravi" };

describe("charter signatures", () => {
  it("needs every current member", () => {
    expect(isSignedByAll([{ userId: "a" }], [A, R])).toBe(false);
    expect(isSignedByAll([{ userId: "a" }, { userId: "r" }], [A, R])).toBe(true);
    expect(isSignedByAll([], [])).toBe(false);
    expect(missingSigners([{ userId: "a" }], [A, R])).toEqual([R]);
  });
  it("in force = latest version signed by all, not just the latest", () => {
    const v1 = { charter: { version: 1 }, signatures: [{ userId: "a" }, { userId: "r" }] };
    const v2 = { charter: { version: 2 }, signatures: [{ userId: "a" }] };
    expect(charterInForce([v1, v2], [A, R])?.version).toBe(1);
    expect(charterInForce([v2], [A, R])).toBeNull();
    expect(charterInForce([v1, { ...v2, signatures: [{ userId: "a" }, { userId: "r" }] }], [A, R])?.version).toBe(2);
  });
});

describe("decisions", () => {
  const asked = new Date("2026-12-09T10:00:00Z");
  const d = { status: "en_attente", requestedBy: "a", earliestAt: earliestAt(asked, 24) };

  it("adds the cooling-off pause", () => {
    expect(d.earliestAt.toISOString()).toBe("2026-12-10T10:00:00.000Z");
    expect(isCoolingOver(d, new Date("2026-12-10T09:59:00Z"))).toBe(false);
    expect(isCoolingOver(d, new Date("2026-12-10T10:00:00Z"))).toBe(true);
    expect(hoursLeft(d, new Date("2026-12-09T20:30:00Z"))).toBe(14);
  });
  it("the requester cannot approve their own request when there are two of us", () => {
    expect(canDecide(d, "a", 2)).toBe(false);
    expect(canDecide(d, "r", 2)).toBe(true);
    expect(canDecide(d, "a", 1)).toBe(true);
    expect(canDecide({ ...d, status: "approuvee" }, "r", 2)).toBe(false);
  });
  it("acting needs approval AND the end of the pause", () => {
    expect(canAct({ ...d, status: "approuvee" }, new Date("2026-12-09T12:00:00Z"))).toBe(false);
    expect(canAct({ ...d, status: "approuvee" }, new Date("2026-12-10T11:00:00Z"))).toBe(true);
    expect(canAct({ ...d, status: "en_attente" }, new Date("2026-12-11T00:00:00Z"))).toBe(false);
  });
  it("only kinds listed in the charter need a decision", () => {
    expect(needsDecision(["vente", "repartition"], "vente")).toBe(true);
    expect(needsDecision(["vente"], "retrait")).toBe(false);
    expect(needsDecision(null, "vente")).toBe(false);
  });
  it("formats the wait", () => {
    expect(fmtWait(0)).toBe("maintenant");
    expect(fmtWait(5)).toBe("dans 5 h");
    expect(fmtWait(30)).toBe("dans 1 j 6 h");
  });
});

describe("decisionCovers", () => {
  const base = { kind: "vente", status: "approuvee", earliestAt: new Date("2026-12-01T10:00:00Z"), payload: { instrumentId: "a" } };
  const now = new Date("2026-12-02T10:00:00Z");
  it("accepts a matching, approved, cooled decision", () => {
    expect(decisionCovers(base, { type: "vente", instrumentId: "a" }, now)).toBeNull();
  });
  it("rejects another instrument, another kind, pending or still cooling", () => {
    expect(decisionCovers(base, { type: "vente", instrumentId: "b" }, now)).toMatch(/autre placement/);
    expect(decisionCovers(base, { type: "retrait", instrumentId: null }, now)).toMatch(/autre opération/);
    expect(decisionCovers({ ...base, status: "en_attente" }, { type: "vente", instrumentId: "a" }, now)).toMatch(/approuvée/);
    expect(decisionCovers(base, { type: "vente", instrumentId: "a" }, new Date("2026-12-01T08:30:00Z"))).toMatch(/dans 2 h/);
  });
});
