"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq, and, count } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import { db, schema } from "@/db";
import { requireUser, requireHousehold } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { seedDemo, clearDemo } from "@/lib/demo";

const inviteCode = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);

export type FormState = { error?: string; ok?: string } | undefined;

export async function createHousehold(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const name = String(fd.get("name") ?? "").trim() || "Notre foyer";
  const withDemo = fd.get("demo") === "on";
  const [existing] = await db.select({ householdId: schema.user.householdId }).from(schema.user).where(eq(schema.user.id, u.id));
  if (existing?.householdId) redirect("/");
  const hid = inviteCode() + inviteCode();
  await db.transaction(async (tx) => {
    await tx.insert(schema.household).values({ id: hid, name, inviteCode: inviteCode(), mode: withDemo ? "demo" : "real" });
    await tx.update(schema.user).set({ householdId: hid }).where(eq(schema.user.id, u.id));
    await logActivity(tx, { householdId: hid, actor: { id: u.id, name: u.name }, type: "foyer", summary: `${u.name} a créé le foyer « ${name} »`, demo: false });
    if (withDemo) await seedDemo(tx, hid, { id: u.id, name: u.name });
  });
  redirect(withDemo ? "/" : "/bienvenue");
}

export async function joinHousehold(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const code = String(fd.get("code") ?? "").trim().toUpperCase();
  const [h] = await db.select().from(schema.household).where(eq(schema.household.inviteCode, code));
  if (!h) return { error: "Code introuvable. Vérifiez-le auprès de votre partenaire (Réglages → Foyer)." };
  const [{ n }] = await db.select({ n: count() }).from(schema.user).where(eq(schema.user.householdId, h.id));
  if (n >= 2) return { error: "Ce foyer a déjà deux membres." };
  await db.transaction(async (tx) => {
    await tx.update(schema.user).set({ householdId: h.id }).where(and(eq(schema.user.id, u.id)));
    await logActivity(tx, { householdId: h.id, actor: { id: u.id, name: u.name }, type: "foyer", summary: `${u.name} a rejoint le foyer`, demo: false });
  });
  redirect("/");
}

export async function resetDemo() {
  const ctx = await requireHousehold();
  if (!ctx.isDemo) return;
  await db.transaction(async (tx) => {
    await clearDemo(tx, ctx.household.id);
    await seedDemo(tx, ctx.household.id, ctx.actor);
  });
  revalidatePath("/", "layout");
  redirect("/?demo=reset");
}

export async function startForReal(_: FormState, fd: FormData): Promise<FormState> {
  const ctx = await requireHousehold();
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== "OPULENTS") {
    return { error: "Tapez OPULENTS pour confirmer." };
  }
  await db.transaction(async (tx) => {
    await clearDemo(tx, ctx.household.id);
    await tx.update(schema.household).set({ mode: "real" }).where(eq(schema.household.id, ctx.household.id));
    await logActivity(tx, {
      householdId: ctx.household.id,
      actor: ctx.actor,
      type: "demo",
      summary: `${ctx.actor.name} a effacé la démo : on commence pour de vrai !`,
      demo: false,
    });
  });
  revalidatePath("/", "layout");
  redirect("/bienvenue");
}

export async function backToDemo() {
  const ctx = await requireHousehold();
  if (ctx.isDemo) return;
  await db.transaction(async (tx) => {
    await tx.update(schema.household).set({ mode: "demo" }).where(eq(schema.household.id, ctx.household.id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "demo", summary: `${ctx.actor.name} a rechargé la démo (les données réelles sont conservées)`, demo: false });
    await seedDemo(tx, ctx.household.id, ctx.actor);
  });
  revalidatePath("/", "layout");
  redirect("/");
}

export async function regenerateInvite() {
  const ctx = await requireHousehold();
  const code = inviteCode();
  await db.update(schema.household).set({ inviteCode: code }).where(eq(schema.household.id, ctx.household.id));
  await logActivity(db, { householdId: ctx.household.id, actor: ctx.actor, type: "foyer", summary: "Code d'invitation régénéré" });
  revalidatePath("/reglages");
}
