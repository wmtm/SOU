export const REQUEST_STATUSES = [
  { key: "a_faire", label: "À faire", tone: "slate" },
  { key: "en_cours", label: "En cours", tone: "blue" },
  { key: "attente_documents", label: "En attente de documents", tone: "amber" },
  { key: "soumis", label: "Soumis", tone: "violet" },
  { key: "attente_reponse", label: "En attente de réponse", tone: "amber" },
  { key: "approuve", label: "Approuvé", tone: "teal" },
  { key: "refuse", label: "Refusé", tone: "orange" },
  { key: "termine", label: "Terminé", tone: "green" },
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number]["key"];

export const STATUS_LABEL: Record<string, string> = Object.fromEntries(REQUEST_STATUSES.map((s) => [s.key, s.label]));
export const STATUS_TONE: Record<string, string> = Object.fromEntries(REQUEST_STATUSES.map((s) => [s.key, s.tone]));
export const OPEN_STATUSES = ["a_faire", "en_cours", "attente_documents", "soumis", "attente_reponse", "approuve"];

export const TXN_TYPES = [
  { key: "depot", label: "Dépôt", help: "Argent versé sur un compte d'investissement (courtier, banque)." },
  { key: "achat", label: "Achat", help: "Achat d'actions, de parts de fonds, d'obligations…" },
  { key: "vente", label: "Vente", help: "Vente de titres." },
  { key: "dividende", label: "Dividende", help: "Dividende ou distribution reçue (montant brut + impôt retenu)." },
  { key: "interet", label: "Intérêt / coupon", help: "Intérêts d'obligation ou de Bon du Trésor." },
  { key: "frais", label: "Frais", help: "Frais isolés : droits de garde, frais de virement…" },
  { key: "impot", label: "Impôt retenu", help: "Impôt prélevé séparément." },
  { key: "change", label: "Conversion de devises", help: "Ex. MUR → USD chez le courtier ou la banque." },
  { key: "echeance", label: "Échéance (remboursement)", help: "Remboursement d'une obligation ou d'un Bon du Trésor." },
  { key: "retrait", label: "Retrait", help: "Argent retiré d'un compte d'investissement." },
] as const;

export const TXN_LABEL: Record<string, string> = Object.fromEntries(TXN_TYPES.map((t) => [t.key, t.label]));

export const KINDS = [
  { key: "bon_tresor", label: "Bon du Trésor" },
  { key: "obligation", label: "Obligation" },
  { key: "fonds", label: "Fonds (unit trust)" },
  { key: "etf", label: "ETF" },
  { key: "action", label: "Action" },
  { key: "autre", label: "Autre" },
] as const;

export const KIND_LABEL: Record<string, string> = Object.fromEntries(KINDS.map((k) => [k.key, k.label]));

export const RISK_LABEL: Record<string, string> = {
  "1": "1 – Très faible",
  "2": "2 – Faible",
  "3": "3 – Moyen",
  "4": "4 – Élevé",
  "5": "5 – Très élevé",
};

export const CURRENCIES = ["MUR", "USD", "EUR", "GBP", "ZAR"] as const;
