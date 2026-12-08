import "server-only";
import { asc, eq, inArray, and, desc } from "drizzle-orm";
import { db, schema } from "@/db";

export type ProviderRow = typeof schema.provider.$inferSelect;
export type ContactRow = typeof schema.providerContact.$inferSelect;
export type AccountRow = typeof schema.investAccount.$inferSelect;
export type ProviderFull = ProviderRow & { contacts: ContactRow[]; accounts: AccountRow[] };

export async function loadProviders(householdId: string): Promise<ProviderFull[]> {
  const providers = await db.select().from(schema.provider).where(eq(schema.provider.householdId, householdId)).orderBy(asc(schema.provider.name));
  if (!providers.length) return [];
  const ids = providers.map((p) => p.id);
  const [contacts, accounts] = await Promise.all([
    db.select().from(schema.providerContact).where(inArray(schema.providerContact.providerId, ids)).orderBy(desc(schema.providerContact.isPrimary), asc(schema.providerContact.name)),
    db.select().from(schema.investAccount).where(and(eq(schema.investAccount.householdId, householdId), inArray(schema.investAccount.providerId, ids))).orderBy(asc(schema.investAccount.name)),
  ]);
  return providers.map((p) => ({
    ...p,
    contacts: contacts.filter((c) => c.providerId === p.id),
    accounts: accounts.filter((a) => a.providerId === p.id),
  }));
}

export function sendersLine(members: { name: string }[]) {
  const names = members.map((m) => m.name).filter(Boolean);
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
}
