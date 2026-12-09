/**
 * Hosting options for S.O.U. itself, priced in USD from the facts in facts.ts
 * (topic "hosting"). Never edit a price here without updating its fact.
 */
export type HostingOption = {
  id: "render-neon" | "render-full" | "free";
  title: string;
  monthlyUsd: string;
  factIds: string[];
  pros: string[];
  cons: string[];
  recommended?: boolean;
};

export const HOSTING_OPTIONS: HostingOption[] = [
  {
    id: "render-neon",
    title: "Render Starter + base Neon gratuite",
    monthlyUsd: "7",
    factIds: ["render-paid-pricing", "neon-free"],
    recommended: true,
    pros: ["Moitié prix de l'option complète", "Application toujours allumée", "1 Go de base : des années de marge pour un foyer"],
    cons: [
      "Historique de restauration Neon de 6 heures seulement : les sauvegardes quotidiennes (étape 6) deviennent indispensables",
      "Deux comptes à gérer (Render et Neon)",
      "Première requête après 5 minutes d'inactivité un peu plus lente (réveil de la base)",
    ],
  },
  {
    id: "render-full",
    title: "Tout chez Render (service Starter + Postgres Basic)",
    monthlyUsd: "13",
    factIds: ["render-paid-pricing", "render-pitr"],
    pros: ["Un seul compte, une seule facture", "Restauration à un instant donné sur 3 jours"],
    cons: ["Environ deux fois plus cher", "Stockage facturé en plus (quelques centimes pour 1 Go)"],
  },
  {
    id: "free",
    title: "Tout gratuit (Render Free + Neon Free)",
    monthlyUsd: "0",
    factIds: ["render-free-limits", "neon-free"],
    pros: ["Aucun coût"],
    cons: [
      "L'application s'endort après 15 minutes : environ une minute d'attente à chaque ouverture",
      "Pas de tâches planifiées sur Render Free : sauvegardes et rappels à organiser ailleurs",
      "Historique de restauration de 6 heures",
    ],
  },
];
