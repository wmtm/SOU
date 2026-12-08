"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { parseAmount } from "@/lib/money/format";
import { CURRENCIES } from "@/content/labels";

export type PriceState = { error?: string; ok?: string } | undefined;

export async function savePrice(_: PriceState, fd: FormData): Promise<PriceState> {
  const ctx = await requireHousehold();
  const instrumentId = String(fd.get("instrumentId") ?? "");
  const date = String(fd.get("date") ?? "");
  const value = parseAmount(String(fd.get("value") ?? ""));
  const [i] = await db.select().from(schema.instrument).where(and(eq(schema.instrument.id, instrumentId), eq(schema.instrument.householdId, ctx.household.id)));
  if (!i) return { error: "Placement introuvable." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Date invalide." };
  if (!value || Number(value) <= 0) return { error: "Cours invalide." };
  const [prev] = await db.select().from(schema.price).where(and(eq(schema.price.instrumentId, i.id), eq(schema.price.date, date)));
  await db
    .insert(schema.price)
    .values({ id: nanoid(16), instrumentId: i.id, date, value, source: "manuel", enteredBy: ctx.user.id })
    .onConflictDoUpdate({ target: [schema.price.instrumentId, schema.price.date], set: { value, source: "manuel", enteredBy: ctx.user.id } });
  await logActivity(db, {
    householdId: ctx.household.id,
    actor: ctx.actor,
    type: "cours",
    entity: "instrument",
    entityId: i.id,
    summary: `${ctx.actor.name} a mis à jour le cours de ${i.name} (${date})`,
    before: prev ? { value: prev.value } : undefined,
    after: { value, date, currency: i.currency },
  });
  revalidatePath("/", "layout");
  return { ok: `Cours de ${i.name} enregistré.` };
}

export async function saveFx(_: PriceState, fd: FormData): Promise<PriceState> {
  const ctx = await requireHousehold();
  const currency = String(fd.get("currency") ?? "");
  const date = String(fd.get("date") ?? "");
  const rate = parseAmount(String(fd.get("rate") ?? ""));
  if (!(CURRENCIES as readonly string[]).includes(currency) || currency === "MUR") return { error: "Devise invalide." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Date invalide." };
  if (!rate || Number(rate) <= 0) return { error: "Taux invalide." };
  const hid = ctx.household.id;
  const [prev] = await db.select().from(schema.fxRate).where(and(eq(schema.fxRate.householdId, hid), eq(schema.fxRate.currency, currency), eq(schema.fxRate.date, date)));
  await db
    .insert(schema.fxRate)
    .values({ id: nanoid(16), householdId: hid, currency, date, rateToMur: rate, source: "manuel", demo: ctx.isDemo })
    .onConflictDoUpdate({ target: [schema.fxRate.householdId, schema.fxRate.currency, schema.fxRate.date], set: { rateToMur: rate, source: "manuel" } });
  await logActivity(db, { householdId: hid, actor: ctx.actor, type: "change", summary: `${ctx.actor.name} a saisi le taux ${currency}/MUR du ${date} : ${rate}`, before: prev ? { rate: prev.rateToMur } : undefined, after: { rate, date } });
  revalidatePath("/", "layout");
  return { ok: `Taux ${currency} enregistré.` };
}
