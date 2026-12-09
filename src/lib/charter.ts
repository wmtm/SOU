import { MIX_LABELS } from "@/content/onboarding";
import type { TargetMix } from "@/db/schema";

/**
 * Pure rules for the household charter and the decisions that need both of us.
 * No database access here, so it is easy to test.
 */

export const DECISION_KINDS = [
  { key: "vente", label: "Vendre un placement", short: "Vente" },
  { key: "retrait", label: "Retirer de l'argent du portefeuille", short: "Retrait" },
  { key: "repartition", label: "Changer notre répartition cible", short: "Répartition" },
] as const;
export type DecisionKind = (typeof DECISION_KINDS)[number]["key"];
export const DECISION_LABEL: Record<string, string> = Object.fromEntries(DECISION_KINDS.map((k) => [k.key, k.label]));
export const DECISION_SHORT: Record<string, string> = Object.fromEntries(DECISION_KINDS.map((k) => [k.key, k.short]));

export const DECISION_STATUS_LABEL: Record<string, string> = {
  en_attente: "En attente d'accord",
  approuvee: "Approuvée",
  refusee: "Refusée",
  annulee: "Annulée",
  realisee: "Réalisée",
  hors_charte: "Enregistrée sans accord préalable",
};
export const DECISION_STATUS_TONE: Record<string, string> = {
  en_attente: "amber",
  approuvee: "green",
  refusee: "orange",
  annulee: "slate",
  realisee: "teal",
  hors_charte: "orange",
};

export const COOLING_CHOICES = [24, 48, 72, 168] as const;

/** Questions asked before any sale or withdrawal is proposed. */
export const BEFORE_SELLING = [
  "Nous avons relu notre charte.",
  "Notre objectif ou notre horizon a-t-il changé ? Si non, pourquoi vendre ?",
  "Cette envie suit-elle une baisse ou une mauvaise nouvelle de moins d'une semaine ?",
  "Avons-nous vérifié les frais de vente et, à l'étranger, le taux de change ?",
] as const;

export type CharterLike = { version: number };
export type Member = { id: string; name: string };
export type Signature = { userId: string };

/** A charter version is in force once every current member has signed it. */
export function isSignedByAll(signatures: Signature[], members: Member[]): boolean {
  if (members.length === 0) return false;
  const signed = new Set(signatures.map((s) => s.userId));
  return members.every((m) => signed.has(m.id));
}

export function missingSigners(signatures: Signature[], members: Member[]): Member[] {
  const signed = new Set(signatures.map((s) => s.userId));
  return members.filter((m) => !signed.has(m.id));
}

/**
 * The charter in force is the most recent version signed by all members.
 * Returns null when none is fully signed.
 */
export function charterInForce<T extends CharterLike>(versions: { charter: T; signatures: Signature[] }[], members: Member[]): T | null {
  const sorted = [...versions].sort((a, b) => b.charter.version - a.charter.version);
  return sorted.find((v) => isSignedByAll(v.signatures, members))?.charter ?? null;
}

export function earliestAt(requestedAt: Date, coolingHours: number): Date {
  return new Date(requestedAt.getTime() + coolingHours * 3600_000);
}

export function isCoolingOver(d: { earliestAt: Date }, now: Date = new Date()): boolean {
  return now.getTime() >= d.earliestAt.getTime();
}

export function hoursLeft(d: { earliestAt: Date }, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((d.earliestAt.getTime() - now.getTime()) / 3600_000));
}

/**
 * Who may approve: with two members, only the one who did NOT ask.
 * Alone in the household, you approve yourself, but the pause still applies.
 */
export function canDecide(d: { status: string; requestedBy: string | null }, userId: string, memberCount: number): boolean {
  if (d.status !== "en_attente") return false;
  if (memberCount <= 1) return true;
  return d.requestedBy !== userId;
}

/** Can the approved decision be carried out (sale recorded, mix applied) now? */
export function canAct(d: { status: string; earliestAt: Date }, now: Date = new Date()): boolean {
  return d.status === "approuvee" && isCoolingOver(d, now);
}

export function needsDecision(needsBoth: string[] | null | undefined, kind: string): boolean {
  return Boolean(needsBoth?.includes(kind));
}

export function fmtWait(hours: number): string {
  if (hours <= 0) return "maintenant";
  if (hours < 24) return `dans ${hours} h`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return `dans ${days} j${rest ? ` ${rest} h` : ""}`;
}

export const mixText = (m: TargetMix) => (Object.keys(MIX_LABELS) as (keyof TargetMix)[]).map((k) => `${MIX_LABELS[k]} ${m[k]} %`).join(" · ");

/** Does this approved decision cover the transaction being recorded? */
export function decisionCovers(
  d: { kind: string; status: string; earliestAt: Date; payload: unknown },
  t: { type: string; instrumentId: string | null },
  now: Date = new Date(),
): string | null {
  if (d.kind !== t.type) return "Cette décision porte sur une autre opération.";
  if (d.status !== "approuvee") return "Cette décision n'est pas (ou plus) approuvée.";
  if (!isCoolingOver(d, now)) return `La pause n'est pas terminée : possible ${fmtWait(hoursLeft(d, now))}.`;
  if (d.kind === "vente" && (d.payload as { instrumentId?: string } | null)?.instrumentId !== t.instrumentId)
    return "La décision approuvée porte sur un autre placement.";
  return null;
}
