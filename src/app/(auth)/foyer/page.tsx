import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { FoyerForms } from "./forms";

export const metadata = { title: "Notre foyer" };

export default async function Page() {
  const u = await requireUser();
  const [row] = await db.select({ householdId: schema.user.householdId }).from(schema.user).where(eq(schema.user.id, u.id));
  if (row?.householdId) redirect("/");
  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Bienvenue, {u.name} !</h1>
      <p className="mb-5 text-sm text-muted">
        S.O.U. fonctionne à deux, avec <strong>un seul pot commun</strong>. La première personne crée le foyer ; la seconde le rejoint avec un code.
      </p>
      <FoyerForms />
    </>
  );
}
