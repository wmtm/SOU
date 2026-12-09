"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, max } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireHousehold, type Ctx } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { createDecision } from "@/lib/charter-data";
import { BEFORE_SELLING, COOLING_CHOICES, DECISION_KINDS, DECISION_LABEL, canAct, canDecide, mixText } from "@/lib/charter";
import { parseAmount } from "@/lib/money/format";
import type { TargetMix } from "@/db/schema";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | undefined;

const keep = (fd: FormData) => Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));

const id = () => nanoid(16);
const KIND_KEYS = DECISION_KINDS.map((k) => k.key) as string[];

const CharterSchema = z.object({
  why: z.string().trim().min(10, "Écrivez en une ou deux phrases pourquoi vous investissez.").max(2000),
  horizonYears: z.coerce.number().int().min(1, "Horizon : au moins 1 an.").max(60),
  maxDropPct: z.coerce.number().int().min(5, "Baisse acceptée : entre 5 et 80 %.").max(80, "Baisse acceptée : entre 5 et 80 %."),
  emergencyRule: z
    .string()
    .trim()
    .max(1000)
    .transform((v) => v || null),
  coolingHours: z.coerce.number().refine((v) => (COOLING_CHOICES as readonly number[]).includes(v), "Pause invalide."),
});

function refresh() {
  revalidatePath("/charte");
  revalidatePath("/");
}

export async function saveCharter(_: FormState, fd: FormData): Promise<FormState> {
  const ctx = await requireHousehold();
  const fields = { ...keep(fd), needsBoth: fd.getAll("needsBoth").map(String).join(",") };
  const r = CharterSchema.safeParse({
    why: fd.get("why") ?? "",
    horizonYears: fd.get("horizonYears") ?? "",
    maxDropPct: fd.get("maxDropPct") ?? "",
    emergencyRule: fd.get("emergencyRule") ?? "",
    coolingHours: fd.get("coolingHours") ?? "24",
  });
  if (!r.success) return { error: r.error.issues.map((i) => i.message).join(" · "), fields };
  const rules = String(fd.get("rules") ?? "")
    .split("\n")
    .map((x) => x.trim().replace(/^[-•*]\s*/, ""))
    .filter(Boolean)
    .slice(0, 20);
  const needsBoth = fd.getAll("needsBoth").map(String).filter((k) => KIND_KEYS.includes(k));
  const cid = id();
  let version = 1;
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ v: max(schema.charter.version) }).from(schema.charter).where(eq(schema.charter.householdId, ctx.household.id));
    version = (row?.v ?? 0) + 1;
    await tx.insert(schema.charter).values({ id: cid, householdId: ctx.household.id, version, ...r.data, rules, needsBoth, createdBy: ctx.user.id, createdByName: ctx.actor.name, demo: ctx.isDemo });
    // Writing a version counts as the author's signature.
    await tx.insert(schema.charterSignature).values({ charterId: cid, userId: ctx.user.id, userName: ctx.actor.name });
    await logActivity(tx, {
      householdId: ctx.household.id,
      actor: ctx.actor,
      type: "charte",
      entity: "charter",
      entityId: cid,
      summary: `${ctx.actor.name} a ${version === 1 ? "écrit" : "proposé"} la version ${version} de la charte et l'a signée`,
      after: { ...r.data, rules, needsBoth },
    });
  });
  refresh();
  redirect("/charte?version=" + version);
}

export async function signCharter(fd: FormData) {
  const ctx = await requireHousehold();
  const charterId = String(fd.get("charterId") ?? "");
  const [c] = await db.select().from(schema.charter).where(and(eq(schema.charter.id, charterId), eq(schema.charter.householdId, ctx.household.id)));
  if (!c) throw new Error("Charte introuvable");
  await db.transaction(async (tx) => {
    await tx.insert(schema.charterSignature).values({ charterId: c.id, userId: ctx.user.id, userName: ctx.actor.name }).onConflictDoNothing();
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "charte", entity: "charter", entityId: c.id, summary: `${ctx.actor.name} a signé la version ${c.version} de la charte` });
  });
  refresh();
}

function readMix(fd: FormData): TargetMix | string {
  const m = { gov: Number(fd.get("mix_gov")), funds: Number(fd.get("mix_funds")), local: Number(fd.get("mix_local")), global: Number(fd.get("mix_global")) };
  if (Object.values(m).some((v) => !Number.isInteger(v) || v < 0 || v > 100)) return "Chaque part doit être un nombre entier entre 0 et 100.";
  const total = m.gov + m.funds + m.local + m.global;
  if (total !== 100) return `La répartition doit faire 100 % (actuellement ${total} %).`;
  return m;
}

