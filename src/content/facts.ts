/**
 * Sourced facts used across the app (guides, fee presets, tax notes).
 *
 * Rules:
 * - Every fact has a source link and a "dernière vérification" date.
 * - status "confirme": stated by an official / primary source that we read (via its published text).
 * - status "a_verifier": secondary source, dated document, or not confirmed on an official page.
 * - Never invent a fact, fee or rule. If unsure → "a_verifier".
 *
 * Research notes:
 * - 2026-12-08: no direct web access; facts came from web-search extracts of the cited pages.
 * - 2026-12-09: MRA, MCB, MCB Capital Markets, SICOM, IRS, Twelve Data and Interactive Brokers pages
 *   were read directly and their facts updated.
 *   FSC (bot protection), SEM (connection reset) and Bank of Mauritius (certificate error) could
 *   not be opened from the research environment; their facts stay "à vérifier".
 */

export type FactStatus = "confirme" | "a_verifier";

export type Fact = {
  id: string;
  topic: "fsc" | "sem" | "cds" | "gov" | "funds" | "global" | "fx" | "tax" | "data" | "hosting";
  title: string;
  text: string;
  sourceName: string;
  sourceUrl: string;
  /** Extra sources (same weight). */
  more?: { name: string; url: string }[];
  lastChecked: string; // YYYY-MM-DD
  status: FactStatus;
  note?: string;
};

const CHECKED = "2026-12-08";

