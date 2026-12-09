"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { logActivity, diff } from "@/lib/activity";
import { RISK_QUESTIONS, profileForScore } from "@/content/onboarding";
import { parseAmount } from "@/lib/money/format";
import { loadCharter, createDecision } from "@/lib/charter-data";
import { mixText, needsDecision } from "@/lib/charter";
import type { TargetMix } from "@/db/schema";

export type OnboardingState = { error?: string } | undefined;

const mixSchema = z.object({ gov: z.number().int().min(0).max(100), funds: z.number().int().min(0).max(100), local: z.number().int().min(0).max(100), global: z.number().int().min(0).max(100) });

export async function saveOnboarding(_: OnboardingState, fd: FormData): Promise<OnboardingState> {
  const ctx = await requireHousehold();
  let score = 0;
  for (const q of RISK_QUESTIONS) {
    const v = fd.get(`q_${q.id}`);
    if (v == null) return { error: "Merci de répondre à toutes les questions du profil." };
    const n = Number(v);
    if (!q.choices.some((c) => c.score === n)) return { error: "Réponse invalide." };
    score += n;
  }
  const profile = profileForScore(score);
  const monthly = parseAmount(String(fd.get("monthly") ?? ""));
  const goal = parseAmount(String(fd.get("goal") ?? ""));
  const years = Number(fd.get("years") ?? 0);
  const emergency = String(fd.get("emergency") ?? "");
  const months = fd.get("emergencyMonths") ? Number(fd.get("emergencyMonths")) : null;
  if (!monthly || Number(monthly) <= 0) return { error: "Indiquez votre versement mensuel (par exemple 2 000)." };
  if (!["oui", "en_cours", "non"].includes(emergency)) return { error: "Répondez à la question sur le fonds d'urgence." };
  const mix = fd.get("customMix") === "on"
    ? mixSchema.safeParse({ gov: Number(fd.get("mix_gov")), funds: Number(fd.get("mix_funds")), local: Number(fd.get("mix_local")), global: Number(fd.get("mix_global")) })
    : { success: true as const, data: profile.mix };
  if (!mix.success) return { error: "Répartition cible invalide." };
  const total = mix.data.gov + mix.data.funds + mix.data.local + mix.data.global;
  if (total !== 100) return { error: `La répartition cible doit faire 100 % (actuellement ${total} %).` };

  const before = ctx.household;
  // Changing the target mix may need both of us (household charter): keep the old mix and open a decision.
  const oldMix = before.targetMix as TargetMix | null;
  let pendingMix: TargetMix | null = null;
  if (oldMix && JSON.stringify(oldMix) !== JSON.stringify(mix.data)) {
    const { inForce } = await loadCharter(before.id, ctx.members);
    if (inForce && needsDecision(inForce.needsBoth, "repartition")) pendingMix = mix.data;
  }
  const after = {
    riskScore: score,
    riskProfile: profile.key,
    targetMix: pendingMix ? oldMix : mix.data,
    monthlyContribution: monthly,
    goalMonthlyIncome: goal,
    goalYears: years > 0 ? Math.min(years, 60) : null,
    emergencyFund: emergency,
    emergencyMonths: months,
    onboardedAt: before.onboardedAt ?? new Date(),
  };
  await db.update(schema.household).set(after).where(eq(schema.household.id, before.id));
  const d = diff(before as unknown as Record<string, unknown>, { ...after, onboardedAt: undefined } as Record<string, unknown>);
  await logActivity(db, {
    householdId: before.id,
    actor: ctx.actor,
    type: "onboarding",
    summary: `${ctx.actor.name} a ${before.onboardedAt ? "mis à jour" : "complété"} le questionnaire Bienvenue (profil : ${profile.label})`,
    entity: "household",
    entityId: before.id,
    before: d.before,
    after: d.after,
  });
  if (pendingMix) {
    const did = await createDecision(ctx, {
      kind: "repartition",
      summary: `changer la répartition cible pour : ${mixText(pendingMix)}`,
      reason: "Proposé en mettant à jour le questionnaire Bienvenue (profil : " + profile.label + ").",
      payload: { from: oldMix, to: pendingMix },
    });
    revalidatePath("/", "layout");
    redirect(`/charte/decisions/${did}`);
  }
  revalidatePath("/", "layout");
  redirect("/bienvenue?fait=1");
}
