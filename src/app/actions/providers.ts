"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireHousehold, type Ctx } from "@/lib/session";
import { logActivity, diff } from "@/lib/activity";
import { EMAIL_RE, PROVIDER_KINDS, TEMPLATE_BY_ID } from "@/content/email-templates";

const id = () => nanoid(16);
const KIND_VALUES = PROVIDER_KINDS.map((k) => k.value) as [string, ...string[]];
const ROUTES = ["gov", "funds", "sem", "global"];

const opt = (max = 300) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));
const optUrl = opt(500).refine((v) => v === null || /^https?:\/\/\S+$/i.test(v), "Adresse web invalide (elle doit commencer par https://)");
const optEmail = opt(200).refine((v) => v === null || EMAIL_RE.test(v), "Adresse e-mail invalide");
const optDate = opt(10).refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Date invalide");

const ProviderSchema = z.object({
  name: z.string().trim().min(1, "Nom requis").max(200),
  kind: z.enum(KIND_VALUES),
  licenceRef: opt(100),
  licenceCheckedOn: optDate,
  website: optUrl,
  generalEmail: optEmail,
  phone: opt(50),
  clientRef: opt(100),
  notes: opt(2000),
});

const ContactSchema = z.object({
  name: z.string().trim().min(1, "Nom requis").max(200),
  role: opt(200),
  email: optEmail,
  phone: opt(50),
  notes: opt(1000),
});

function pick(o: object, keys: string[]): Record<string, unknown> {
  const r = o as Record<string, unknown>;
  return Object.fromEntries(keys.map((k) => [k, r[k] ?? null]));
}

function str(fd: FormData, k: string) {
  return String(fd.get(k) ?? "");
}

export type FormState = { error?: string; ok?: string } | undefined;

function parse<T extends z.ZodTypeAny>(s: T, data: unknown): { ok: true; data: z.infer<T> } | { ok: false; error: string } {
  const r = s.safeParse(data);
  if (!r.success) return { ok: false, error: r.error.issues.map((i) => i.message).join(" · ") };
  return { ok: true, data: r.data };
}

async function ownedProvider(ctx: Ctx, providerId: string) {
  const [p] = await db
    .select()
    .from(schema.provider)
    .where(and(eq(schema.provider.id, providerId), eq(schema.provider.householdId, ctx.household.id)));
  if (!p) throw new Error("Intermédiaire introuvable");
  return p;
}

async function ownedContact(ctx: Ctx, contactId: string) {
  const [row] = await db
    .select({ c: schema.providerContact, p: schema.provider })
    .from(schema.providerContact)
    .innerJoin(schema.provider, eq(schema.provider.id, schema.providerContact.providerId))
    .where(and(eq(schema.providerContact.id, contactId), eq(schema.provider.householdId, ctx.household.id)));
  if (!row) throw new Error("Contact introuvable");
  return row;
}

function refresh(providerId?: string) {
  revalidatePath("/intermediaires");
  if (providerId) revalidatePath(`/intermediaires/${providerId}`);
}

export async function saveProvider(_: FormState, fd: FormData): Promise<FormState> {
  const ctx = await requireHousehold();
  const parsed = parse(ProviderSchema, Object.fromEntries(["name", "kind", "licenceRef", "licenceCheckedOn", "website", "generalEmail", "phone", "clientRef", "notes"].map((k) => [k, str(fd, k)])));
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  const routes = fd.getAll("routes").map(String).filter((r) => ROUTES.includes(r));
  const existingId = str(fd, "id");
  if (existingId) {
    const before = await ownedProvider(ctx, existingId);
    await db.transaction(async (tx) => {
      await tx.update(schema.provider).set({ ...data, routes, updatedAt: new Date() }).where(eq(schema.provider.id, existingId));
      const keys = ["name", "kind", "licenceRef", "licenceCheckedOn", "website", "generalEmail", "phone", "clientRef", "notes", "routes"];
      const d = diff(pick({ ...before, routes: before.routes.join(",") }, keys), pick({ ...data, routes: routes.join(",") }, keys));
      await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "intermediaire", entity: "provider", entityId: existingId, summary: `${ctx.actor.name} a modifié la fiche « ${data.name} »`, before: d.before, after: d.after });
    });
    refresh(existingId);
    return { ok: "Fiche enregistrée." };
  }
  const pid = id();
  await db.transaction(async (tx) => {
    await tx.insert(schema.provider).values({ id: pid, householdId: ctx.household.id, ...data, routes, demo: ctx.isDemo });
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "intermediaire", entity: "provider", entityId: pid, summary: `${ctx.actor.name} a ajouté l'intermédiaire « ${data.name} »`, after: { ...data, routes } });
  });
  refresh();
  redirect(`/intermediaires/${pid}`);
}

export async function deleteProvider(_: FormState, fd: FormData): Promise<FormState> {
  const ctx = await requireHousehold();
  const p = await ownedProvider(ctx, str(fd, "id"));
  if (str(fd, "confirm").trim().toLowerCase() !== "supprimer") return { error: "Tapez « supprimer » pour confirmer." };
  await db.transaction(async (tx) => {
    await tx.update(schema.investAccount).set({ providerId: null }).where(and(eq(schema.investAccount.householdId, ctx.household.id), eq(schema.investAccount.providerId, p.id)));
    await tx.delete(schema.provider).where(eq(schema.provider.id, p.id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "intermediaire", entity: "provider", entityId: p.id, summary: `${ctx.actor.name} a supprimé la fiche « ${p.name} » et ses contacts`, before: { name: p.name, kind: p.kind } });
  });
  refresh();
  redirect("/intermediaires");
}

