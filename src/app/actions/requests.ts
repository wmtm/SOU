"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireHousehold, type Ctx } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { ALL_TEMPLATES } from "@/content/parcours";
import { REQUEST_STATUSES, STATUS_LABEL } from "@/content/labels";

const id = () => nanoid(16);

async function ownedRequest(ctx: Ctx, requestId: string) {
  const [r] = await db
    .select()
    .from(schema.request)
    .where(and(eq(schema.request.id, requestId), eq(schema.request.householdId, ctx.household.id)));
  if (!r) throw new Error("Démarche introuvable");
  return r;
}

function addDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export async function startTemplate(fd: FormData) {
  const ctx = await requireHousehold();
  const tpl = ALL_TEMPLATES.find((t) => t.id === String(fd.get("templateId")));
  if (!tpl) throw new Error("Modèle inconnu");
  const rid = id();
  await db.transaction(async (tx) => {
    await tx.insert(schema.request).values({
      id: rid,
      householdId: ctx.household.id,
      title: tpl.title,
      route: tpl.route,
      templateId: tpl.id,
      status: "a_faire",
      followUpDate: null,
      createdBy: ctx.user.id,
      demo: ctx.isDemo,
    });
    await tx.insert(schema.requestStep).values(tpl.steps.map((s, i) => ({ id: id(), requestId: rid, position: i, title: s.title, detail: s.detail })));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "demarche", entity: "request", entityId: rid, summary: `${ctx.actor.name} a démarré « ${tpl.title} »`, after: { status: "a_faire", modèle: tpl.id } });
  });
  revalidatePath("/demarches");
  redirect(`/demarches/${rid}`);
}

export async function createCustomRequest(fd: FormData) {
  const ctx = await requireHousehold();
  const title = String(fd.get("title") ?? "").trim();
  if (!title) throw new Error("Titre requis");
  const route = String(fd.get("route") ?? "") || null;
  const steps = String(fd.get("steps") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const rid = id();
  await db.transaction(async (tx) => {
    await tx.insert(schema.request).values({ id: rid, householdId: ctx.household.id, title, route, status: "a_faire", createdBy: ctx.user.id, demo: ctx.isDemo });
    if (steps.length) await tx.insert(schema.requestStep).values(steps.map((s, i) => ({ id: id(), requestId: rid, position: i, title: s })));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "demarche", entity: "request", entityId: rid, summary: `${ctx.actor.name} a créé la démarche « ${title} »` });
  });
  redirect(`/demarches/${rid}`);
}

export async function setStatus(fd: FormData) {
  const ctx = await requireHousehold();
  const r = await ownedRequest(ctx, String(fd.get("requestId")));
  const status = String(fd.get("status"));
  if (!REQUEST_STATUSES.some((s) => s.key === status) || status === r.status) return;
  const tpl = ALL_TEMPLATES.find((t) => t.id === r.templateId);
  // Waiting for an answer → suggest a follow-up date automatically if none is set.
  const followUpDate = (status === "attente_reponse" || status === "soumis") && !r.followUpDate ? addDays(tpl?.followUpDays ?? 5) : r.followUpDate;
  await db.transaction(async (tx) => {
    await tx.update(schema.request).set({ status, followUpDate, updatedAt: new Date() }).where(eq(schema.request.id, r.id));
    await logActivity(tx, {
      householdId: ctx.household.id,
      actor: ctx.actor,
      type: "demarche_statut",
      entity: "request",
      entityId: r.id,
      summary: `« ${r.title} » : ${STATUS_LABEL[r.status]} → ${STATUS_LABEL[status]}`,
      before: { status: r.status, followUpDate: r.followUpDate },
      after: { status, followUpDate },
    });
  });
  revalidatePath(`/demarches/${r.id}`);
  revalidatePath("/demarches");
}

export async function toggleStep(fd: FormData) {
  const ctx = await requireHousehold();
  const r = await ownedRequest(ctx, String(fd.get("requestId")));
  const [s] = await db.select().from(schema.requestStep).where(and(eq(schema.requestStep.id, String(fd.get("stepId"))), eq(schema.requestStep.requestId, r.id)));
  if (!s) return;
  const done = !s.doneAt;
  await db.transaction(async (tx) => {
    await tx.update(schema.requestStep).set({ doneAt: done ? new Date() : null, doneBy: done ? ctx.user.id : null }).where(eq(schema.requestStep.id, s.id));
    // Starting to tick steps moves "À faire" to "En cours".
    if (done && r.status === "a_faire") await tx.update(schema.request).set({ status: "en_cours", updatedAt: new Date() }).where(eq(schema.request.id, r.id));
    else await tx.update(schema.request).set({ updatedAt: new Date() }).where(eq(schema.request.id, r.id));
    await logActivity(tx, {
      householdId: ctx.household.id,
      actor: ctx.actor,
      type: "demarche_etape",
      entity: "request",
      entityId: r.id,
      summary: `${ctx.actor.name} a ${done ? "coché" : "décoché"} l'étape ${s.position + 1} « ${s.title} » (${r.title})`,
      before: { fait: !done },
      after: { fait: done, ...(done && r.status === "a_faire" ? { statut: "en_cours" } : {}) },
    });
  });
  revalidatePath(`/demarches/${r.id}`);
}

