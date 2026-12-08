"use server";
import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { lessonBySlug } from "@/content/lessons";

export async function recordLesson(slug: string, score: number | null, total: number | null) {
  const ctx = await requireHousehold();
  const l = lessonBySlug(slug);
  if (!l) return;
  const values = { quizScore: score, quizTotal: total, readAt: new Date() };
  await db
    .insert(schema.lessonProgress)
    .values({ id: nanoid(16), userId: ctx.user.id, lessonSlug: slug, ...values })
    .onConflictDoUpdate({ target: [schema.lessonProgress.userId, schema.lessonProgress.lessonSlug], set: values });
  await logActivity(db, {
    householdId: ctx.household.id,
    actor: ctx.actor,
    type: "apprendre",
    summary: score != null ? `${ctx.actor.name} a fait le quiz « ${l.title} » : ${score}/${total}` : `${ctx.actor.name} a lu « ${l.title} »`,
  });
  revalidatePath("/apprendre");
}
