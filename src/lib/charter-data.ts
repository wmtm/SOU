import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema, type DB, type Tx } from "@/db";
import { nanoid } from "nanoid";
import { charterInForce, missingSigners, earliestAt, type Member } from "@/lib/charter";
import { logActivity } from "@/lib/activity";
import type { Ctx } from "@/lib/session";

export type CharterRow = typeof schema.charter.$inferSelect;
export type DecisionRow = typeof schema.decision.$inferSelect;
export type SignatureRow = typeof schema.charterSignature.$inferSelect;

export async function loadCharter(householdId: string, members: Member[], conn: DB | Tx = db) {
  const versions = await conn.select().from(schema.charter).where(eq(schema.charter.householdId, householdId)).orderBy(desc(schema.charter.version));
  const sigs = versions.length
    ? await conn.select().from(schema.charterSignature).where(inArray(schema.charterSignature.charterId, versions.map((v) => v.id)))
    : [];
  const withSigs = versions.map((c) => ({ charter: c, signatures: sigs.filter((s) => s.charterId === c.id) }));
  const inForce = charterInForce(withSigs, members);
  const latest = withSigs[0] ?? null;
  const pendingVersion = latest && latest.charter.id !== inForce?.id ? latest : null;
  return {
    versions: withSigs,
    inForce,
    latest: latest?.charter ?? null,
    /** a newer version not yet signed by everyone */
    pendingVersion: pendingVersion?.charter ?? null,
    missing: pendingVersion ? missingSigners(pendingVersion.signatures, members) : [],
  };
}

export async function loadDecisions(householdId: string, opts: { open?: boolean } = {}, conn: DB | Tx = db) {
  const where = opts.open
    ? and(eq(schema.decision.householdId, householdId), inArray(schema.decision.status, ["en_attente", "approuvee"]))
    : eq(schema.decision.householdId, householdId);
  return conn.select().from(schema.decision).where(where).orderBy(desc(schema.decision.requestedAt)).limit(100);
}

/** Create a decision; shared with the onboarding flow. */
export async function createDecision(ctx: Ctx, input: { kind: string; summary: string; reason: string; payload: Record<string, unknown> }) {
  const { inForce } = await loadCharter(ctx.household.id, ctx.members);
  const cooling = inForce?.coolingHours ?? 24;
  const now = new Date();
  const did = nanoid(16);
  await db.transaction(async (tx) => {
    await tx.insert(schema.decision).values({
      id: did,
      householdId: ctx.household.id,
      kind: input.kind,
      summary: input.summary,
      reason: input.reason,
      payload: input.payload,
      charterVersion: inForce?.version ?? null,
      requestedBy: ctx.user.id,
      requestedByName: ctx.actor.name,
      requestedAt: now,
      earliestAt: earliestAt(now, cooling),
      demo: ctx.isDemo,
    });
    await logActivity(tx, {
      householdId: ctx.household.id,
      actor: ctx.actor,
      type: "decision",
      entity: "decision",
      entityId: did,
      summary: `${ctx.actor.name} propose : ${input.summary}`,
      after: { raison: input.reason, ...input.payload },
    });
  });
  return did;
}

