import { eq } from "drizzle-orm";
import type { DB, Tx } from "@/db";
import * as schema from "@/db/schema";

export type ActivityType =
  | "connexion"
  | "foyer"
  | "reglages"
  | "onboarding"
  | "demarche"
  | "demarche_statut"
  | "demarche_etape"
  | "demarche_note"
  | "transaction"
  | "compte"
  | "instrument"
  | "cours"
  | "change"
  | "export"
  | "demo"
  | "apprendre"
  | "jalon"
  | "intermediaire"
  | "email"
  | "actualite"
  | "charte"
  | "decision"
  | "plan";

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  connexion: "Connexion",
  foyer: "Foyer",
  reglages: "Réglages",
  onboarding: "Bienvenue",
  demarche: "Démarche",
  demarche_statut: "Statut de démarche",
  demarche_etape: "Étape de démarche",
  demarche_note: "Note de démarche",
  transaction: "Transaction",
  compte: "Compte",
  instrument: "Placement",
  cours: "Cours",
  change: "Taux de change",
  export: "Export",
  demo: "Démo",
  apprendre: "Apprendre",
  jalon: "Jalon",
  intermediaire: "Intermédiaire",
  email: "E-mail préparé",
  actualite: "Actualité",
  charte: "Charte du foyer",
  decision: "Décision à deux",
  plan: "Plan du mois",
};

export type Actor = { id: string | null; name: string };

export async function logActivity(
  conn: DB | Tx,
  entry: {
    householdId: string;
    actor: Actor;
    type: ActivityType;
    summary: string;
    entity?: string;
    entityId?: string;
    before?: unknown;
    after?: unknown;
    demo?: boolean;
  },
) {
  let demo = entry.demo;
  if (demo === undefined) {
    const [h] = await conn
      .select({ mode: schema.household.mode })
      .from(schema.household)
      .where(eq(schema.household.id, entry.householdId));
    demo = h?.mode === "demo";
  }
  await conn.insert(schema.activityLog).values({
    householdId: entry.householdId,
    actorId: entry.actor.id,
    actorName: entry.actor.name,
    type: entry.type,
    entity: entry.entity,
    entityId: entry.entityId,
    summary: entry.summary,
    before: entry.before === undefined ? null : JSON.parse(JSON.stringify(entry.before)),
    after: entry.after === undefined ? null : JSON.parse(JSON.stringify(entry.after)),
    demo,
  });
}

/** Shallow diff of two records, keeping only changed keys (for before/after in the log). */
export function diff<T extends Record<string, unknown>>(before: T, after: Partial<T>) {
  const b: Record<string, unknown> = {};
  const a: Record<string, unknown> = {};
  for (const k of Object.keys(after)) {
    const bv = before[k];
    const av = after[k];
    if (JSON.stringify(bv) !== JSON.stringify(av)) {
      b[k] = bv;
      a[k] = av;
    }
  }
  return { before: b, after: a, changed: Object.keys(a).length > 0 };
}
