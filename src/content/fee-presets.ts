/**
 * Fee presets for the fee calculator. Each preset cites the facts it is built from.
 * Foreign-currency minimums are converted to MUR with the USD rate passed in.
 * Values marked "à vérifier" in FACTS stay à vérifier here: the UI shows the flag.
 */
import type { FeeSchedule } from "@/lib/money/fees";

export type FeePreset = {
  id: string;
  label: string;
  route: "sem" | "gov" | "funds" | "global";
  factIds: string[];
  explain: string;
  /** Build the schedule; usdRate = MUR per USD. */
  build: (usdRate: number) => FeeSchedule;
  editable: (keyof FeeSchedule)[];
  /** Example values only (not a confirmed tariff): never used to compute a plan minimum. */
  placeholder?: boolean;
};

export const FEE_PRESETS: FeePreset[] = [
  {
    id: "global-mcb-ibkr",
    label: "International : virement MCB + ordre IBKR",
    route: "global",
    factIds: ["fx-mcb-swift", "global-ibkr-fees"],
    explain:
      "Virement SWIFT (Rs 250) + commission de transfert 0,125 % (min. USD 10, max. USD 75) + commission IBKR minimum USD 1 par ordre (actions et ETF américains). Pour un ETF UCITS coté à Londres, le minimum IBKR est plus élevé (GBP 3 par ordre au tarif Fixed) : augmentez les « frais fixes » en conséquence. Hors frais des banques intermédiaires et marge de change (à ajouter si vous la connaissez).",
    build: (usd) => ({ fixed: 250 + 1 * usd, pct2: 0.125, pct2Min: 10 * usd, pct2Max: 75 * usd, fxPct: 0 }),
    editable: ["fixed", "pct2", "pct2Min", "pct2Max", "fxPct"],
  },
  {
    id: "funds-entry",
    label: "Fonds local : frais d'entrée (ex. 0,75 %)",
    route: "funds",
    factIds: ["funds-mcb-titan"],
    explain: "Frais d'entrée en % du montant investi (0,75 % pour MCB Tracker Fund). Les frais annuels (gestion et autres, jusqu'à environ 1,25 %/an pour ce fonds) s'y ajoutent dans la durée.",
    build: () => ({ pct: 0.75 }),
    editable: ["pct"],
  },
  {
    id: "sem-custom",
    label: "Actions SEM : barème de votre courtier",
    route: "sem",
    factIds: ["sem-fee-structure"],
    explain:
      "Nous n'avons pas pu confirmer le barème actuel. Saisissez le % et le minimum par ordre indiqués par votre courtier (valeurs d'exemple ci-dessous, à remplacer).",
    build: () => ({ pct: 1, pctMin: 0 }),
    editable: ["pct", "pctMin", "fixed"],
    placeholder: true,
  },
  {
    id: "gov-fixed",
    label: "Titres d'État : courtage fixe (ex. Rs 100)",
    route: "gov",
    factIds: ["gov-brokerage-fee"],
    explain: "Exemple des règles FSC : Rs 100 au total pour une transaction ≤ Rs 1 million. Votre banque peut ajouter ses frais.",
    build: () => ({ fixed: 100 }),
    editable: ["fixed"],
  },
];
