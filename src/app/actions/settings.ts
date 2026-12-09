"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { logActivity, diff } from "@/lib/activity";
import { parseAmount } from "@/lib/money/format";

export type SettingsState = { error?: string; ok?: string } | undefined;

export async function saveSettings(_: SettingsState, fd: FormData): Promise<SettingsState> {
  const ctx = await requireHousehold();
  const h = ctx.household;
  const name = String(fd.get("name") ?? "").trim();
  const monthly = parseAmount(String(fd.get("monthly") ?? ""));
  const fee = parseAmount(String(fd.get("feeAlertPct") ?? ""));
  const drift = Number(fd.get("driftAlertPts"));
  const stale = Number(fd.get("stalePriceDays"));
  const hostingRaw = String(fd.get("hostingCostUsd") ?? "").trim();
  const hosting = hostingRaw === "" ? null : parseAmount(hostingRaw);
  if (!name) return { error: "Le foyer doit avoir un nom." };
  if (!monthly || Number(monthly) <= 0) return { error: "Versement mensuel invalide." };
  if (!fee || Number(fee) <= 0 || Number(fee) > 50) return { error: "Seuil de frais entre 0 et 50 %." };
  if (!(drift >= 1 && drift <= 50)) return { error: "Seuil de rééquilibrage entre 1 et 50 points." };
  if (!(stale >= 1 && stale <= 365)) return { error: "Délai des cours entre 1 et 365 jours." };
  if (hostingRaw !== "" && (hosting === null || Number(hosting) < 0 || Number(hosting) > 1000)) return { error: "Coût d'hébergement invalide (en USD par mois)." };
  const after = { name, monthlyContribution: monthly, feeAlertPct: fee, driftAlertPts: drift, stalePriceDays: stale, hostingCostUsd: hosting };
  const d = diff(h as unknown as Record<string, unknown>, after);
  if (!d.changed) return { ok: "Rien n'a changé." };
  await db.update(schema.household).set(after).where(eq(schema.household.id, h.id));
  await logActivity(db, { householdId: h.id, actor: ctx.actor, type: "reglages", entity: "household", entityId: h.id, summary: `${ctx.actor.name} a modifié les réglages`, before: d.before, after: d.after });
  revalidatePath("/", "layout");
  return { ok: "Réglages enregistrés." };
}

export async function logSecurity(event: "2fa_on" | "2fa_off" | "password") {
  const ctx = await requireHousehold();
  const label = { "2fa_on": "a activé la double authentification", "2fa_off": "a désactivé la double authentification", password: "a changé son mot de passe" }[event];
  await logActivity(db, { householdId: ctx.household.id, actor: ctx.actor, type: "reglages", summary: `${ctx.actor.name} ${label}` });
}
