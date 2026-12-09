/**
 * Learning centre: short lessons (2–3 min), in a logical order, with a small quiz each.
 * Lessons explain general concepts; anything Mauritius-specific links to sourced facts.
 */

export type QuizQuestion = { q: string; choices: string[]; answer: number; why: string };

export type Lesson = {
  slug: string;
  title: string;
  emoji: string;
  minutes: number;
  /** Paragraphs. "## " starts a subheading, "- " a bullet. */
  body: string[];
  takeaway: string;
  quiz: QuizQuestion[];
  related?: string[]; // glossary slugs
};

export const LESSONS: Lesson[] = [
  {
    slug: "pourquoi-investir",
    title: "Épargner, investir, spéculer : quelle différence ?",
    emoji: "🌱",
    minutes: 2,
    body: [
      "Épargner, c'est mettre de l'argent de côté, en sécurité, disponible rapidement. Investir, c'est confier cet argent à quelque chose qui peut produire un revenu ou prendre de la valeur avec le temps : une entreprise, un prêt à l'État, un fonds.",
      "Spéculer, c'est parier sur un mouvement de prix à court terme. Ce n'est pas notre jeu : S.O.U. ne parle ni de crypto, ni de levier, ni de trading.",
      "## Dans quel ordre ?",
      "- D'abord un fonds d'urgence (3 à 6 mois de dépenses) sur un compte d'épargne.",
      "- Ensuite, investir régulièrement de petites sommes, pour longtemps.",
      "- Enfin, laisser le temps et les intérêts composés travailler.",
    ],
    takeaway: "On investit seulement l'argent dont on n'aura pas besoin avant plusieurs années.",
    quiz: [
      {
        q: "Que faut-il avoir avant de commencer à investir ?",
        choices: ["Un fonds d'urgence", "Un compte de trading avec effet de levier", "Au moins Rs 1 million"],
        answer: 0,
        why: "Le fonds d'urgence évite de devoir vendre au mauvais moment si un imprévu arrive.",
      },
      {
        q: "Acheter et revendre une action dans la même journée pour gagner sur la variation, c'est…",
        choices: ["Investir", "Spéculer", "Épargner"],
        answer: 1,
        why: "C'est un pari sur un mouvement de prix à court terme : de la spéculation.",
      },
    ],
    related: ["fonds-urgence"],
  },
  {
    slug: "action",
    title: "C'est quoi, une action ?",
    emoji: "🏢",
    minutes: 2,
    body: [
      "Une action est une petite part d'une entreprise. En l'achetant, vous devenez (un peu) propriétaires de cette entreprise.",
      "Si l'entreprise fait des bénéfices, son conseil d'administration peut décider d'en distribuer une partie aux actionnaires : c'est le dividende. Rien ne l'y oblige.",
      "Le prix de l'action (son cours) change tous les jours selon l'offre et la demande. Il peut monter… ou baisser, parfois beaucoup.",
      "## Où les acheter ?",
      "À Maurice, à la Bourse de Maurice (SEM), via un courtier agréé et un compte CDS. À l'étranger, via un courtier international.",
    ],
    takeaway: "Une action = une part d'entreprise. Revenu possible (dividende), mais rien n'est garanti.",
    quiz: [
      {
        q: "Un dividende est…",
        choices: ["Garanti chaque année", "Une part des bénéfices que l'entreprise décide de distribuer", "Un frais payé au courtier"],
        answer: 1,
        why: "L'entreprise décide chaque année ; elle peut le réduire ou le supprimer.",
      },
    ],
    related: ["action", "dividende", "cours", "sem", "cds"],
  },
  {
    slug: "obligation",
    title: "C'est quoi, une obligation ?",
    emoji: "📜",
    minutes: 2,
    body: [
      "Une obligation est un prêt. Vous prêtez de l'argent à un État ou à une entreprise. En échange, il vous verse des intérêts (coupons) et vous rembourse à une date fixée : l'échéance.",
      "Un Bon du Trésor est un prêt de courte durée à l'État (moins d'un an). Une obligation d'État dure plusieurs années.",
      "## Pourquoi c'est moins risqué ?",
      "Si vous gardez l'obligation jusqu'à l'échéance et que l'emprunteur est solide, vous savez à l'avance ce que vous allez recevoir. Le risque principal est que l'emprunteur ne puisse pas rembourser — faible pour l'État mauricien, plus élevé pour une petite entreprise.",
      "Si vous revendez avant l'échéance, le prix peut être plus haut ou plus bas que le prix d'achat (il bouge avec les taux d'intérêt).",
    ],
    takeaway: "Une obligation = un prêt avec intérêts et date de remboursement connue.",
    quiz: [
      {
        q: "Le coupon d'une obligation, c'est…",
        choices: ["L'intérêt versé régulièrement", "Le prix de l'obligation", "Une réduction au supermarché"],
        answer: 0,
        why: "Le coupon est l'intérêt versé au prêteur (vous).",
      },
      {
        q: "Si je garde une obligation d'État jusqu'à l'échéance…",
        choices: ["Je récupère le montant prévu, sauf défaut de l'État", "Je peux tout perdre si la bourse baisse", "Je ne touche rien"],
        answer: 0,
        why: "À l'échéance, l'emprunteur rembourse la valeur prévue.",
      },
    ],
    related: ["obligation", "bon-tresor", "coupon", "echeance"],
  },
  {
    slug: "fonds-etf",
    title: "Fonds et ETF : acheter un panier",
    emoji: "🧺",
    minutes: 3,
    body: [
      "Un fonds (unit trust, ou CIS) rassemble l'argent de nombreuses personnes. Un gérant l'investit dans un panier de placements. Vous achetez des « parts » ; leur valeur (VL ou NAV) est publiée régulièrement.",
      "Un ETF est un fonds coté en bourse, qui suit généralement un indice (par exemple les grandes entreprises mondiales). On l'achète comme une action, via un courtier.",
      "## Les avantages",
      "- Diversification immédiate : un seul achat = des dizaines ou milliers d'entreprises.",
      "- Petits montants possibles (plans d'épargne mensuels pour certains fonds locaux).",
      "## Ce qu'il faut regarder",
      "- Ce que contient le fonds (actions ? obligations ? quel pays ?).",
      "- Les frais : d'entrée, de sortie, de gestion annuels.",
      "- Distribution ou capitalisation des revenus.",
    ],
    takeaway: "Un fonds = un panier géré pour nous. Toujours vérifier ce qu'il contient et ses frais.",
    quiz: [
      {
        q: "Quel est le principal avantage d'un ETF mondial ?",
        choices: ["Il est garanti", "Il diversifie sur beaucoup d'entreprises en un seul achat", "Il n'a aucun frais"],
        answer: 1,
        why: "Un seul achat répartit l'argent sur de nombreuses entreprises.",
      },
    ],
    related: ["fonds", "etf", "vl", "capitalisation", "frais-gestion"],
  },
  {
    slug: "risque-rendement",
    title: "Risque et rendement : les deux font la paire",
    emoji: "⚖️",
    minutes: 2,
    body: [
      "Règle d'or : plus un placement peut rapporter, plus il peut aussi faire perdre. Il n'existe pas de placement à fort rendement ET sans risque.",
      "Le risque, c'est surtout la variation : un placement risqué peut perdre 20 ou 30 % en une année, puis remonter (ou pas).",
      "## Notre échelle S.O.U.",
      "- 1 – Très faible : titres d'État conservés jusqu'à l'échéance.",
      "- 2–3 – Faible à moyen : fonds obligataires, fonds diversifiés, ETF mondiaux sur longue durée.",
      "- 4–5 – Élevé : quelques actions individuelles.",
      "Notre profil (faible à moyen) mélange surtout du 1 à 3, avec un peu de 4.",
    ],
    takeaway: "« Rendement élevé garanti » n'existe pas. Si on vous le promet, fuyez.",
    quiz: [
      {
        q: "On vous propose 3 % par mois « garantis ». C'est…",
        choices: ["Une belle opportunité", "Un signal d'alarme typique d'arnaque", "Normal pour un fonds"],
        answer: 1,
        why: "Un rendement élevé et garanti est la signature classique des arnaques.",
      },
    ],
    related: ["risque", "rendement", "volatilite"],
  },
  {
    slug: "diversification",
    title: "Ne pas mettre tous ses œufs dans le même panier",
    emoji: "🥚",
    minutes: 2,
    body: [
      "Diversifier, c'est répartir son argent entre plusieurs placements qui ne réagissent pas tous de la même façon.",
      "Si une entreprise va mal, les autres compensent. Si les actions baissent, les obligations bougent souvent moins.",
      "## Chez nous",
      "S.O.U. suit 4 routes : titres d'État, fonds, actions locales, international. L'onglet « Répartition » compare notre mélange réel à notre mélange cible et suggère un rééquilibrage s'il s'en éloigne trop.",
    ],
    takeaway: "Plusieurs paniers = moins de mauvaises surprises.",
    quiz: [
      {
        q: "Rééquilibrer, c'est…",
        choices: ["Vendre tout quand ça baisse", "Ramener la répartition vers la cible, par exemple en orientant les prochains achats", "Changer de cible chaque mois"],
        answer: 1,
        why: "Avec de petits montants, le plus simple est de diriger les prochains versements vers ce qui est en dessous de la cible.",
      },
    ],
    related: ["diversification", "reequilibrage", "allocation"],
  },
  {
    slug: "dividendes-rendement",
    title: "Dividendes et rendement : lire les chiffres",
    emoji: "🪙",
    minutes: 3,
    body: [
      "Le rendement du dividende = dividendes annuels ÷ prix de l'action. Une action à Rs 100 qui verse Rs 4 par an a un rendement de 4 %.",
      "Le rendement sur coût (« yield on cost ») = revenus des 12 derniers mois ÷ ce que NOUS avons payé. Il augmente avec le temps si les dividendes progressent.",
      "## Pièges",
      "- Un rendement très élevé cache souvent un problème : le cours a chuté car le marché doute que le dividende soit maintenu.",
      "- Le dividende réduit mécaniquement le cours de l'action le jour du détachement (ex-date).",
      "- Pensez au rendement NET : après retenue à la source et frais.",
    ],
    takeaway: "Un bon revenu est un revenu durable, pas le plus élevé.",
    quiz: [
      {
        q: "Une action à Rs 50 verse Rs 2 par an. Son rendement est de…",
        choices: ["2 %", "4 %", "25 %"],
        answer: 1,
        why: "2 ÷ 50 = 0,04 = 4 %.",
      },
    ],
    related: ["dividende", "rendement", "yield-on-cost", "ex-date"],
  },
  {
    slug: "interets-composes",
    title: "Les intérêts composés, notre meilleur allié",
    emoji: "❄️",
    minutes: 2,
    body: [
      "Quand les revenus sont réinvestis, ils produisent à leur tour des revenus. C'est l'effet « boule de neige » des intérêts composés.",
      "Exemple de calcul (hypothèse, pas une promesse) : Rs 2 000 par mois pendant 10 ans, sans rendement, cela fait Rs 240 000. Avec une hypothèse de 5 % par an réinvestis, le calcul donne environ Rs 310 000.",
      "Le facteur le plus puissant n'est pas le montant : c'est le temps. Commencer petit mais tôt bat souvent commencer gros mais tard.",
    ],
    takeaway: "Sou après sou… et le temps fait le reste.",
    quiz: [
      {
        q: "Qu'est-ce qui rend les intérêts composés si puissants ?",
        choices: ["Le temps", "La chance", "Le nombre de transactions"],
        answer: 0,
        why: "Plus la durée est longue, plus l'effet boule de neige est fort.",
      },
    ],
    related: ["interets-composes"],
  },
  {
    slug: "frais",
    title: "Les frais : petits chiffres, gros effets",
    emoji: "🧾",
    minutes: 3,
    body: [
      "Avec Rs 2 000 par mois, les frais comptent énormément. Un frais fixe de Rs 250 sur un achat de Rs 2 000, c'est 12,5 % qui disparaissent d'un coup.",
      "## Les différents frais",
      "- Frais de courtage (à chaque ordre), souvent avec un minimum.",
      "- Frais de virement international et marge de change.",
      "- Frais d'entrée / de sortie des fonds.",
      "- Frais de gestion annuels (prélevés en continu).",
      "## La parade : regrouper",
      "Épargner 3, 6 ou 12 mois puis investir en une fois divise le poids des frais fixes. Le calculateur de frais de S.O.U. fait le calcul pour vous et vous alerte au-dessus de votre seuil (2 % par défaut).",
    ],
    takeaway: "Au-delà de 1–2 % de frais sur un achat, mieux vaut attendre et regrouper.",
    quiz: [
      {
        q: "Un virement coûte Rs 500 fixes. Combien de frais en % pour Rs 2 000 ? Et pour Rs 24 000 ?",
        choices: ["25 % puis environ 2,1 %", "2,5 % puis 0,25 %", "5 % puis 5 %"],
        answer: 0,
        why: "500 ÷ 2 000 = 25 % ; 500 ÷ 24 000 ≈ 2,1 %.",
      },
    ],
    related: ["frais-courtage", "frais-gestion", "spread"],
  },
  {
    slug: "risque-change",
    title: "Le risque de change",
    emoji: "💱",
    minutes: 2,
    body: [
      "Quand on investit en dollars, la valeur en roupies dépend aussi du taux USD/MUR.",
      "Exemple : vous achetez un ETF pour USD 100 quand 1 USD = Rs 46 (coût Rs 4 600). Un an plus tard, l'ETF vaut toujours USD 100, mais 1 USD = Rs 44 : il vaut Rs 4 400 en roupies. Vous avez « perdu » Rs 200 uniquement à cause du change. L'inverse peut aussi arriver.",
      "S.O.U. sépare ces deux effets dans le Portefeuille : la variation due au prix et celle due au change.",
    ],
    takeaway: "En investissant à l'étranger, on prend aussi un risque (ou une chance) de change.",
    quiz: [
      {
        q: "Si la roupie se renforce face au dollar, la valeur en roupies de nos placements en dollars…",
        choices: ["Augmente", "Baisse", "Ne change pas"],
        answer: 1,
        why: "Chaque dollar vaut moins de roupies.",
      },
    ],
    related: ["risque-change", "taux-change"],
  },
  {
    slug: "psychologie",
    title: "Garder la tête froide quand le marché fait la tête",
    emoji: "🧘",
    minutes: 2,
    body: [
      "Les marchés baissent régulièrement, parfois fortement. C'est normal et inévitable.",
      "La pire décision est souvent de vendre en panique pendant une baisse : on transforme une perte temporaire en perte réelle.",
      "## Nos règles",
      "- On investit pour 5 ans et plus.",
      "- On continue nos versements, même (surtout) quand ça baisse.",
      "- On ne regarde pas le portefeuille tous les jours.",
      "- On ne change pas de stratégie sous le coup de l'émotion : on attend une semaine et on en parle à deux.",
    ],
    takeaway: "Le marché fait la tête ? On respire. On est là pour le long terme.",
    quiz: [
      {
        q: "Les marchés baissent de 15 %. Que prévoit notre plan ?",
        choices: ["Tout vendre", "Continuer nos versements réguliers", "Emprunter pour acheter plus"],
        answer: 1,
        why: "On garde le cap ; emprunter pour investir est hors de notre profil.",
      },
    ],
  },
  {
    slug: "arnaques",
    title: "Reconnaître une arnaque",
    emoji: "🚨",
    minutes: 3,
    body: [
      "Les arnaques à l'investissement sont nombreuses, y compris à Maurice. Les signaux d'alarme :",
      "- Rendement « garanti » élevé (« 2 % par mois », « double ton argent »).",
      "- Pression pour décider vite, « places limitées ».",
      "- Contact spontané (WhatsApp, Facebook, Telegram), « coach » ou « mentor ».",
      "- Il faut recruter d'autres personnes pour gagner (schéma de Ponzi / pyramide).",
      "- Paiement en crypto, ou sur le compte d'un particulier.",
      "- Plateforme non agréée, ou qui prétend faussement l'être.",
      "## Le réflexe",
      "Vérifier dans le registre de la FSC et ses alertes aux investisseurs. En cas de doute, ne rien payer et demander à la FSC (voir la page Parcours → « Vérifier un intermédiaire »).",
    ],
    takeaway: "Trop beau pour être vrai = faux.",
    quiz: [
      {
        q: "Un « conseiller » sur WhatsApp promet 10 % par mois garantis. Que faire ?",
        choices: ["Essayer avec une petite somme", "Refuser et vérifier l'entité dans le registre FSC", "En parler à des amis pour investir ensemble"],
        answer: 1,
        why: "C'est un schéma classique d'arnaque. Ne rien envoyer.",
      },
      {
        q: "Un schéma de Ponzi paie les anciens investisseurs avec…",
        choices: ["Les bénéfices d'une entreprise", "L'argent des nouveaux investisseurs", "Les intérêts de l'État"],
        answer: 1,
        why: "Il s'effondre quand les nouveaux entrants se tarissent.",
      },
    ],
    related: ["fsc", "ponzi"],
  },
  {
    slug: "impots-bases",
    title: "Impôts : les bases pour des investisseurs mauriciens",
    emoji: "🧮",
    minutes: 3,
    body: [
      "Ceci est une introduction, pas un conseil fiscal. Toutes les règles sont détaillées, sourcées et datées dans « Impôts & documents ».",
      "- Dividendes de sociétés mauriciennes : la MRA les liste comme revenus exonérés.",
      "- Revenus étrangers (dividendes d'ETF, etc.) : imposables à Maurice s'ils sont rapatriés (confirmé par la MRA), avec un crédit possible pour l'impôt étranger déjà payé (à vérifier).",
      "- Retenue à la source étrangère : le pays de l'entreprise peut prélever un impôt avant de vous verser le dividende (par exemple 30 % pour les dividendes américains en l'absence de convention, à vérifier).",
      "- Gardez tous les relevés : S.O.U. prépare un récapitulatif annuel par type et par pays.",
    ],
    takeaway: "Notez toujours le montant BRUT et l'impôt retenu. En cas de doute, conseiller fiscal.",
    quiz: [
      {
        q: "Pour un dividende étranger, que faut-il enregistrer ?",
        choices: ["Seulement le net reçu", "Le brut et l'impôt retenu", "Rien, c'est automatique"],
        answer: 1,
        why: "Le brut et la retenue servent pour la déclaration et un éventuel crédit d'impôt.",
      },
    ],
    related: ["retenue-source", "w8ben", "mra"],
  },
];

export function lessonBySlug(slug: string) {
  return LESSONS.find((l) => l.slug === slug);
}