export async function addStep(fd: FormData) {
  const ctx = await requireHousehold();
  const r = await ownedRequest(ctx, String(fd.get("requestId")));
  const title = String(fd.get("title") ?? "").trim();
  if (!title) return;
  const steps = await db.select().from(schema.requestStep).where(eq(schema.requestStep.requestId, r.id));
  await db.insert(schema.requestStep).values({ id: id(), requestId: r.id, position: steps.length, title });
  await logActivity(db, { householdId: ctx.household.id, actor: ctx.actor, type: "demarche_etape", entity: "request", entityId: r.id, summary: `Étape ajoutée à « ${r.title} » : ${title}` });
  revalidatePath(`/demarches/${r.id}`);
}

const detailsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
  followUpDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
});

export async function updateDetails(fd: FormData) {
  const ctx = await requireHousehold();
  const r = await ownedRequest(ctx, String(fd.get("requestId")));
  const p = detailsSchema.parse({ title: fd.get("title"), dueDate: fd.get("dueDate") ?? "", followUpDate: fd.get("followUpDate") ?? "" });
  const labels = fd.getAll("refLabel").map(String);
  const values = fd.getAll("refValue").map(String);
  const references = labels.map((l, i) => ({ label: l.trim(), value: (values[i] ?? "").trim() })).filter((x) => x.label && x.value);
  const after = { title: p.title, dueDate: p.dueDate || null, followUpDate: p.followUpDate || null, references };
  await db.update(schema.request).set({ ...after, updatedAt: new Date() }).where(eq(schema.request.id, r.id));
  await logActivity(db, {
    householdId: ctx.household.id,
    actor: ctx.actor,
    type: "demarche",
    entity: "request",
    entityId: r.id,
    summary: `${ctx.actor.name} a modifié les détails de « ${p.title} »`,
    before: { title: r.title, dueDate: r.dueDate, followUpDate: r.followUpDate, references: r.references },
    after,
  });
  revalidatePath(`/demarches/${r.id}`);
}

export async function addNote(fd: FormData) {
  const ctx = await requireHousehold();
  const r = await ownedRequest(ctx, String(fd.get("requestId")));
  const body = String(fd.get("body") ?? "").trim();
  if (!body) return;
  await db.insert(schema.requestNote).values({ id: id(), requestId: r.id, body, authorId: ctx.user.id });
  await logActivity(db, { householdId: ctx.household.id, actor: ctx.actor, type: "demarche_note", entity: "request", entityId: r.id, summary: `${ctx.actor.name} a ajouté une note à « ${r.title} »`, after: { note: body } });
  revalidatePath(`/demarches/${r.id}`);
}

export async function addContact(fd: FormData) {
  const ctx = await requireHousehold();
  const r = await ownedRequest(ctx, String(fd.get("requestId")));
  const c = {
    name: String(fd.get("name") ?? "").trim(),
    organisation: String(fd.get("organisation") ?? "").trim() || null,
    role: String(fd.get("role") ?? "").trim() || null,
    phone: String(fd.get("phone") ?? "").trim() || null,
    email: String(fd.get("email") ?? "").trim() || null,
  };
  if (!c.name) return;
  await db.insert(schema.contact).values({ id: id(), requestId: r.id, ...c });
  await logActivity(db, { householdId: ctx.household.id, actor: ctx.actor, type: "demarche", entity: "request", entityId: r.id, summary: `Contact ajouté à « ${r.title} » : ${c.name}`, after: c });
  revalidatePath(`/demarches/${r.id}`);
}

export async function removeContact(fd: FormData) {
  const ctx = await requireHousehold();
  const r = await ownedRequest(ctx, String(fd.get("requestId")));
  const [c] = await db.select().from(schema.contact).where(and(eq(schema.contact.id, String(fd.get("contactId"))), eq(schema.contact.requestId, r.id)));
  if (!c) return;
  await db.delete(schema.contact).where(eq(schema.contact.id, c.id));
  await logActivity(db, { householdId: ctx.household.id, actor: ctx.actor, type: "demarche", entity: "request", entityId: r.id, summary: `Contact retiré de « ${r.title} » : ${c.name}`, before: c });
  revalidatePath(`/demarches/${r.id}`);
}

export async function deleteRequest(fd: FormData) {
  const ctx = await requireHousehold();
  const r = await ownedRequest(ctx, String(fd.get("requestId")));
  await db.transaction(async (tx) => {
    await tx.delete(schema.request).where(eq(schema.request.id, r.id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "demarche", entity: "request", entityId: r.id, summary: `${ctx.actor.name} a supprimé la démarche « ${r.title} »`, before: { title: r.title, status: r.status, references: r.references } });
  });
  revalidatePath("/demarches");
  redirect("/demarches");
}
