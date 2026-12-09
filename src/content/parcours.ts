/**
 * Guided paths ("Parcours"), one per investment route.
 * Numbers that are not general knowledge always come from FACTS (src/content/facts.ts).
 */

export type Route = "sem" | "gov" | "funds" | "global";

export type RequestTemplate = {
  id: string;
  title: string;
  /** Days without news before the app suggests following up. */
  followUpDays: number;
  steps: { title: string; detail?: string }[];
};

export type Parcours = {
  route: Route;
  slug: string;
  title: string;
  short: string;
  emoji: string;
  riskLevel: 1 | 2 | 3 | 4 | 5;
  riskLabel: string;
  whatItIs: string[];
  income: string;
  returns: string;
  fees: string;
  factIds: string[];
  who: string[];
  documents: string[];
  minimums: string;
  steps: { title: string; detail: string; duration: string }[];
  after: string[];
  warnings: string[];
  templates: RequestTemplate[];
};

export const ROUTE_LABELS: Record<Route, string> = {
  sem: "Actions locales (SEM)",
  gov: "Titres d'État",
  funds: "Fonds (unit trusts)",
  global: "Actions & ETF internationaux",
};

export const ROUTE_SHORT: Record<Route, string> = {
  sem: "Bourse locale",
  gov: "Titres d'État",
  funds: "Fonds",
  global: "International",
};

