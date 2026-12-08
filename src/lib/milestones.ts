import "server-only";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import Decimal from "decimal.js";
import { db, schema } from "@/db";
import type { LoadedPortfolio } from "@/lib/data";
import { MILESTONES } from "@/content/onboarding";
import { logActivity, type Actor } from "@/lib/activity";

type Household = typeof schema.household.$inferSelect;

/** Which "un peu" milestones the household has reached, from the data. */
export function reachedMilestones(h: Household, p: LoadedPortfolio): string[] {
  const keys: string[] = [];
  if (h.onboardedAt) keys.push("premier_pas");
  const r = p.result;
  if (!r) return keys;
  if (p.txns.some((t) => t.type === "achat")) keys.push("tout_petit_peu");
  if (r.income.length > 0) keys.push("un_peu");
  const invested = r.contributionsMur;
  if (invested.gte(10000)) keys.push("sou_10000");
  if (invested.gte(100000)) keys.push("sou_100000");
  const routes = new Set(r.holdings.filter((x) => x.quantity.gt(0)).map((x) => p.instMap[x.instrumentId]?.route));
  if (routes.size >= 3) keys.push("diversifies");
  const byYear = new Map<string, Decimal>();
  for (const e of r.income) byYear.set(e.date.slice(0, 4), (byYear.get(e.date.slice(0, 4)) ?? new Decimal(0)).add(e.netMur));
  if ([...byYear.values()].some((v) => v.gte(1000))) keys.push("assez");
  if (h.goalMonthlyIncome && new Decimal(h.goalMonthlyIncome).gt(0)) {
    const t12 = r.income
      .filter((e) => e.date > new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10))
      .reduce((a, e) => a.add(e.netMur), new Decimal(0));
    const monthly = t12.div(12);
    if (monthly.gte(new Decimal(h.goalMonthlyIncome).div(2))) keys.push("moitie");
    if (monthly.gte(h.goalMonthlyIncome)) keys.push("carrement");
  }
  return keys;
}

/** Records newly reached milestones; returns their keys (for the celebration). */
export async function syncMilestones(h: Household, p: LoadedPortfolio, actor: Actor) {
  const reached = reachedMilestones(h, p);
  const existing = await db.select({ key: schema.milestone.key }).from(schema.milestone).where(eq(schema.milestone.householdId, h.id));
  const have = new Set(existing.map((e) => e.key));
  const fresh = reached.filter((k) => !have.has(k));
  for (const key of fresh) {
    await db
      .insert(schema.milestone)
      .values({ id: nanoid(16), householdId: h.id, key, demo: h.mode === "demo" })
      .onConflictDoNothing();
    const m = MILESTONES.find((x) => x.key === key);
    await logActivity(db, { householdId: h.id, actor, type: "jalon", summary: `Nouveau jalon : « ${m?.label ?? key} » 🎉` });
  }
  return { reached: new Set([...have, ...fresh]), fresh };
}