export async function saveContact(_: FormState, fd: FormData): Promise<FormState> {
  const ctx = await requireHousehold();
  const parsed = parse(ContactSchema, Object.fromEntries(["name", "role", "email", "phone", "notes"].map((k) => [k, str(fd, k)])));
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  const isPrimary = fd.get("isPrimary") === "on";
  const contactId = str(fd, "id");
  if (contactId) {
    const { c, p } = await ownedContact(ctx, contactId);
    await db.transaction(async (tx) => {
      if (isPrimary) await tx.update(schema.providerContact).set({ isPrimary: false }).where(eq(schema.providerContact.providerId, p.id));
      await tx.update(schema.providerContact).set({ ...data, isPrimary, updatedAt: new Date() }).where(eq(schema.providerContact.id, c.id));
      const keys = ["name", "role", "email", "phone", "notes", "isPrimary"];
      const d = diff(pick(c, keys), pick({ ...data, isPrimary }, keys));
      await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "intermediaire", entity: "provider_contact", entityId: c.id, summary: `${ctx.actor.name} a mis à jour le contact ${data.name} (${p.name})`, before: d.before, after: d.after });
    });
    refresh(p.id);
    return { ok: "Contact mis à jour." };
  }
  const p = await ownedProvider(ctx, str(fd, "providerId"));
  const cid = id();
  await db.transaction(async (tx) => {
    const existing = await tx.select({ id: schema.providerContact.id }).from(schema.providerContact).where(eq(schema.providerContact.providerId, p.id));
    const primary = isPrimary || existing.length === 0;
    if (primary && existing.length) await tx.update(schema.providerContact).set({ isPrimary: false }).where(eq(schema.providerContact.providerId, p.id));
    await tx.insert(schema.providerContact).values({ id: cid, providerId: p.id, ...data, isPrimary: primary });
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "intermediaire", entity: "provider_contact", entityId: cid, summary: `${ctx.actor.name} a ajouté le contact ${data.name} (${p.name})`, after: data });
  });
  refresh(p.id);
  return { ok: "Contact ajouté." };
}

export async function deleteContact(fd: FormData) {
  const ctx = await requireHousehold();
  const { c, p } = await ownedContact(ctx, str(fd, "id"));
  await db.transaction(async (tx) => {
    await tx.delete(schema.providerContact).where(eq(schema.providerContact.id, c.id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "intermediaire", entity: "provider_contact", entityId: c.id, summary: `${ctx.actor.name} a retiré le contact ${c.name} (${p.name})`, before: { name: c.name, email: c.email, role: c.role } });
  });
  refresh(p.id);
}

export async function linkAccount(fd: FormData) {
  const ctx = await requireHousehold();
  const p = await ownedProvider(ctx, str(fd, "providerId"));
  const accountId = str(fd, "accountId");
  const [a] = await db.select().from(schema.investAccount).where(and(eq(schema.investAccount.id, accountId), eq(schema.investAccount.householdId, ctx.household.id)));
  if (!a) throw new Error("Compte introuvable");
  const unlink = fd.get("unlink") === "1";
  await db.transaction(async (tx) => {
    await tx.update(schema.investAccount).set({ providerId: unlink ? null : p.id }).where(eq(schema.investAccount.id, a.id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "compte", entity: "invest_account", entityId: a.id, summary: unlink ? `${ctx.actor.name} a détaché le compte « ${a.name} » de ${p.name}` : `${ctx.actor.name} a rattaché le compte « ${a.name} » à ${p.name}` });
  });
  refresh(p.id);
  revalidatePath("/portefeuille/comptes");
}

/**
 * Called when someone opens or copies a draft. S.O.U. does not send the email;
 * we only record that a draft was prepared (subject + recipients, not the body).
 */
export async function logDraft(input: { providerId: string; contactIds: string[]; templateId: string; subject: string; how: "messagerie" | "copie" }) {
  const ctx = await requireHousehold();
  const p = await ownedProvider(ctx, input.providerId);
  const tpl = TEMPLATE_BY_ID[input.templateId];
  const contacts = input.contactIds.length
    ? await db.select({ name: schema.providerContact.name }).from(schema.providerContact).where(and(eq(schema.providerContact.providerId, p.id), inArray(schema.providerContact.id, input.contactIds.slice(0, 10))))
    : [];
  const to = contacts.map((c) => c.name).join(", ") || p.name;
  await logActivity(db, {
    householdId: ctx.household.id,
    actor: ctx.actor,
    type: "email",
    entity: "provider",
    entityId: p.id,
    summary: `${ctx.actor.name} a préparé un e-mail pour ${to} : « ${input.subject.slice(0, 140)} »${input.how === "copie" ? " (copié)" : ""}`,
    after: { modèle: tpl?.title ?? input.templateId, destinataires: to },
  });
}