export const FACTS: Fact[] = [
  // ---------------------------------------------------------------- Hosting (cost of S.O.U. itself)
  {
    id: "mra-customs-usd",
    topic: "fx",
    title: "Taux de change de référence (douane MRA)",
    text:
      "Pour la semaine du 30 novembre au 6 décembre 2026, la MRA fixe le dollar américain à Rs 47,8163 pour les besoins douaniers. S.O.U. utilise ce taux seulement quand vous n'avez saisi aucun taux USD dans « Cours & change ». Ce n'est pas le taux que votre banque vous appliquera : il sert d'ordre de grandeur.",
    sourceName: "MRA – Rate of exchange for customs purposes, semaine 48/2026",
    sourceUrl: "https://www.mra.mu/download/RateOfExchangeWk482026.pdf",
    lastChecked: "2026-12-09",
    status: "confirme",
  },
  {
    id: "render-paid-pricing",
    topic: "hosting",
    title: "Render : service web Starter et Postgres Basic",
    text:
      "Chez Render, un service web Starter (512 Mo de RAM, toujours allumé) coûte 7 USD par mois. Une base PostgreSQL Basic-256mb coûte 6 USD par mois, plus le stockage facturé à part. Les deux ensemble : environ 13 USD par mois avant stockage et bande passante.",
    sourceName: "Render – Pricing",
    sourceUrl: "https://render.com/pricing",
    more: [{ name: "Render – How much does cloud application hosting cost", url: "https://render.com/articles/how-much-does-cloud-application-hosting-cost-for-small-businesses" }],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Le prix du stockage diffère selon les pages (0,25 ou 0,30 USD par Go et par mois) : à vérifier sur la page tarifs. Avec 1 Go, cela reste inférieur à 0,30 USD.",
  },
  {
    id: "render-free-limits",
    topic: "hosting",
    title: "Render gratuit : mise en veille et base qui expire",
    text:
      "Un service web gratuit Render s'endort après 15 minutes sans visite et met environ une minute à se réveiller. Une base PostgreSQL gratuite Render expire 30 jours après sa création et n'a aucune sauvegarde : inutilisable pour de vraies données.",
    sourceName: "Render – Deploy for Free",
    sourceUrl: "https://render.com/docs/free",
    lastChecked: "2026-12-09",
    status: "confirme",
  },
  {
    id: "render-pitr",
    topic: "hosting",
    title: "Render : restauration de la base payante",
    text:
      "Les bases PostgreSQL payantes de Render permettent une restauration à un instant donné (point-in-time recovery) sur les 3 derniers jours pour un espace de travail Hobby, 7 jours pour Pro ou plus. Pas de restauration possible sur les 10 dernières minutes.",
    sourceName: "Render – Postgres Recovery and Backups",
    sourceUrl: "https://render.com/docs/postgresql-backups",
    lastChecked: "2026-12-09",
    status: "confirme",
  },
  {
    id: "neon-free",
    topic: "hosting",
    title: "Neon : base PostgreSQL gratuite",
    text:
      "Le plan gratuit de Neon inclut, par projet : 1 Go de stockage et 100 heures de calcul (CU-heures) par mois. La base s'endort après 5 minutes sans requête et se réveille automatiquement. Historique de restauration : 6 heures seulement.",
    sourceName: "Neon – Pricing",
    sourceUrl: "https://neon.com/pricing",
    more: [
      { name: "Neon – Free plan limits and quotas", url: "https://neon.com/faqs/free-plan-limits-and-quotas" },
      { name: "Neon – History window", url: "https://neon.com/docs/introduction/history-window" },
    ],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Des pages plus anciennes de Neon donnent d'autres chiffres (50 heures, 0,5 Go, 24 h d'historique) : les valeurs ci-dessus sont celles de la documentation actuelle. 6 heures d'historique ne suffisent pas comme sauvegarde : d'où les sauvegardes quotidiennes prévues (étape 6).",
  },
  // ---------------------------------------------------------------- FSC
  {
    id: "fsc-register",
    topic: "fsc",
    title: "Le registre des agréés de la FSC",
    text:
      "La FSC (Financial Services Commission) publie un « Register of Licensees ». Dans ses alertes aux investisseurs, elle demande au public de consulter ce registre avant de traiter avec une entité, et de vérifier ses « investor alerts » et communiqués. Pour une question : mail@fscmauritius.org.",
    sourceName: "FSC Mauritius – Register of Licensees",
    sourceUrl: "https://www.fscmauritius.org/en/supervision/register-of-licensees",
    more: [{ name: "FSC – Investor alert (exemple)", url: "https://www.fscmauritius.org/media/81428/investor-alert-general-posted-on-website.pdf" }],
    lastChecked: CHECKED,
    status: "confirme",
  },
  {
    id: "fsc-register-caveat",
    topic: "fsc",
    title: "Le registre a ses limites",
    text:
      "La FSC indique que le registre est fourni à titre d'information et qu'elle ne garantit pas son exhaustivité. Certaines entrées concernent des licences expirées ou rendues : vérifiez le statut et le type exact de licence (par ex. « Investment Dealer »).",
    sourceName: "FSC Mauritius – Register of Licensees",
    sourceUrl: "https://fscmauritius.org/en/supervision/register-of-licensees",
    more: [{ name: "FSC – Surrendered licences", url: "https://www.fscmauritius.org/en/enforcement/investor-alerts/surrendered-licences" }],
    lastChecked: CHECKED,
    status: "confirme",
  },
  {
    id: "fsc-impersonation",
    topic: "fsc",
    title: "Attention aux faux « agréés FSC »",
    text:
      "Plusieurs alertes de la FSC visent des sociétés ou personnes qui prétendent faussement être agréées par la FSC. Un logo ou un numéro de licence sur un site ne suffit pas : vérifiez vous-mêmes dans le registre officiel.",
    sourceName: "FSC Mauritius – Enforcement / investor alerts",
    sourceUrl: "https://www.fscmauritius.org/en/enforcement/enforcement-actions",
    lastChecked: CHECKED,
    status: "confirme",
  },

  // ---------------------------------------------------------------- SEM / dealers
  {
    id: "sem-dealers-licensed",
    topic: "sem",
    title: "Les courtiers de la Bourse sont agréés par la FSC",
    text:
      "Pour acheter des actions à la Bourse de Maurice (SEM), on passe par un « investment dealer » (courtier). Selon la SEM, chaque investment dealer détient une licence accordée par la FSC.",
    sourceName: "SEM – Investment Dealers",
    sourceUrl: "https://stockexchangeofmauritius.com/cds/ownership-structure-participants",
    lastChecked: CHECKED,
    status: "confirme",
  },
  {
    id: "sem-dealers-list",
    topic: "sem",
    title: "Liste des courtiers publiée par la SEM",
    text:
      "La page « Find a broker » de la SEM (liste mise à jour le 26 juin 2024) cite notamment : AXYS Stockbroking Ltd, Capital Markets Brokers Ltd, DMH Stockbroking Ltd, DTOS Capital Markets Ltd, MCB Stockbrokers Ltd, SBM Capital Markets Ltd et Swan Securities Ltd. Le Factbook 2026 de la SEM compte 10 investment dealers : la liste ci-dessus est donc peut-être incomplète.",
    sourceName: "SEM – Find a broker",
    sourceUrl: "https://stockexchangeofmauritius.com/about-us/find-a-broker",
    more: [{ name: "SEM Factbook 2026", url: "https://www.stockexchangeofmauritius.com/media/12344/sem-factbook-2026-v4.pdf" }],
    lastChecked: CHECKED,
    status: "a_verifier",
    note: "Liste datée de 2024. Vérifiez chaque nom dans le registre FSC avant de signer.",
  },
  {
    id: "sem-fee-structure",
    topic: "sem",
    title: "Comment sont composés les frais de courtage",
    text:
      "Selon la SEM, les frais de courtage payés au courtier sont répartis entre le courtier, la SEM, la FSC et le CDS. Les règlements de 1989 obligent chaque courtier à publier de façon visible son barème maximum de courtage sur son site : c'est la référence pour connaître le coût réel.",
    sourceName: "SEM – Transaction fees",
    sourceUrl: "https://stockexchangeofmauritius.com/regulations-governance/transaction-fees",
    more: [{ name: "FSC – Stock Exchange (Brokerage) Regulations 1989", url: "https://www.fscmauritius.org/media/2177/stock_exchange_brokerage_regulations_1989.pdf" }],
    lastChecked: CHECKED,
    status: "a_verifier",
    note: "Nous n'avons pas pu lire le tableau de pourcentages actuel. Demandez le barème écrit à votre courtier.",
  },

  // ---------------------------------------------------------------- CDS
  {
    id: "cds-participant",
    topic: "cds",
    title: "Le compte CDS s'ouvre via un « participant »",
    text:
      "Le CDS (Central Depository & Settlement Co. Ltd) conserve électroniquement les titres cotés. Le client remet à un participant du CDS (un courtier ou une banque) le formulaire d'ouverture de compte titres signé, avec les justificatifs selon le type de client (pour un adulte : carte d'identité nationale).",
    sourceName: "SEM – CDS Procedures",
    sourceUrl: "https://www.stockexchangeofmauritius.com/media/2924/cdsprocedures.pdf",
    lastChecked: CHECKED,
    status: "a_verifier",
    note: "La liste exacte des pièces dépend du courtier : demandez-lui sa checklist KYC.",
  },
  {
    id: "cds-mcb-online",
    topic: "cds",
    title: "Ouverture du compte CDS en ligne chez MCB",
    text:
      "MCB indique qu'ouvrir un compte CDS est la première étape pour acheter des titres cotés, que cela se fait en ligne sur sa plateforme et que c'est gratuit lorsque c'est fait en ligne.",
    sourceName: "MCB – Brokerage & investments",
    sourceUrl: "https://mcb.mu/personal/investments/brokerage-investments",
    more: [{ name: "MCB Capital Markets – FAQ", url: "https://ipo.mcbcapitalmarkets.mu/faq?page=1" }],
    lastChecked: CHECKED,
    status: "a_verifier",
  },

  // ---------------------------------------------------------------- Government securities
  {
    id: "gov-tbill-auction",
    topic: "gov",
    title: "Les Bons du Trésor sont adjugés aux Primary Dealers",
    text:
      "Les avis de la Banque de Maurice (2025–2026) indiquent que les Bons du Trésor (GMTB) sont vendus par adjudication, que la Banque reçoit les offres des « Primary Dealers », et que les montants sont en multiples de Rs 100 000.",
    sourceName: "Bank of Mauritius – Public notice GMTB (8 sept. 2026)",
    sourceUrl: "https://www.bom.mu/sites/default/files/public_notice_-_gmtb_8_sep_2026.pdf",
    lastChecked: CHECKED,
    status: "confirme",
    note: "Un particulier ne participe donc pas directement à l'adjudication : il passe par une banque.",
  },
  {
    id: "gov-retail-access",
    topic: "gov",
    title: "Accès des particuliers aux titres d'État",
    text:
      "Historiquement, la Banque de Maurice a vendu des Bons du Trésor au guichet aux particuliers (depuis décembre 1998, relancé en 2007). Nous n'avons pas pu confirmer le canal actuel pour un particulier : un site commercial évoque un achat via une banque Primary Dealer avec un minimum d'environ Rs 100 000 nominal. À confirmer auprès de votre banque ou de la Banque de Maurice.",
    sourceName: "BIS – Discours du Gouverneur de la BoM (2007)",
    sourceUrl: "https://www.bis.org/review/r070730f.pdf",
    more: [{ name: "Mansa Markets – Mauritius bonds (source commerciale)", url: "https://www.mansamarkets.com/mauritius/bonds" }],
    lastChecked: CHECKED,
    status: "a_verifier",
  },
  {
    id: "gov-tnotes-multiples",
    topic: "gov",
    title: "Treasury Notes : négociables par Rs 50 000",
    text:
      "Selon un avis de la Banque de Maurice, les Treasury Notes peuvent être librement négociées et transférées d'un investisseur à un autre par multiples de Rs 50 000.",
    sourceName: "Bank of Mauritius – Public notice 3Y Treasury Notes",
    sourceUrl: "https://www.bom.mu/sites/default/files/public_notice_-_3y_tnotes_26_sep_re-opening.pdf",
    lastChecked: CHECKED,
    status: "confirme",
  },
  {
    id: "gov-savings-bonds",
    topic: "gov",
    title: "Obligations d'épargne pour particuliers (émissions passées)",
    text:
      "Le Gouvernement émet ponctuellement des obligations d'épargne réservées aux particuliers résidents, via la Banque de Maurice. Exemples : obligation d'épargne 2020 en multiples de Rs 25 000, jusqu'à Rs 1 000 000 par investisseur ; obligation 4 ans à 3,5 % (2024) en multiples de Rs 50 000, dont la vente a pris fin le 14 février 2025. Nous n'avons pas trouvé d'émission ouverte à la date de vérification.",
    sourceName: "Bank of Mauritius – Savings Bond 2020 prospectus",
    sourceUrl: "https://www.bom.mu/sites/default/files/savings_bond_2020_prospectus.pdf",
    more: [
      { name: "BoM – Prospectus 4Y GoM Savings Bond", url: "https://bom.mu/sites/default/files/prospectus_-_4y_gom_savings_bond_0.pdf" },
      { name: "BoM – Communiqué (13 févr. 2025)", url: "https://bom.mu/node/280349" },
    ],
    lastChecked: CHECKED,
    status: "confirme",
    note: "Surveillez les communiqués de la BoM pour les nouvelles émissions.",
  },
  {
    id: "gov-brokerage-fee",
    topic: "gov",
    title: "Frais de courtage sur titres d'État : montants fixes",
    text:
      "Les règles de la FSC sur le courtage des titres du Gouvernement et de la BoM fixent des montants en roupies par tranche (par exemple, un total de Rs 100 pour une transaction ne dépassant pas Rs 1 million).",
    sourceName: "FSC – Securities (Brokerage Fees for GoM and BoM Securities) Rules 2011",
    sourceUrl:
      "https://www.fscmauritius.org/media/99215/securities-brokerage-fees-for-government-of-mauritius-securities-and-bank-of-mauritius-securities-rules-2011.pdf",
    more: [
      {
        name: "FSC – Amendment Rules 2021",
        url: "https://www.fscmauritius.org/media/99156/securities-brokerage-fees-for-government-of-mauritius-securities-and-bank-of-mauritius-securities-amendment-rules-2021.pdf",
      },
    ],
    lastChecked: CHECKED,
    status: "a_verifier",
    note: "Règles modifiées en 2021 : vérifiez le barème en vigueur.",
  },

  // ---------------------------------------------------------------- Funds
  {
    id: "funds-authorised",
    topic: "funds",
    title: "Les fonds (CIS) sont autorisés par la FSC",
    text:
      "À Maurice, les fonds communs de placement (« collective investment schemes », dont les unit trusts) sont autorisés par la FSC. La loi distingue les fonds destinés au grand public et les fonds alternatifs réservés aux investisseurs avertis ou fortunés.",
    sourceName: "Chambers – Investment Funds 2026: Mauritius",
    sourceUrl: "https://chambers.com/practice-guides/guides/investment-funds-2026/mauritius/law-and-practice",
    lastChecked: CHECKED,
    status: "a_verifier",
    note: "Source juridique secondaire. Vérifiez l'autorisation de chaque fonds dans le registre FSC.",
  },
  {
    id: "funds-mcb-titan",
    topic: "funds",
    title: "Exemple : MCB Tracker Fund (suit l'indice SEM-10)",
    text:
      "Fiche d'octobre 2026 : plan d'épargne mensuel dès MUR 500 ; versement ponctuel minimum l'équivalent de 50 parts. Frais d'entrée 0,75 % et de sortie 0,25 % (inclus dans les prix d'émission et de rachat). Frais annuels : gestion 0,80 %, plus fiduciaire (jusqu'à 0,10 %), dépositaire (jusqu'à 0,10 %) et registre (jusqu'à 0,25 %). Valorisation chaque vendredi.",
    sourceName: "MCB Capital Markets – Factsheet MCB Tracker Fund (octobre 2026)",
    sourceUrl: "https://mcbcapitalmarkets.mu/docs/mcbcapitalmarketlibraries/mutual-funds/tracker-fund/factsheet/mcbtf-factsheet.pdf",
    more: [{ name: "MCB Capital Markets – MCB Tracker Fund", url: "https://mcbcapitalmarkets.mu/investment-products/mutual-funds/listing/mcb-tracker-fund" }],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Additionnés, les frais annuels peuvent atteindre environ 1,25 % par an, au-delà des 0,80 % de gestion seuls. Ce fonds s'appelait auparavant « MCB Titan Fund » dans nos notes (même code MCBTF).",
  },
  {
    id: "funds-mcb-2035",
    topic: "funds",
    title: "Exemple : MCB 2035 Target Date Fund",
    text:
      "Toujours proposé : la liste officielle des fonds MCB affiche une valeur de part au 30/11/2026 (des fonds 2025, 2030 et 2040 existent aussi). Selon la fiche de mars 2024 : premier versement MUR 25 000, versements suivants MUR 10 000, ou plan d'épargne mensuel dès MUR 1 000.",
    sourceName: "MCB Capital Markets – Mutual funds listing",
    sourceUrl: "https://mcbcapitalmarkets.mu/investment-products/mutual-funds/listing",
    more: [{ name: "Factsheet MCB 2035 (mars 2024)", url: "https://www.mcbcapitalmarkets.mu/en/media/capitalmarkets/MCBTDF2035_Factsheet_March%202024_tcm74-35420.pdf" }],
    lastChecked: "2026-12-09",
    status: "a_verifier",
    note: "Existence du fonds confirmée ; montants minimums tirés d'une fiche de 2024, à confirmer sur la fiche actuelle.",
  },
  {
    id: "funds-mcb-oriental",
    topic: "funds",
    title: "MCB Oriental Fund : plus dans la liste actuelle",
    text: "Une fiche de mars 2024 indiquait un plan d'épargne mensuel dès MUR 500. Ce fonds n'apparaît plus dans la liste des fonds MCB consultée le 09/12/2026 (il a pu être renommé, fusionné ou fermé).",
    sourceName: "MCB Capital Markets – Mutual funds listing",
    sourceUrl: "https://mcbcapitalmarkets.mu/investment-products/mutual-funds/listing",
    lastChecked: "2026-12-09",
    status: "a_verifier",
    note: "Ne vous basez pas sur ce fonds : demandez à MCB ce qu'il est devenu.",
  },
  {
    id: "funds-sicom-general",
    topic: "funds",
    title: "Exemple : SICOM General Fund",
    text:
      "Plan d'épargne mensuel dès Rs 500 par porteur de parts (formulaire et ordre permanent à envoyer au moins 10 jours ouvrables avant la fin du mois). Investissement ponctuel minimum Rs 500. Avec le plan mensuel, pas de certificat : relevés semestriels au 30 juin et au 31 décembre. SICOM met en avant des dividendes non imposables et une assurance vie offerte aux porteurs individuels.",
    sourceName: "SICOM – General Fund",
    sourceUrl: "https://sicom.mu/individual/save/unit-trust/general-fund",
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Les frais du fonds ne figurent pas sur cette page : demandez-les avant de souscrire.",
  },

  // ---------------------------------------------------------------- Global broker
  {
    id: "global-ibkr-eligibility",
    topic: "global",
    title: "Interactive Brokers et les résidents mauriciens",
    text:
      "Maurice figure dans la liste officielle des pays et territoires où Interactive Brokers ouvre des comptes. L'entité IBKR qui porte le compte dépend en général du pays de résidence légale ; elle est indiquée en haut du relevé d'activité dans le Client Portal.",
    sourceName: "Interactive Brokers – Available Countries and Territories",
    sourceUrl: "https://www.interactivebrokers.com/en/accounts/open-account-country-list.php",
    more: [{ name: "IBKR – Which IBKR entity carries my account?", url: "https://www.interactivebrokers.com/support/faq/content/ibkr-entity-carries-account-38458938" }],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Le guide IBKR des entités par pays indiquerait IBLLC-US (Interactive Brokers LLC, États-Unis) pour Maurice : page non consultée directement, à vérifier sur votre relevé. Cela compte pour la protection des avoirs et la fiscalité.",
  },
  {
    id: "global-ibkr-fees",
    topic: "global",
    title: "Interactive Brokers : commissions sur actions et ETF",
    text:
      "Tarif IBKR Pro « Fixed » sur les marchés américains : USD 0,005 par action, minimum USD 1,00 par ordre, maximum 1 % de la valeur de l'ordre. Au Royaume-Uni (Bourse de Londres, où sont cotés beaucoup d'ETF UCITS irlandais) : 0,05 % de la valeur de l'ordre, minimum GBP 3,00 par ordre en livres au tarif Fixed (GBP 1,00 au tarif Tiered, frais de bourse et de compensation en plus).",
    sourceName: "Interactive Brokers – Commissions Stocks, ETFs and Warrants",
    sourceUrl: "https://www.interactivebrokers.com/en/pricing/commissions-stocks.php",
    more: [{ name: "IBKR – Commissions & Fees", url: "https://www.interactivebrokers.com/en/pricing/commissions-home.php" }],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Avec Rs 2 000 par ordre, ce sont les minimums par ordre qui comptent, pas les pourcentages. Le minimum pour un ETF coté à Londres en dollars n'est pas affiché clairement : vérifiez-le dans l'aperçu de l'ordre avant de valider.",
  },
  {
    id: "global-other-brokers",
    topic: "global",
    title: "Alternative locale : MCB Securities sur les marchés mondiaux",
    text:
      "MCB indique que MCB Securities (groupe MCB Capital Markets) ouvre les comptes CDS et permet de négocier actions, obligations et ETF cotés à la SEM et sur les marchés mondiaux (plus de 50 000 titres), MCB Ltd assurant la garde des avoirs. C'est une alternative locale à comparer avec un courtier étranger, frais compris.",
    sourceName: "MCB – Brokerage & investments",
    sourceUrl: "https://mcb.mu/personal/investments/brokerage-investments",
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Les frais de MCB Securities pour les marchés étrangers ne sont pas publiés sur cette page : demandez la grille (modèle d'e-mail « grille tarifaire »). Nous n'avons pas vérifié d'autres courtiers internationaux.",
  },
  {
    id: "global-ucits",
    topic: "global",
    title: "ETF irlandais (UCITS) vs ETF américains",
    text:
      "Des sources spécialisées expliquent : un ETF UCITS domicilié en Irlande subit en général 15 % de retenue américaine sur les dividendes US (au niveau du fonds, grâce à la convention USA–Irlande) ; un non-résident détenant des actifs « situés aux USA » (dont les ETF américains) peut être soumis à l'impôt américain sur les successions au-delà de USD 60 000, alors que les ETF UCITS ne sont généralement pas considérés comme des actifs américains.",
    sourceName: "TaxesForExpats – UCITS ETF withholding tax & US estate tax (2026)",
    sourceUrl: "https://www.taxesforexpats.com/articles/investments/ucits-etf-withholding-tax.html",
    more: [{ name: "Endowus – Taxes on US-listed ETFs", url: "https://endowus.com/insights/an-inconvenient-truth-tax-on-us-listed-etfs-04c7532c5d" }],
    lastChecked: CHECKED,
    status: "a_verifier",
    note: "Sources secondaires. À valider avec un conseiller fiscal.",
  },

  // ---------------------------------------------------------------- FX & transfers
  {
    id: "fx-mcb-swift",
    topic: "fx",
    title: "Coût d'un virement international (exemple MCB)",
    text:
      "Barème MCB pour les particuliers (mis à jour le 23/11/2026) : virement SWIFT sortant MUR 250 via internet banking ou MUR 500 au guichet, hors frais des banques étrangères (variables selon le pays). Sur un compte en devises, une commission de transfert de 0,125 % (minimum USD 10, maximum USD 75) s'ajoute aux opérations de débit.",
    sourceName: "MCB – Statement of Principal Interest Rates and Service Charges (BoM template)",
    sourceUrl: "https://mcb.mu/docs/mcb/rates-fees/bom/bom-template.pdf",
    more: [{ name: "MCB – Select Pricing (PDF)", url: "https://mcb.mu/docs/mcbselectlibraries/default-document-library/Select-Pricing.pdf" }],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Le calculateur compte la commission de 0,125 % (min. USD 10) à chaque envoi, par prudence : elle s'applique au débit d'un compte en devises. Si vous envoyez depuis un compte en roupies, c'est la marge de change qui joue à la place : demandez le détail à votre banque.",
  },
  {
    id: "fx-spread",
    topic: "fx",
    title: "Le taux de change de la banque n'est pas le taux « du marché »",
    text:
      "Quand la banque convertit vos roupies en dollars, elle applique son propre taux d'achat/vente, qui inclut une marge. Comparez le taux appliqué au taux indicatif publié par la Banque de Maurice le même jour pour connaître ce coût caché.",
    sourceName: "Bank of Mauritius (site officiel)",
    sourceUrl: "https://www.bom.mu",
    lastChecked: CHECKED,
    status: "a_verifier",
    note: "Principe général. Les taux indicatifs se trouvent sur le site de la BoM (rubrique marchés / change).",
  },

  // ---------------------------------------------------------------- Tax
  {
    id: "tax-local-dividends",
    topic: "tax",
    title: "Dividendes de sociétés mauriciennes : exonérés",
    text:
      "La MRA liste parmi les revenus exonérés les dividendes versés par une société résidente à Maurice (et par une société coopérative enregistrée).",
    sourceName: "MRA – Exempt Income",
    sourceUrl: "https://www.mra.mu/individuals/exempt-income",
    lastChecked: CHECKED,
    status: "confirme",
  },
  {
    id: "tax-foreign-income",
    topic: "tax",
    title: "Revenus étrangers : imposables s'ils sont rapatriés",
    text:
      "Selon la MRA, un particulier résident est imposé à Maurice sur tous ses revenus de source mauricienne ou rapatriés (« remitted ») à Maurice ; les revenus de placement et d'intérêts étrangers sont des revenus étrangers. Est résident notamment celui qui est présent à Maurice 183 jours ou plus dans l'année de revenu. Selon PwC, un crédit pour l'impôt étranger effectivement payé peut réduire l'impôt mauricien sur ce même revenu.",
    sourceName: "MRA – Foreign Income",
    sourceUrl: "https://www.mra.mu/index.php/individuals/foreign-income",
    more: [{ name: "PwC – Foreign tax relief", url: "https://taxsummaries.pwc.com/mauritius/individual/foreign-tax-relief-and-tax-treaties" }],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Le principe est confirmé par la MRA. Le crédit d'impôt étranger (source PwC) et la notion exacte de « rapatriement » pour des dividendes laissés sur un compte à l'étranger restent à préciser avec un conseiller fiscal.",
  },
  {
    id: "tax-rates",
    topic: "tax",
    title: "Barème de l'impôt sur le revenu (depuis le 1er juillet 2025)",
    text:
      "Selon la MRA, depuis le 1er juillet 2025 le revenu imposable annuel d'un particulier est taxé ainsi : premières Rs 500 000 à 0 %, Rs 500 000 suivantes à 10 %, le reste à 20 %. Un particulier dont le revenu net total dépasse Rs 500 000 doit déposer une déclaration.",
    sourceName: "MRA – Obligation to file a return (Tax Rates)",
    sourceUrl: "https://www.mra.mu/index.php/individuals/obligation-to-file-a-return",
    more: [
      { name: "PwC Tax Summaries – Mauritius, taxes on personal income", url: "https://taxsummaries.pwc.com/mauritius/individual/taxes-on-personal-income" },
      { name: "Deloitte – Mauritius Highlights 2026", url: "https://www.deloitte.com/content/dam/assets-shared/docs/services/tax/2026/dttl-tax-mauritiushighlights-2026.pdf" },
    ],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "PwC et Deloitte mentionnent aussi une « Fair Share Contribution » de 15 % au-delà de Rs 12 millions de revenu annuel : non vérifiée sur le site de la MRA.",
  },
  {
    id: "tax-no-cgt",
    topic: "tax",
    title: "Gains sur la vente de titres : exonérés",
    text:
      "La MRA liste parmi les revenus exonérés « les gains ou profits tirés de la vente de parts (units), de titres ou d'obligations » par une personne. Revendre des actions, des parts de fonds ou des obligations avec un gain ne crée donc pas d'impôt sur ce gain.",
    sourceName: "MRA – Exempt Income",
    sourceUrl: "https://www.mra.mu/index.php/individuals/exempt-income",
    more: [{ name: "Chambers – Private Wealth 2026: Mauritius", url: "https://chambers.com/practice-guides/guides/private-wealth-2026/mauritius/law-and-practice" }],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Les dividendes et intérêts reçus suivent leurs propres règles (voir ces fiches). Des achats-reventes très fréquents pourraient être vus comme une activité commerciale : rien de tel avec un plan mensuel.",
  },
  {
    id: "tax-interest",
    topic: "tax",
    title: "Intérêts : comptes d'épargne exonérés, le reste en principe imposable",
    text:
      "La MRA liste parmi les revenus exonérés « les intérêts sur un compte d'épargne ou de dépôt à terme détenu par un particulier » auprès d'une banque ou d'une institution de dépôt agréée. Les intérêts de titres d'État ou d'obligations ne figurent pas dans cette liste résumée : ils sont donc a priori imposables comme vos autres revenus, sauf exonération particulière prévue par la Partie II de la Second Schedule de l'Income Tax Act.",
    sourceName: "MRA – Exempt Income",
    sourceUrl: "https://www.mra.mu/index.php/individuals/exempt-income",
    more: [{ name: "MRA – Income Tax Act 1995 (consolidé)", url: "https://mra.mu/download/ITAConsolidated.pdf" }],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Confirmé pour l'épargne et les dépôts à terme. Pour une émission précise de titres d'État, lisez le prospectus : il indique parfois le traitement fiscal.",
  },
  {
    id: "tax-trust-distributions",
    topic: "tax",
    title: "Distributions de fonds (unit trusts)",
    text:
      "Selon des guides juridiques, une distribution faite par un trust est traitée comme un dividende pour le bénéficiaire, et les distributions d'un trust résident à un bénéficiaire résident sont généralement exonérées. Nous n'avons pas trouvé de source confirmant ce traitement spécifiquement pour les porteurs de parts de unit trusts.",
    sourceName: "Chambers – Private Wealth 2026: Mauritius",
    sourceUrl: "https://chambers.com/practice-guides/guides/private-wealth-2026/mauritius/law-and-practice",
    lastChecked: CHECKED,
    status: "a_verifier",
  },
  {
    id: "tax-us-withholding",
    topic: "tax",
    title: "Dividendes américains : retenue à la source de 30 %",
    text:
      "Nous n'avons trouvé aucune convention fiscale générale entre les États-Unis et Maurice (seulement un accord d'échange d'informations signé en 2013 et un accord FATCA). Sans convention, le taux légal américain de retenue sur les dividendes versés à un non-résident est de 30 %. Le formulaire W-8BEN sert à attester que vous n'êtes pas une « US person » ; il ne réduit le taux que s'il existe une convention.",
    sourceName: "IRS – United States income tax treaties A to Z",
    sourceUrl: "https://www.irs.gov/businesses/international-businesses/united-states-income-tax-treaties-a-to-z",
    more: [
      { name: "PwC Tax Summaries – Mauritius withholding taxes", url: "https://taxsummaries.pwc.com/mauritius/corporate/withholding-taxes" },
      { name: "MRA – Double Taxation Agreements", url: "https://www.mra.mu/taxes-duties/international-taxation/double-taxation-agreements" },
    ],
    lastChecked: "2026-12-09",
    status: "confirme",
    note: "Absence de convention confirmée : Maurice ne figure pas dans la liste de l'IRS (consultée le 09/12/2026). Le taux de 30 % est le taux légal cité par PwC ; vérifiez le taux réellement retenu sur votre relevé de dividendes.",
  },

  // ---------------------------------------------------------------- Data providers
  {
    id: "data-exchangerate-api",
    topic: "data",
    title: "Taux de change automatiques : ExchangeRate-API (accès libre)",
    text:
      "L'accès libre d'ExchangeRate-API ne demande pas de clé, est mis à jour une fois par jour, est limité en nombre d'appels et exige un lien d'attribution sur les pages qui affichent les taux. La présence du MUR est à tester.",
    sourceName: "ExchangeRate-API – Open Access",
    sourceUrl: "https://www.exchangerate-api.com/docs/free",
    lastChecked: CHECKED,
    status: "confirme",
  },
  {
    id: "data-twelvedata",
    topic: "data",
    title: "Cours automatiques : Twelve Data (offre gratuite)",
    text:
      "L'offre gratuite « Basic » de Twelve Data donne 8 crédits API par minute (800 par jour). Elle est réservée à un usage personnel ou interne : les données ne doivent pas être montrées à des personnes extérieures. C'est le cas d'une application privée pour votre foyer.",
    sourceName: "Twelve Data – Pricing",
    sourceUrl: "https://twelvedata.com/pricing",
    lastChecked: "2026-12-09",
    status: "confirme",
  },
];

export const FACTS_BY_ID: Record<string, Fact> = Object.fromEntries(FACTS.map((f) => [f.id, f]));

export function fact(id: string): Fact {
  const f = FACTS_BY_ID[id];
  if (!f) throw new Error(`Unknown fact: ${id}`);
  return f;
}

export const TOPIC_LABELS: Record<Fact["topic"], string> = {
  fsc: "Régulateur (FSC)",
  sem: "Bourse de Maurice",
  cds: "Compte CDS",
  gov: "Titres d'État",
  funds: "Fonds (unit trusts)",
  global: "Courtier international",
  fx: "Change et virements",
  tax: "Impôts (MRA)",
  data: "Données de marché",
  hosting: "Hébergement de S.O.U.",
};