export async function proposeDecision(_: FormState, fd: FormData): Promise<FormState> {
  const ctx = await requireHousehold();
  const fields = keep(fd);
  const kind = String(fd.get("kind") ?? "");
  if (!KIND_KEYS.includes(kind)) return { error: "Type de décision inconnu.", fields };
  const reason = String(fd.get("reason") ?? "").trim();
  if (reason.length < 15) return { error: "Expliquez en une phrase ou deux pourquoi maintenant (au moins 15 caractères).", fields };
  if (kind !== "repartition") {
    const checked = BEFORE_SELLING.every((_, i) => fd.get(`check_${i}`) === "on");
    if (!checked) return { error: "Répondez honnêtement aux quatre questions avant de proposer : cochez-les une fois faites.", fields };
  }

  let summary = "";
  let payload: Record<string, unknown> = {};
  if (kind === "vente") {
    const instrumentId = String(fd.get("instrumentId") ?? "");
    const [ins] = await db.select().from(schema.instrument).where(and(eq(schema.instrument.id, instrumentId), eq(schema.instrument.householdId, ctx.household.id)));
    if (!ins) return { error: "Choisissez le placement à vendre.", fields };
    const share = String(fd.get("share") ?? "");
    if (!["tout", "partie"].includes(share)) return { error: "Indiquez si c'est tout ou une partie.", fields };
    const quantity = parseAmount(String(fd.get("quantity") ?? ""));
    if (share === "partie" && (!quantity || Number(quantity) <= 0)) return { error: "Indiquez la quantité à vendre.", fields };
    payload = { instrumentId: ins.id, instrumentName: ins.name, share, quantity: share === "partie" ? quantity : null };
    summary = `vendre ${share === "tout" ? "tout" : `${quantity} part(s)`} de ${ins.name}`;
  } else if (kind === "retrait") {
    const amount = parseAmount(String(fd.get("amount") ?? ""));
    if (!amount || Number(amount) <= 0) return { error: "Indiquez le montant à retirer.", fields };
    const purpose = String(fd.get("purpose") ?? "").trim();
    payload = { amount, currency: "MUR", purpose };
    summary = `retirer Rs ${Number(amount).toLocaleString("fr-FR")} du portefeuille`;
  } else {
    const mix = readMix(fd);
    if (typeof mix === "string") return { error: mix, fields };
    const current = ctx.household.targetMix as TargetMix | null;
    if (current && JSON.stringify(current) === JSON.stringify(mix)) return { error: "C'est déjà votre répartition cible.", fields };
    payload = { from: current, to: mix };
    summary = `changer la répartition cible pour : ${mixText(mix)}`;
  }

  const did = await createDecision(ctx, { kind, summary, reason, payload });
  refresh();
  redirect(`/charte/decisions/${did}`);
}

async function ownedDecision(ctx: Ctx, decisionId: string) {
  const [d] = await db.select().from(schema.decision).where(and(eq(schema.decision.id, decisionId), eq(schema.decision.householdId, ctx.household.id)));
  if (!d) throw new Error("Décision introuvable");
  return d;
}

export async function decide(_: FormState, fd: FormData): Promise<FormState> {
  const ctx = await requireHousehold();
  const d = await ownedDecision(ctx, String(fd.get("id") ?? ""));
  const verdict = String(fd.get("verdict") ?? "");
  if (!["approuvee", "refusee"].includes(verdict)) return { error: "Choix invalide." };
  if (!canDecide(d, ctx.user.id, ctx.members.length)) return { error: "C'est à l'autre membre du foyer de répondre à cette proposition." };
  const note = String(fd.get("note") ?? "").trim().slice(0, 1000) || null;
  if (verdict === "refusee" && !note) return { error: "Dites en un mot pourquoi : cela aide à en reparler." };
  await db.transaction(async (tx) => {
    await tx.update(schema.decision).set({ status: verdict, decidedBy: ctx.user.id, decidedByName: ctx.actor.name, decidedAt: new Date(), decisionNote: note }).where(eq(schema.decision.id, d.id));
    await logActivity(tx, {
      householdId: ctx.household.id,
      actor: ctx.actor,
      type: "decision",
      entity: "decision",
      entityId: d.id,
      summary: `${ctx.actor.name} a ${verdict === "approuvee" ? "approuvé" : "refusé"} : ${d.summary}`,
      before: { statut: d.status },
      after: { statut: verdict, note },
    });
  });
  refresh();
  revalidatePath(`/charte/decisions/${d.id}`);
  return { ok: verdict === "approuvee" ? "Approuvé." : "Refusé." };
}

export async function cancelDecision(fd: FormData) {
  const ctx = await requireHousehold();
  const d = await ownedDecision(ctx, String(fd.get("id") ?? ""));
  if (!["en_attente", "approuvee"].includes(d.status)) return;
  await db.transaction(async (tx) => {
    await tx.update(schema.decision).set({ status: "annulee", doneAt: new Date() }).where(eq(schema.decision.id, d.id));
    await logActivity(tx, { householdId: ctx.household.id, actor: ctx.actor, type: "decision", entity: "decision", entityId: d.id, summary: `${ctx.actor.name} a annulé : ${d.summary}`, before: { statut: d.status }, after: { statut: "annulee" } });
  });
  refresh();
  revalidatePath(`/charte/decisions/${d.id}`);
}

export async function applyRepartition(fd: FormData) {
  const ctx = await requireHousehold();
  const d = await ownedDecision(ctx, String(fd.get("id") ?? ""));
  if (d.kind !== "repartition" || !canAct(d)) throw new Error("Pas encore possible : il faut l'accord et la fin de la pause.");
  const to = (d.payload as { to?: TargetMix }).to;
  if (!to) throw new Error("Répartition manquante");
  await db.transaction(async (tx) => {
    await tx.update(schema.household).set({ targetMix: to }).where(eq(schema.household.id, ctx.household.id));
    await tx.update(schema.decision).set({ status: "realisee", doneAt: new Date() }).where(eq(schema.decision.id, d.id));
    await logActivity(tx, {
      householdId: ctx.household.id,
      actor: ctx.actor,
      type: "decision",
      entity: "household",
      entityId: ctx.household.id,
      summary: `${ctx.actor.name} a appliqué la nouvelle répartition cible (${DECISION_LABEL.repartition.toLowerCase()} approuvé par ${d.decidedByName ?? "le foyer"})`,
      before: { targetMix: ctx.household.targetMix },
      after: { targetMix: to },
    });
  });
  revalidatePath("/", "layout");
  redirect(`/charte/decisions/${d.id}`);
}
