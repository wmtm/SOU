import type { TargetMix } from "@/db/schema";

export type RiskQuestion = { id: string; q: string; choices: { label: string; score: number }[] };

/** Short, educational risk-profile quiz. Scores 0–3 per question. */
export const RISK_QUESTIONS: RiskQuestion[] = [
  {
    id: "horizon",
    q: "Dans combien de temps pourriez-vous avoir besoin de cet argent ?",
    choices: [
      { label: "Moins de 2 ans", score: 0 },
      { label: "Entre 2 et 5 ans", score: 1 },
      { label: "Entre 5 et 10 ans", score: 2 },
      { label: "Plus de 10 ans", score: 3 },
    ],
  },
  {
    id: "drop",
    q: "Vos placements perdent 15 % en quelques mois. Que faites-vous ?",
    choices: [
      { label: "Je vends tout, je ne dors plus", score: 0 },
      { label: "Je m'inquiète mais j'attends", score: 1 },
      { label: "Je continue mes versements comme prévu", score: 2 },
      { label: "J'en profite pour investir un peu plus (si le budget le permet)", score: 3 },
    ],
  },
  {
    id: "goal",
    q: "Qu'est-ce qui compte le plus pour vous ?",
    choices: [
      { label: "Ne jamais voir de baisse", score: 0 },
      { label: "Un revenu régulier, même modeste", score: 1 },
      { label: "Un revenu qui grandit avec le temps", score: 2 },
      { label: "Faire grossir le capital au maximum", score: 3 },
    ],
  },
  {
    id: "experience",
    q: "Votre expérience des placements ?",
    choices: [
      { label: "Aucune, à part le compte épargne", score: 0 },
      { label: "Un peu (lu des articles, une assurance-vie…)", score: 1 },
      { label: "Déjà acheté des parts de fonds ou des actions", score: 2 },
    ],
  },
  {
    id: "income",
    q: "Vos revenus sont-ils stables ?",
    choices: [
      { label: "Pas vraiment, ça varie beaucoup", score: 0 },
      { label: "Plutôt stables", score: 1 },
      { label: "Très stables (deux salaires réguliers par exemple)", score: 2 },
    ],
  },
  {
    id: "share",
    q: "Quelle part de votre épargne totale représenteraient ces placements ?",
    choices: [
      { label: "Presque tout", score: 0 },
      { label: "Environ la moitié", score: 1 },
      { label: "Une petite partie, le reste est en sécurité", score: 2 },
    ],
  },
];

export const MAX_RISK_SCORE = RISK_QUESTIONS.reduce((a, q) => a + Math.max(...q.choices.map((c) => c.score)), 0);

export type RiskProfile = {
  key: "prudent" | "prudent_plus" | "equilibre";
  label: string;
  explain: string;
  mix: TargetMix;
};

/**
 * Profiles are capped at "équilibré" on purpose: the household asked for low-to-medium risk.
 * The mixes are educational starting points, not advice.
 */
export const RISK_PROFILES: RiskProfile[] = [
  {
    key: "prudent",
    label: "Prudents",
    explain:
      "Vous préférez la stabilité. On privilégie des placements qui bougent peu (titres d'État, fonds obligataires) avec une petite part d'actions pour faire grandir le revenu dans le temps. Les baisses seront limitées, mais la croissance aussi.",
    mix: { gov: 50, funds: 30, local: 10, global: 10 },
  },
  {
    key: "prudent_plus",
    label: "Prudents mais curieux",
    explain:
      "Vous acceptez quelques variations si l'horizon est long. Un socle sûr (titres d'État) et des fonds diversifiés, avec une part d'actions locales et internationales pour la croissance des revenus. Certaines années pourront être négatives.",
    mix: { gov: 35, funds: 35, local: 15, global: 15 },
  },
  {
    key: "equilibre",
    label: "Équilibrés",
    explain:
      "Vous avez du temps devant vous et gardez votre calme quand ça baisse. Le mélange laisse plus de place aux actions (via des fonds et des ETF diversifiés), avec un socle de titres d'État. Attendez-vous à des baisses importantes certaines années, et restez investis.",
    mix: { gov: 25, funds: 35, local: 15, global: 25 },
  },
];

export function profileForScore(score: number): RiskProfile {
  const ratio = score / MAX_RISK_SCORE;
  if (ratio < 0.4) return RISK_PROFILES[0];
  if (ratio < 0.7) return RISK_PROFILES[1];
  return RISK_PROFILES[2];
}

export function profileByKey(key: string | null | undefined) {
  return RISK_PROFILES.find((p) => p.key === key) ?? null;
}

export const MIX_LABELS: Record<keyof TargetMix, string> = {
  gov: "Titres d'État",
  funds: "Fonds",
  local: "Actions locales",
  global: "International",
};

/** The "un peu" opulence scale. */
export const MILESTONES = [
  { key: "premier_pas", label: "Premiers pas", desc: "Le questionnaire « Bienvenue » est terminé." },
  { key: "tout_petit_peu", label: "Un tout petit peu opulents", desc: "Premier investissement enregistré." },
  { key: "un_peu", label: "Un peu opulents", desc: "Premier dividende ou intérêt reçu." },
  { key: "sou_10000", label: "Dix mille sous", desc: "Rs 10 000 investies au total." },
  { key: "diversifies", label: "Opulents en plusieurs paniers", desc: "Des placements sur au moins 3 routes." },
  { key: "assez", label: "Assez opulents", desc: "Rs 1 000 de revenus reçus sur une année civile." },
  { key: "sou_100000", label: "Cent mille sous", desc: "Rs 100 000 investies au total." },
  { key: "moitie", label: "À mi-chemin de l'opulence", desc: "50 % de l'objectif de revenu passif atteint." },
  { key: "carrement", label: "Carrément opulents", desc: "Objectif de revenu passif atteint." },
] as const;

/** Everyday equivalents for the opulence-meter (approximate prices, for fun — not data). */
export const EVERYDAY = [
  { mur: 15, label: "samoussa", plural: "samoussas", emoji: "🥟" },
  { mur: 30, label: "dholl puri", plural: "dholl puris", emoji: "🫓" },
  { mur: 60, label: "alouda", plural: "aloudas", emoji: "🥤" },
  { mur: 300, label: "plein de courses du marché", plural: "pleins de courses du marché", emoji: "🧺" },
  { mur: 1000, label: "abonnement internet (environ)", plural: "abonnements internet (environ)", emoji: "📶" },
];
