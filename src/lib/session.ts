import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireUser() {
  const s = await getSession();
  if (!s) redirect("/connexion");
  return s.user;
}

/** Returns the current user and their household, or redirects. */
export async function requireHousehold() {
  const s = await getSession();
  if (!s) redirect("/connexion");
  const [u] = await db.select().from(schema.user).where(eq(schema.user.id, s.user.id));
  if (!u?.householdId) redirect("/foyer");
  const [h] = await db.select().from(schema.household).where(eq(schema.household.id, u.householdId));
  if (!h) redirect("/foyer");
  const members = await db
    .select({ id: schema.user.id, name: schema.user.name, email: schema.user.email })
    .from(schema.user)
    .where(eq(schema.user.householdId, h.id));
  return {
    user: u,
    household: h,
    members,
    actor: { id: u.id, name: u.name },
    isDemo: h.mode === "demo",
  };
}

export type Ctx = Awaited<ReturnType<typeof requireHousehold>>;
