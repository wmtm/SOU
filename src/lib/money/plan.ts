/**
 * Plan du mois: how to use this month's contribution.
 *
 * 1. Split the month's amount across the four routes, filling the routes that are
 *    furthest below the target mix first ("new money rebalancing": nothing is sold).
 * 2. For each route, compare what would be invested (already set aside + this month's share)
 *    with a minimum purchase: the amount from which fees stay at or under the household's
 *    alert threshold, or the household's own minimum. Below it, the plan says "mettre de côté".
 *
 * Pure functions, no database, safe to run in the browser.
 */
import Decimal from "decimal.js";
import { D, ZERO } from "./portfolio";
import { feeFor, type FeeSchedule } from "./fees";

export const PLAN_KEYS = ["gov", "funds", "local", "global"] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];
export type Mix = Record<PlanKey, number>;

/**
 * Splits `amount` (whole rupees) across routes.
 * `current` = current value per route in MUR (market value, or cost when no price).
 */
export function splitContribution(amount: Decimal.Value, target: Mix, current: Record<PlanKey, Decimal.Value>): Record<PlanKey, Decimal> {
  const A = D(amount).floor();
  const out: Record<PlanKey, Decimal> = { gov: ZERO, funds: ZERO, local: ZERO, global: ZERO };
  if (A.lte(0)) return out;
  const cur = Object.fromEntries(PLAN_KEYS.map((k) => [k, Decimal.max(D(current[k] ?? 0), ZERO)])) as Record<PlanKey, Decimal>;
  const total = PLAN_KEYS.reduce((a, k) => a.add(cur[k]), ZERO).add(A);
  const gaps = Object.fromEntries(
    PLAN_KEYS.map((k) => [k, target[k] > 0 ? Decimal.max(total.mul(target[k]).div(100).sub(cur[k]), ZERO) : ZERO]),
  ) as Record<PlanKey, Decimal>;
  const gapSum = PLAN_KEYS.reduce((a, k) => a.add(gaps[k]), ZERO);
  const raw: Record<PlanKey, Decimal> = { ...out };
  if (gapSum.lte(0)) {
    for (const k of PLAN_KEYS) raw[k] = A.mul(target[k]).div(100);
  } else if (gapSum.lte(A)) {
    const rest = A.sub(gapSum);
    for (const k of PLAN_KEYS) raw[k] = gaps[k].add(rest.mul(target[k]).div(100));
  } else {
    for (const k of PLAN_KEYS) raw[k] = A.mul(gaps[k]).div(gapSum);
  }
  // Whole rupees, and the parts add up exactly to the amount.
  for (const k of PLAN_KEYS) out[k] = raw[k].floor();
  let left = A.sub(PLAN_KEYS.reduce((a, k) => a.add(out[k]), ZERO));
  const byRemainder = [...PLAN_KEYS].filter((k) => target[k] > 0).sort((a, b) => raw[b].sub(raw[b].floor()).cmp(raw[a].sub(raw[a].floor())));
  for (let i = 0; left.gt(0) && byRemainder.length; i = (i + 1) % byRemainder.length) {
    out[byRemainder[i]] = out[byRemainder[i]].add(1);
    left = left.sub(1);
  }
  return out;
}

/**
 * Smallest whole-rupee amount whose all-in fees are at or under `alertPct` % of it.
 * Fee schedules here (percent with min/max, fixed fees, FX %) never get relatively dearer
 * as the amount grows, so a binary search is exact. Returns null if even `cap` is too dear.
 */
export function minEfficientAmount(s: FeeSchedule, alertPct: Decimal.Value, cap: Decimal.Value = 10_000_000): Decimal | null {
  const ok = (a: Decimal) => feeFor(a, s).pctOfAmount.lte(D(alertPct));
  let hi = D(cap);
  if (!ok(hi)) return null;
  let lo = D(1);
  if (ok(lo)) return lo;
  while (hi.sub(lo).gt(1)) {
    const mid = lo.add(hi).div(2).floor();
    if (ok(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

export type PlanAction = "acheter" | "mettre_de_cote" | "rien";
export type PlanRow = {
  key: PlanKey;
  share: Decimal;
  potBefore: Decimal;
  minimum: Decimal | null;
  action: PlanAction;
  /** acheter: amount to invest now; mettre_de_cote: total set aside after this month */
  amount: Decimal;
  /** months still needed to reach the minimum at this month's pace (mettre_de_cote only) */
  monthsToGo: number | null;
};

export function planRow(key: PlanKey, share: Decimal.Value, potBefore: Decimal.Value, minimum: Decimal.Value | null): PlanRow {
  const s = Decimal.max(D(share), ZERO);
  const pot = Decimal.max(D(potBefore), ZERO);
  const min = minimum == null ? null : D(minimum);
  const total = pot.add(s);
  if (total.lte(0)) return { key, share: s, potBefore: pot, minimum: min, action: "rien", amount: ZERO, monthsToGo: null };
  if (min == null || total.gte(min)) return { key, share: s, potBefore: pot, minimum: min, action: "acheter", amount: total, monthsToGo: null };
  const monthsToGo = s.gt(0) ? min.sub(total).div(s).ceil().toNumber() : null;
  return { key, share: s, potBefore: pot, minimum: min, action: "mettre_de_cote", amount: total, monthsToGo };
}

/** What stays set aside for each route after a validated plan (carried into next month). */
export function potsAfter(lines: { key: PlanKey; action: PlanAction; amount: Decimal.Value }[]): Record<PlanKey, Decimal> {
  const out: Record<PlanKey, Decimal> = { gov: ZERO, funds: ZERO, local: ZERO, global: ZERO };
  for (const l of lines) out[l.key] = l.action === "mettre_de_cote" ? D(l.amount) : ZERO;
  return out;
}

/** "2026-12" for a date (UTC). */
export function monthKey(d: Date = new Date()): string {
  return d.toISOString().slice(0, 7);
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return monthKey(d);
}

export function isMonthKey(v: string | undefined | null): v is string {
  return Boolean(v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v));
}

const MONTHS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS_FR[m - 1]} ${y}`;
}
