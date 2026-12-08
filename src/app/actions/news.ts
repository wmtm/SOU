"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireHousehold, type Ctx } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { NEWS_CATEGORIES } from "@/content/news";

export type FormState = { error?: string; ok?: string } | undefined;

const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

const NewsSchema = z.object({
  title: z.string().trim().min(1, "Donnez un titre.").max(300),
  url: opt(1000).refine((v) => v === null || /^https?:\/\/\S+$/i.test(v), "Le lien doit commencer par https://"),
  source: opt(200),
  publishedOn: opt(10).refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Date invalide"),
  category: z.enum(NEWS_CATEGORIES.map((c) => c.value) as [string, ...string[]]),
  summary: opt(2000),
  instrumentId: opt(40),
});

async function ownedInstrument(ctx: Ctx, instrumentId: string | null) {
  if (!instrumentId) return null;
  const [i] = await db.select().from(schema.instrument).where(and(eq(schema.instrument.id, instrumentId), eq(schema.instrument.householdId, ctx.household.id)));
  if (!i) throw new Error("Placement introuvable");
  return i;
}

async function ownedNews(ctx: Ctx, newsId: string) {
  const [n] = await db.select().from(schema.newsItem).where(and(eq(schema.newsItem.id, newsId), eq(schema.newsItem.householdId, ctx.household.id)));
  if (!n) throw new Error("Actualité introuvable");
  return n;
}

export async function saveNews(_: FormState, fd: FormData): Promise<FormState> {
  const ctx = await requireHousehold();
  const r = NewsSchema.safeParse(Object.fromEntries(["title", "url", "source", "publishedOn", "category", "summary", "instrumentId"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!r.success) return { error: r.error.issues.map((i) => i.message).join(" · ") };
  const data = r.data;
  const ins = await ownedInstrument(ctx, data.instrumentId);
  const pinned = fd.get("pinned") === "on";
  const nid = nanoid(16);
  await db.transaction(async (tx) => {
    await tx.insert(schema.newsItem).values({ id: nid, householdId: ctx.household.id, ...data, pinned, createdBy: ctx.user.id, demo: ctx.isDemo });
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "actualite", entity: "news_item", entityId: nid, summary: `${ctx.actor.name} a ajouté une actualité${ins ? ` sur ${ins.name}` : ""} : « ${data.title.slice(0, 120)} »`, after: { ...data, pinned } });
  });
  revalidatePath("/actualites");
  revalidatePath("/");
  return { ok: "Actualité enregistrée." };
}

export async function togglePin(fd: FormData) {
  const ctx = await requireHousehold();
  const n = await ownedNews(ctx, String(fd.get("id")));
  await db.update(schema.newsItem).set({ pinned: !n.pinned }).where(eq(schema.newsItem.id, n.id));
  revalidatePath("/actualites");
  revalidatePath("/");
}

export async function deleteNews(fd: FormData) {
  const ctx = await requireHousehold();
  const n = await ownedNews(ctx, String(fd.get("id")));
  await db.transaction(async (tx) => {
    await tx.delete(schema.newsItem).where(eq(schema.newsItem.id, n.id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "actualite", entity: "news_item", entityId: n.id, summary: `${ctx.actor.name} a retiré l'actualité « ${n.title.slice(0, 120)} »`, before: { title: n.title, url: n.url } });
  });
  revalidatePath("/actualites");
  revalidatePath("/");
}

export async function saveInfoUrl(_: FormState, fd: FormData): Promise<FormState> {
  const ctx = await requireHousehold();
  const ins = await ownedInstrument(ctx, String(fd.get("instrumentId") ?? ""));
  if (!ins) return { error: "Placement introuvable." };
  const raw = String(fd.get("infoUrl") ?? "").trim();
  if (raw && !/^https?:\/\/\S+$/i.test(raw)) return { error: "Le lien doit commencer par https://" };
  const infoUrl = raw || null;
  await db.transaction(async (tx) => {
    await tx.update(schema.instrument).set({ infoUrl }).where(eq(schema.instrument.id, ins.id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "instrument", entity: "instrument", entityId: ins.id, summary: `${ctx.actor.name} a mis à jour la page officielle de ${ins.name}`, before: { infoUrl: ins.infoUrl }, after: { infoUrl } });
  });
  revalidatePath("/actualites");
  return { ok: "Lien enregistré." };
}
