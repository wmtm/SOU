/**
 * The monthly routine. Some items are detected from what is already recorded in S.O.U.
 * ("auto"); the others are ticked by hand. S.O.U. never moves money: the transfer and the
 * orders are done by you, at your bank and broker.
 */
export type ChecklistItem = {
  key: string;
  label: string;
  help: string;
  href?: string;
  /** detection rule computed on the server, see lib/plan-data.ts */
  auto?: "plan" | "depot" | "achat" | "cours" | "decisions" | "demarches";
};

export const MONTHLY_CHECKLIST: ChecklistItem[] = [
  { key: "virement", label: "Virer notre versement du mois", help: "Depuis la banque, vers le compte ou le pot d'investissement. Vous le faites vous-mêmes : S.O.U. ne touche jamais à l'argent." },
  { key: "plan", label: "Valider le plan du mois", help: "Combien va sur chaque route, et ce qu'on met de côté pour limiter les frais.", href: "#plan", auto: "plan" },
  { key: "depot", label: "Enregistrer le versement dans S.O.U.", help: "Un « dépôt », ou un achat payé directement depuis la banque (plan d'épargne d'un fonds).", href: "/portefeuille/transactions/nouvelle?type=depot", auto: "depot" },
  { key: "ordres", label: "Passer les achats prévus", help: "Chez le courtier, la banque ou le gestionnaire de fonds, vous-mêmes. Rien à acheter ce mois ? Cochez quand même : la décision est prise.", href: "/intermediaires" },
  { key: "achats", label: "Enregistrer les achats et classer les avis d'opéré", help: "Recopiez les chiffres de l'avis (quantité, prix, frais).", href: "/portefeuille/transactions/nouvelle", auto: "achat" },
  { key: "revenus", label: "Noter les dividendes et intérêts reçus", help: "Regardez les relevés : un revenu oublié fausse le rendement. Rien reçu ? Cochez.", href: "/portefeuille/revenus" },
  { key: "cours", label: "Mettre à jour les cours et le taux de change", help: "Pour que la valeur affichée reste honnête.", href: "/cours", auto: "cours" },
  { key: "demarches", label: "Faire le point sur nos démarches", help: "Relances à faire, réponses reçues, documents demandés.", href: "/demarches", auto: "demarches" },
  { key: "charte", label: "Relire la charte ensemble (5 minutes)", help: "Surtout si les marchés ont bougé. Et répondre aux décisions en attente.", href: "/charte", auto: "decisions" },
];