export const PARCOURS: Parcours[] = [
  // ------------------------------------------------------------------ GOV
  {
    route: "gov",
    slug: "titres-etat",
    title: "Titres d'État : Bons du Trésor et obligations",
    short: "Prêter à l'État mauricien, en roupies, pour une durée connue.",
    emoji: "🏛️",
    riskLevel: 1,
    riskLabel: "Très faible",
    whatItIs: [
      "Quand vous achetez un Bon du Trésor ou une obligation d'État, vous prêtez de l'argent au Gouvernement de Maurice. En échange, il vous rembourse à une date connue (l'échéance) et vous verse des intérêts.",
      "Bons du Trésor (Treasury Bills) : durées courtes (moins d'un an). Treasury Notes et obligations (Bonds) : plusieurs années, avec des intérêts (coupons) versés régulièrement.",
      "Obligations d'épargne (Savings Bonds) : émissions ponctuelles réservées aux particuliers résidents, avec des montants minimums plus accessibles.",
    ],
    income: "Des intérêts (coupons) à dates fixes, puis le remboursement du capital à l'échéance.",
    returns:
      "Le taux est fixé à l'émission (adjudication ou prospectus) et publié par la Banque de Maurice. Pas de surprise si vous gardez le titre jusqu'à l'échéance.",
    fees: "Frais de courtage fixés par la FSC en montants fixes par tranche pour les titres d'État (voir sources). Votre banque peut ajouter ses propres frais : demandez-les par écrit.",
    factIds: ["gov-tbill-auction", "gov-retail-access", "gov-savings-bonds", "gov-tnotes-multiples", "gov-brokerage-fee", "tax-interest"],
    who: [
      "Votre banque (les banques « Primary Dealers » participent aux adjudications).",
      "La Banque de Maurice publie les avis d'émission et les prospectus des obligations d'épargne.",
      "Un courtier agréé (investment dealer) pour acheter ou revendre des titres cotés.",
    ],
    documents: [
      "Carte d'identité nationale (ou passeport)",
      "Justificatif de domicile récent (facture d'eau/électricité, relevé bancaire)",
      "Coordonnées bancaires (compte qui recevra les intérêts et le remboursement)",
      "Formulaire de souscription (fourni par la banque ou annexé au prospectus)",
      "Souvent : un compte CDS (dépend du produit — demandez à la banque)",
    ],
    minimums:
      "Attention : les montants sont élevés pour notre budget. Bons du Trésor adjugés par multiples de Rs 100 000 ; Treasury Notes négociables par Rs 50 000 ; obligations d'épargne passées par Rs 25 000 ou Rs 50 000. Il faut donc épargner plusieurs mois avant de souscrire.",
    steps: [
      { title: "Mettre de côté le montant minimum", detail: "Épargnez sur un compte d'épargne jusqu'à atteindre le minimum (par exemple Rs 25 000 ou Rs 50 000). L'opulence-mètre vous montrera l'avancement.", duration: "Plusieurs mois" },
      { title: "Repérer une émission ouverte", detail: "Consultez les communiqués de la Banque de Maurice, ou demandez à votre banque quelles émissions sont accessibles aux particuliers en ce moment.", duration: "1 jour" },
      { title: "Lire le prospectus", detail: "Notez : taux, durée, dates des coupons, montant minimum et maximum, date limite de souscription, possibilité de revendre avant l'échéance.", duration: "30 min" },
      { title: "Remplir et déposer le formulaire", detail: "À la banque (ou selon les instructions du prospectus), avec vos pièces d'identité. Gardez le reçu.", duration: "1 visite" },
      { title: "Payer et recevoir la confirmation", detail: "Le montant est débité de votre compte. Vous recevez un certificat ou un relevé de détention.", duration: "Quelques jours à quelques semaines" },
    ],
    after: [
      "Enregistrez l'achat dans S.O.U. (type « Achat », placement « Obligation » ou « Bon du Trésor »), avec la date d'échéance et le taux.",
      "À chaque coupon : enregistrez un « Intérêt ». À l'échéance : enregistrez une « Échéance ».",
      "Rangez le certificat ou le relevé dans un endroit sûr.",
    ],
    warnings: [
      "Revendre avant l'échéance est possible pour certains titres, mais le prix peut alors être inférieur à ce que vous avez payé.",
      "Les intérêts des titres d'État sont a priori imposables (seuls les intérêts d'épargne et de dépôts à terme sont exonérés, selon la MRA) : voir Impôts.",
    ],
    templates: [
      {
        id: "gov-subscribe",
        title: "Souscrire à un titre d'État",
        followUpDays: 7,
        steps: [
          { title: "Atteindre le montant minimum d'épargne" },
          { title: "Identifier une émission ouverte aux particuliers", detail: "Communiqués BoM ou conseiller bancaire" },
          { title: "Lire le prospectus et noter taux, durée, minimum, date limite" },
          { title: "Demander à la banque ses frais par écrit" },
          { title: "Réunir les documents (ID, justificatif de domicile, RIB)" },
          { title: "Déposer le formulaire de souscription" },
          { title: "Paiement effectué" },
          { title: "Confirmation / certificat reçu" },
          { title: "Achat enregistré dans S.O.U." },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ FUNDS
  {
    route: "funds",
    slug: "fonds",
    title: "Fonds locaux (unit trusts)",
    short: "Mettre nos roupies en commun avec d'autres, gérées par des pros.",
    emoji: "🧺",
    riskLevel: 3,
    riskLabel: "Faible à moyen (selon le fonds)",
    whatItIs: [
      "Un fonds (unit trust, ou « CIS ») regroupe l'argent de nombreux investisseurs. Un gérant l'investit dans un panier d'actions, d'obligations ou de placements monétaires.",
      "Vous achetez des « parts ». Leur valeur (la VL, ou NAV) est calculée régulièrement et publiée par le gestionnaire.",
      "Avantage pour nous : plusieurs fonds acceptent des plans d'épargne mensuels dès Rs 500 ou Rs 1 000, ce qui colle bien à un budget de Rs 2 000 par mois.",
    ],
    income:
      "Selon le fonds : distributions régulières (fonds « de distribution ») ou revenus réinvestis automatiquement (fonds « de capitalisation »). Pour un objectif de revenu, regardez la politique de distribution.",
    returns:
      "Variable : dépend de ce que contient le fonds. Un fonds obligataire bouge peu ; un fonds actions peut baisser fortement certaines années. Les performances passées sont publiées dans la fiche (factsheet) mais ne garantissent rien.",
    fees:
      "Trois couches à regarder : frais d'entrée (à l'achat), frais de sortie (à la revente), frais de gestion annuels (prélevés dans la valeur des parts). Exemple vérifiable : MCB Tracker Fund, entrée 0,75 %, sortie 0,25 %, gestion 0,80 %/an plus jusqu'à 0,45 %/an d'autres frais annuels (fiche d'octobre 2026).",
    factIds: ["funds-authorised", "funds-mcb-titan", "funds-mcb-2035", "funds-mcb-oriental", "funds-sicom-general", "tax-trust-distributions"],
    who: [
      "Les sociétés de gestion et leurs distributeurs (banques, courtiers).",
      "Exemples cités dans nos sources : MCB Capital Markets / MCB Stockbrokers, SICOM.",
      "Vérifiez toujours que le fonds est autorisé par la FSC.",
    ],
    documents: [
      "Carte d'identité nationale (ou passeport) des deux titulaires si compte joint",
      "Justificatif de domicile récent",
      "Coordonnées bancaires (pour le prélèvement mensuel et les distributions)",
      "Formulaire de souscription du fonds + mandat de prélèvement (plan d'épargne)",
      "Parfois : justificatif de revenus / origine des fonds (KYC)",
    ],
    minimums:
      "Plans d'épargne mensuels dès Rs 500 (MCB Tracker Fund, SICOM General Fund) ou Rs 1 000 (MCB 2035 Target Date Fund, fiche 2024) selon les fiches consultées. Versements ponctuels : souvent Rs 10 000 ou plus.",
    steps: [
      { title: "Comparer 2 ou 3 fonds", detail: "Lisez les fiches (factsheets) : ce que le fonds contient, son niveau de risque, ses frais, sa politique de distribution.", duration: "1 soirée" },
      { title: "Vérifier l'agrément FSC", detail: "Cherchez le fonds et son gestionnaire dans le registre de la FSC.", duration: "15 min" },
      { title: "Demander le prospectus et le formulaire", detail: "Au distributeur (agence, en ligne). Demandez la fiche de frais la plus récente.", duration: "1 jour" },
      { title: "Remplir et signer", detail: "Formulaire + mandat de prélèvement mensuel. Précisez compte joint si vous investissez à deux.", duration: "1 visite ou en ligne" },
      { title: "Premier prélèvement et confirmation", detail: "Vous recevez une confirmation avec le nombre de parts achetées et la VL utilisée.", duration: "1 à 3 semaines" },
    ],
    after: [
      "Chaque mois : enregistrez l'achat de parts (montant, VL, nombre de parts) — ou une fois par trimestre à partir du relevé.",
      "Mettez à jour la VL dans « Cours » quand vous recevez un relevé.",
      "Enregistrez les distributions comme « Dividende ».",
    ],
    warnings: [
      "Un fonds actions peut perdre de la valeur. Prévoyez de rester investis plusieurs années.",
      "Les frais de gestion sont discrets mais permanents : 1 % par an, c'est beaucoup sur 20 ans.",
    ],
    templates: [
      {
        id: "funds-plan",
        title: "Mettre en place un plan d'épargne dans un fonds",
        followUpDays: 7,
        steps: [
          { title: "Comparer 2 ou 3 fonds (risque, frais, distributions)" },
          { title: "Vérifier l'agrément FSC du fonds et du gestionnaire" },
          { title: "Obtenir prospectus, fiche de frais et formulaire" },
          { title: "Réunir les documents KYC" },
          { title: "Signer le formulaire et le mandat de prélèvement" },
          { title: "Premier prélèvement effectué" },
          { title: "Confirmation reçue (nombre de parts, VL)" },
          { title: "Premier achat enregistré dans S.O.U." },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ SEM
  {
    route: "sem",
    slug: "bourse-maurice",
    title: "Actions à la Bourse de Maurice (SEM)",
    short: "Devenir (un peu) propriétaires d'entreprises mauriciennes.",
    emoji: "🏝️",
    riskLevel: 4,
    riskLabel: "Moyen à élevé",
    whatItIs: [
      "Une action est une petite part d'une entreprise. Si l'entreprise fait des bénéfices, elle peut verser une partie aux actionnaires : le dividende.",
      "À Maurice, les actions cotées s'échangent à la SEM. Pour acheter, il faut un compte CDS (où sont conservées vos actions) et un courtier agréé (investment dealer) qui passe vos ordres.",
    ],
    income: "Des dividendes, souvent une ou deux fois par an, décidés par chaque entreprise (rien n'est garanti).",
    returns:
      "Variable. Le cours peut monter ou baisser fortement. Sur une seule entreprise, le risque est élevé ; il baisse en diversifiant (ou en passant par un fonds qui suit l'indice).",
    fees:
      "Frais de courtage à chaque achat et vente (partagés entre courtier, SEM, FSC et CDS). Chaque courtier doit publier son barème maximum. Avec de petits montants, un éventuel minimum de frais pèse lourd : regroupez vos achats.",
    factIds: ["sem-dealers-licensed", "sem-dealers-list", "sem-fee-structure", "cds-participant", "cds-mcb-online", "tax-local-dividends", "tax-no-cgt"],
    who: [
      "Un courtier agréé par la FSC (liste sur le site de la SEM, à recouper avec le registre FSC).",
      "Le CDS, via votre courtier ou votre banque, pour le compte titres.",
    ],
    documents: [
      "Carte d'identité nationale (obligatoire pour un adulte selon les procédures CDS)",
      "Justificatif de domicile récent",
      "Coordonnées bancaires",
      "Formulaire d'ouverture de compte CDS (« Securities Account ») et formulaire d'ouverture chez le courtier",
      "Pour un compte joint : les pièces des deux titulaires",
    ],
    minimums:
      "Pas de minimum légal connu pour acheter une action, mais le courtier peut appliquer des frais minimums par ordre : demandez-les avant le premier achat.",
    steps: [
      { title: "Choisir un courtier agréé", detail: "Comparez 2 ou 3 courtiers : barème de frais, frais minimum par ordre, plateforme en ligne, qualité du contact.", duration: "1 à 2 soirées" },
      { title: "Vérifier l'agrément FSC", detail: "Cherchez le nom exact dans le registre de la FSC (licence « Investment Dealer »).", duration: "15 min" },
      { title: "Ouvrir le compte CDS et le compte courtier", detail: "Souvent en même temps, chez le courtier (ou en ligne chez certaines banques). Notez votre numéro de compte CDS.", duration: "Quelques jours à 2 semaines" },
      { title: "Alimenter le compte", detail: "Virement vers le compte indiqué par le courtier.", duration: "1 à 2 jours" },
      { title: "Passer un premier ordre", detail: "Choisissez l'action, la quantité et un prix limite (le prix maximum que vous acceptez de payer). Évitez d'acheter au « prix du marché » sans limite.", duration: "10 min" },
      { title: "Règlement-livraison", detail: "Les actions arrivent sur votre compte CDS et l'argent est débité quelques jours après l'exécution. Vous recevez un avis d'opéré (contract note).", duration: "Quelques jours" },
    ],
    after: [
      "Enregistrez l'achat avec l'avis d'opéré : quantité, prix, frais.",
      "Mettez à jour les cours de temps en temps dans « Cours » (saisie manuelle pour la SEM).",
      "Vérifiez votre relevé CDS (envoyé périodiquement) : il fait foi.",
    ],
    warnings: [
      "Ne mettez pas tout sur une seule entreprise.",
      "Une baisse de cours n'est une perte réelle que si vous vendez.",
    ],
    templates: [
      {
        id: "sem-cds",
        title: "Ouvrir un compte CDS et un compte chez un courtier",
        followUpDays: 5,
        steps: [
          { title: "Comparer 2 ou 3 courtiers (frais, minimum par ordre, plateforme)" },
          { title: "Vérifier le courtier choisi dans le registre FSC" },
          { title: "Demander la checklist KYC du courtier" },
          { title: "Réunir ID, justificatif de domicile et RIB des deux titulaires" },
          { title: "Remplir le formulaire CDS et le formulaire courtier" },
          { title: "Déposer / envoyer le dossier" },
          { title: "Numéro de compte CDS reçu" },
          { title: "Accès à la plateforme reçu" },
        ],
      },
      {
        id: "sem-first-buy",
        title: "Premier achat d'actions à la SEM",
        followUpDays: 3,
        steps: [
          { title: "Choisir l'action (ou les actions) et lire les dernières publications" },
          { title: "Calculer les frais dans S.O.U. (seuil d'alerte)" },
          { title: "Virer l'argent au courtier" },
          { title: "Passer l'ordre avec un prix limite" },
          { title: "Ordre exécuté — avis d'opéré reçu" },
          { title: "Achat enregistré dans S.O.U." },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ GLOBAL
  {
    route: "global",
    slug: "international",
    title: "Actions et ETF internationaux",
    short: "Acheter un petit bout du monde entier, en dollars.",
    emoji: "🌍",
    riskLevel: 3,
    riskLabel: "Moyen (ETF diversifié) à élevé (action seule)",
    whatItIs: [
      "Un ETF (fonds indiciel coté) est un fonds qui s'achète en bourse comme une action et qui suit un indice : par exemple des milliers d'entreprises du monde entier. C'est une façon simple et peu chère de diversifier.",
      "Pour y accéder depuis Maurice, il faut un courtier international qui accepte les résidents mauriciens, et convertir des roupies en dollars (ou euros).",
    ],
    income:
      "Les ETF « de distribution » versent les dividendes (souvent trimestriellement) ; les ETF « de capitalisation » les réinvestissent. Attention à la retenue à la source étrangère sur les dividendes.",
    returns:
      "Variable : un ETF actions mondial peut baisser fortement certaines années. S'y ajoute le risque de change : si la roupie se renforce face au dollar, la valeur en roupies baisse, et inversement.",
    fees:
      "Plusieurs couches : virement international de la banque (fixe + commission), marge de change, commission du courtier par ordre (avec un minimum), frais de gestion de l'ETF. Avec Rs 2 000 par mois, les frais fixes du virement peuvent dépasser 10 % : il faut regrouper (voir le calculateur de frais).",
    factIds: ["global-ibkr-eligibility", "global-ibkr-fees", "global-other-brokers", "fx-mcb-swift", "fx-spread", "tax-foreign-income", "tax-us-withholding", "global-ucits"],
    who: [
      "Un courtier international régulé qui accepte les résidents de Maurice. Interactive Brokers est cité par des comparateurs, à confirmer lors de l'inscription.",
      "Alternative locale : le service de courtage d'une banque mauricienne donnant accès aux marchés mondiaux (comparez les frais).",
      "Votre banque, pour le virement en devises.",
    ],
    documents: [
      "Passeport ou carte d'identité nationale",
      "Justificatif de domicile récent (souvent < 3 mois)",
      "Numéro fiscal mauricien (TAN) et déclaration de résidence fiscale",
      "Formulaire W-8BEN (rempli en ligne chez le courtier) pour les titres américains",
      "Informations sur revenus, patrimoine et expérience (questionnaire du courtier)",
      "Ne communiquez JAMAIS vos mots de passe à qui que ce soit (S.O.U. ne les demande pas)",
    ],
    minimums:
      "IBKR : pas de dépôt minimum selon sa fiche, mais commission minimum par ordre. Le vrai minimum, c'est le coût du virement : regroupez vos versements (par exemple tous les 6 ou 12 mois).",
    steps: [
      { title: "Comparer les courtiers et vérifier leur régulation", detail: "Vérifiez que « Mauritius » est proposé comme pays de résidence, quelle entité vous servira, et sa régulation. Méfiez-vous des plateformes de CFD/forex : ce n'est pas notre objectif.", duration: "1 à 2 soirées" },
      { title: "Ouvrir le compte en ligne", detail: "Formulaire, questionnaire, W-8BEN, pièces d'identité. Choisissez un compte simple (« cash »), sans effet de levier ni options.", duration: "1 heure + 1 à 5 jours de vérification" },
      { title: "Demander la grille de frais de votre banque", detail: "Virement SWIFT sortant, commission, frais de la banque intermédiaire, taux de change appliqué.", duration: "1 jour" },
      { title: "Faire le premier virement (groupé)", detail: "Utilisez exactement les coordonnées bancaires affichées dans votre espace courtier (avec la référence demandée).", duration: "2 à 5 jours ouvrés" },
      { title: "Convertir et acheter", detail: "Convertissez en USD si nécessaire, puis achetez l'ETF avec un ordre à cours limité.", duration: "15 min" },
    ],
    after: [
      "Enregistrez : le dépôt (en MUR), la conversion (MUR → USD avec le taux réel obtenu), puis l'achat (en USD, avec le taux du jour).",
      "Dividendes : enregistrez le brut ET la retenue à la source (champ « Impôt retenu »).",
      "Téléchargez les relevés annuels du courtier (utile pour la déclaration d'impôt).",
    ],
    warnings: [
      "Risque de change : la valeur en roupies bouge aussi avec le dollar.",
      "Fiscalité étrangère : retenue à la source (30 % sur les dividendes US sans convention, à vérifier) et questions de succession pour les ETF américains — voir Impôts.",
      "Un « courtier » qui vous contacte spontanément (WhatsApp, réseaux sociaux) est presque toujours une arnaque.",
    ],
    templates: [
      {
        id: "global-open",
        title: "Ouvrir un compte chez un courtier international",
        followUpDays: 5,
        steps: [
          { title: "Comparer 2 courtiers (Maurice accepté ? régulation ? frais ?)" },
          { title: "Vérifier la régulation du courtier choisi" },
          { title: "Remplir la demande en ligne (compte cash, sans levier)" },
          { title: "Remplir le W-8BEN" },
          { title: "Envoyer les pièces (ID, justificatif de domicile)" },
          { title: "Compte approuvé" },
          { title: "Activer la double authentification chez le courtier" },
        ],
      },
      {
        id: "global-first-buy",
        title: "Premier virement MUR → USD et premier achat d'ETF",
        followUpDays: 4,
        steps: [
          { title: "Obtenir la grille de frais de la banque (SWIFT, commission, change)" },
          { title: "Calculer les frais dans S.O.U. et choisir le montant groupé" },
          { title: "Faire le virement avec la référence du courtier" },
          { title: "Fonds reçus chez le courtier" },
          { title: "Conversion en USD effectuée (noter le taux)" },
          { title: "Ordre d'achat passé (cours limité)" },
          { title: "Dépôt, conversion et achat enregistrés dans S.O.U." },
        ],
      },
    ],
  },
];

export const EXTRA_TEMPLATES: RequestTemplate[] = [
  {
    id: "emergency-fund",
    title: "Constituer notre fonds d'urgence",
    followUpDays: 30,
    steps: [
      { title: "Calculer nos dépenses mensuelles essentielles" },
      { title: "Fixer la cible (3 à 6 mois de dépenses)" },
      { title: "Ouvrir ou choisir un compte d'épargne séparé" },
      { title: "Mettre en place un virement automatique" },
      { title: "Cible atteinte 🎉" },
    ],
  },
];

export const ALL_TEMPLATES: (RequestTemplate & { route: Route | null })[] = [
  ...PARCOURS.flatMap((p) => p.templates.map((t) => ({ ...t, route: p.route }))),
  ...EXTRA_TEMPLATES.map((t) => ({ ...t, route: null })),
];

export function parcoursBySlug(slug: string) {
  return PARCOURS.find((p) => p.slug === slug);
}

export function parcoursByRoute(route: string) {
  return PARCOURS.find((p) => p.route === route);
}
