/**
 * Pre-written emails to intermediaries. Pure data + pure functions, so the
 * composer (client component) can import this module directly.
 *
 * S.O.U. never sends anything: the composer opens the draft in the user's own
 * mail app (mailto:) or copies it. No password, PIN or SMS code ever belongs in
 * an email: the composer warns about it and the templates never ask for one.
 */

export type DraftVars = {
  /** "Madame Dupont" / "Monsieur Ah-Kee" / "" */
  salutationName: string;
  /** "Aisha et Ravi Doe" */
  senders: string;
  providerName: string;
  clientRef: string;
  accountRef: string;
  fields: Record<string, string>;
};

export type TemplateField = { key: string; label: string; placeholder?: string; long?: boolean; required?: boolean };

export type EmailTemplate = {
  id: string;
  title: string;
  /** when to use it, one line */
  when: string;
  /** provider kinds it is most relevant for ("*" = all) */
  kinds: string[];
  fields: TemplateField[];
  /** shown above the composer */
  warning?: string;
  build: (v: DraftVars) => { subject: string; body: string };
};

const hello = (v: DraftVars) => (v.salutationName ? `Bonjour ${v.salutationName},` : "Madame, Monsieur,");
const sign = (v: DraftVars) => `Avec nos remerciements,\n\n${v.senders || "[Vos noms]"}`;
const ref = (v: DraftVars) => {
  const parts = [v.clientRef && `Référence client : ${v.clientRef}`, v.accountRef && `Compte : ${v.accountRef}`].filter(Boolean);
  return parts.length ? `\n${parts.join("\n")}\n` : "";
};
const f = (v: DraftVars, k: string, fallback: string) => (v.fields[k]?.trim() ? v.fields[k].trim() : fallback);

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "ouverture-compte",
    title: "Demander comment ouvrir un compte",
    when: "Premier contact : documents, délais, frais d'ouverture.",
    kinds: ["courtier", "banque", "gestionnaire", "courtier_international"],
    fields: [{ key: "produit", label: "Type de compte visé", placeholder: "compte titres + compte CDS, plan d'épargne mensuel…" }],
    build: (v) => ({
      subject: `Ouverture d'un ${f(v, "produit", "compte")} – demande d'informations`,
      body: `${hello(v)}

Nous sommes un couple résidant à Maurice et souhaitons ouvrir un ${f(v, "produit", "compte")} auprès de ${v.providerName}, en compte joint si possible.

Pourriez-vous nous indiquer :
- la liste des documents à fournir (pièces d'identité, justificatif de domicile, autres) ;
- les formulaires à remplir et s'ils peuvent être envoyés par e-mail ou doivent être déposés en agence ;
- les frais d'ouverture et de tenue de compte, s'il y en a ;
- le délai habituel d'ouverture ;
- le montant minimum pour commencer.

Pourriez-vous également nous confirmer votre numéro de licence auprès de la FSC (ou de la Banque de Maurice), afin que nous puissions le vérifier sur le registre officiel ?

${sign(v)}`,
    }),
  },
  {
    id: "grille-tarifaire",
    title: "Demander la grille tarifaire complète",
    when: "Avant de choisir, ou quand un frais vous surprend.",
    kinds: ["*"],
    fields: [{ key: "montant", label: "Montant typique par opération", placeholder: "Rs 2 000 par mois" }],
    build: (v) => ({
      subject: "Demande de grille tarifaire",
      body: `${hello(v)}
${ref(v)}
Afin de bien comprendre le coût total de nos placements, pourriez-vous nous transmettre votre grille tarifaire complète, en particulier :
- les frais de courtage ou d'entrée (pourcentage, minimum par ordre) ;
- les frais de garde ou de tenue de compte ;
- les frais de sortie ou de rachat ;
- les frais de change et de virement international, le cas échéant ;
- toute autre commission ou taxe prélevée.

Nos opérations seraient d'environ ${f(v, "montant", "[montant]")}. Un exemple chiffré pour ce montant nous aiderait beaucoup.

${sign(v)}`,
    }),
  },
  {
    id: "verifier-licence",
    title: "Demander le numéro de licence FSC",
    when: "Avant tout versement : pour vérifier l'agrément sur le registre FSC.",
    kinds: ["*"],
    fields: [],
    build: (v) => ({
      subject: "Numéro de licence – vérification",
      body: `${hello(v)}

Avant d'aller plus loin, nous vérifions systématiquement l'agrément de nos intermédiaires.

Pourriez-vous nous communiquer le numéro et la catégorie de la licence de ${v.providerName} délivrée par la Financial Services Commission (ou par la Banque de Maurice), ainsi que le nom exact de l'entité agréée ?

Nous le vérifierons nous-mêmes sur le registre public de la FSC.

${sign(v)}`,
    }),
  },
  {
    id: "suivi-dossier",
    title: "Relancer un dossier en cours",
    when: "Pas de nouvelles après une demande ou un dépôt de documents.",
    kinds: ["*"],
    fields: [
      { key: "objet", label: "Objet du dossier", placeholder: "ouverture de compte CDS", required: true },
      { key: "date", label: "Date de la demande", placeholder: "le 2 décembre" },
      { key: "reference", label: "Référence du dossier", placeholder: "REF-12345" },
    ],
    build: (v) => ({
      subject: `Suivi : ${f(v, "objet", "notre demande")}${v.fields.reference ? ` (réf. ${v.fields.reference})` : ""}`,
      body: `${hello(v)}
${ref(v)}
Nous revenons vers vous au sujet de notre demande concernant : ${f(v, "objet", "[objet]")}, envoyée ${f(v, "date", "[date]")}${v.fields.reference ? ` (référence ${v.fields.reference})` : ""}.

Pourriez-vous nous indiquer où en est le dossier, et s'il manque un document de notre part ?

${sign(v)}`,
    }),
  },
  {
    id: "releve-annuel",
    title: "Demander un relevé de portefeuille",
    when: "Fin d'année fiscale (30 juin), déclaration d'impôts, vérification.",
    kinds: ["*"],
    fields: [{ key: "periode", label: "Période", placeholder: "du 1er juillet 2025 au 30 juin 2026" }],
    build: (v) => ({
      subject: "Demande de relevé de portefeuille",
      body: `${hello(v)}
${ref(v)}
Pourriez-vous nous transmettre un relevé de notre portefeuille pour la période ${f(v, "periode", "[période]")}, indiquant :
- les positions détenues en fin de période ;
- les opérations effectuées (achats, ventes, souscriptions, rachats) ;
- les revenus perçus (dividendes, intérêts, distributions) et les éventuelles retenues à la source ;
- les frais prélevés.

Un format PDF par e-mail nous convient parfaitement.

${sign(v)}`,
    }),
  },
  {
    id: "attestation-revenus",
    title: "Demander une attestation de dividendes / intérêts",
    when: "Pour la déclaration de revenus ou une retenue à la source étrangère.",
    kinds: ["*"],
    fields: [
      { key: "periode", label: "Période", placeholder: "année fiscale 2025-2026" },
      { key: "placement", label: "Placement concerné (facultatif)", placeholder: "" },
    ],
    build: (v) => ({
      subject: "Attestation de revenus perçus",
      body: `${hello(v)}
${ref(v)}
Pour notre déclaration de revenus, pourriez-vous nous fournir une attestation des dividendes, intérêts ou distributions versés sur ${f(v, "periode", "[période]")}${v.fields.placement ? ` pour ${v.fields.placement}` : ""}, en précisant les montants bruts, les éventuelles retenues à la source et les montants nets ?

${sign(v)}`,
    }),
  },
  {
    id: "plan-mensuel",
    title: "Mettre en place / modifier un versement mensuel",
    when: "Plan d'épargne en fonds : démarrer, changer le montant, suspendre.",
    kinds: ["gestionnaire", "banque"],
    fields: [
      { key: "fonds", label: "Fonds", placeholder: "nom exact du fonds", required: true },
      { key: "montant", label: "Montant mensuel", placeholder: "Rs 2 000", required: true },
      { key: "action", label: "Demande", placeholder: "démarrer / modifier / suspendre" },
    ],
    warning: "Le changement sera fait via un formulaire signé dans la plupart des cas : cet e-mail sert à demander la marche à suivre, pas à donner un ordre.",
    build: (v) => ({
      subject: `Versement mensuel – ${f(v, "fonds", "[fonds]")}`,
      body: `${hello(v)}
${ref(v)}
Nous souhaitons ${f(v, "action", "mettre en place")} un versement mensuel de ${f(v, "montant", "[montant]")} sur le fonds ${f(v, "fonds", "[fonds]")}.

Pourriez-vous nous indiquer la marche à suivre (formulaire, mandat de prélèvement, date de prélèvement), ainsi que les frais d'entrée applicables à ce montant ?

${sign(v)}`,
    }),
  },
  {
    id: "ordre-achat",
    title: "Demander comment passer un ordre",
    when: "Avant un premier achat : canaux acceptés, confirmation, délais.",
    kinds: ["courtier", "courtier_international", "banque"],
    fields: [
      { key: "titre", label: "Titre envisagé (facultatif)", placeholder: "" },
      { key: "montant", label: "Montant envisagé", placeholder: "Rs 10 000" },
    ],
    warning:
      "Beaucoup d'intermédiaires n'acceptent pas les ordres par simple e-mail. Ce modèle demande la procédure : ne considérez jamais un ordre comme passé sans confirmation écrite de leur part.",
    build: (v) => ({
      subject: "Passage d'ordre – procédure",
      body: `${hello(v)}
${ref(v)}
Nous envisageons un achat d'environ ${f(v, "montant", "[montant]")}${v.fields.titre ? ` (${v.fields.titre})` : ""}.

Pourriez-vous nous préciser :
- les canaux acceptés pour transmettre un ordre (formulaire signé, e-mail, téléphone, plateforme) ;
- si un compte joint exige la signature des deux titulaires ;
- comment et quand nous recevons la confirmation d'exécution (avis d'opéré) ;
- les frais totaux pour ce montant ;
- le délai de règlement et l'enregistrement au CDS, le cas échéant.

Nous ne transmettrons aucun ordre avant votre réponse.

${sign(v)}`,
    }),
  },
  {
    id: "question-frais",
    title: "Demander l'explication d'un frais",
    when: "Une ligne de frais sur un relevé que vous ne comprenez pas.",
    kinds: ["*"],
    fields: [
      { key: "date", label: "Date de l'opération", placeholder: "15/11/2026", required: true },
      { key: "montant", label: "Montant du frais", placeholder: "Rs 250", required: true },
      { key: "libelle", label: "Libellé sur le relevé", placeholder: "" },
    ],
    build: (v) => ({
      subject: `Question sur un frais du ${f(v, "date", "[date]")}`,
      body: `${hello(v)}
${ref(v)}
Sur notre relevé, nous voyons un frais de ${f(v, "montant", "[montant]")} en date du ${f(v, "date", "[date]")}${v.fields.libelle ? ` (libellé : « ${v.fields.libelle} »)` : ""}.

Pourriez-vous nous expliquer à quoi il correspond et comment il est calculé ? S'il dépend du montant ou de la fréquence de nos opérations, nous aimerions le savoir pour mieux organiser nos versements.

${sign(v)}`,
    }),
  },
  {
    id: "changement-coordonnees",
    title: "Mettre à jour nos coordonnées",
    when: "Déménagement, nouveau numéro, nouvelle adresse e-mail.",
    kinds: ["*"],
    fields: [{ key: "changement", label: "Ce qui change", placeholder: "nouvelle adresse : …", long: true, required: true }],
    warning: "N'envoyez pas de copie de pièce d'identité par e-mail sans l'avoir demandé à l'intermédiaire : demandez d'abord le canal sécurisé prévu.",
    build: (v) => ({
      subject: "Mise à jour de nos coordonnées",
      body: `${hello(v)}
${ref(v)}
Nous vous informons du changement suivant :
${f(v, "changement", "[changement]")}

Pourriez-vous nous indiquer si un formulaire ou un justificatif est nécessaire, et par quel canal sécurisé vous le transmettre ?

${sign(v)}`,
    }),
  },
  {
    id: "libre",
    title: "Message libre",
    when: "Votre propre texte, avec les références déjà remplies.",
    kinds: ["*"],
    fields: [
      { key: "objet", label: "Objet", required: true },
      { key: "message", label: "Message", long: true, required: true },
    ],
    build: (v) => ({
      subject: f(v, "objet", ""),
      body: `${hello(v)}
${ref(v)}
${f(v, "message", "")}

${sign(v)}`,
    }),
  },
];

export const TEMPLATE_BY_ID = Object.fromEntries(EMAIL_TEMPLATES.map((t) => [t.id, t]));

export const PROVIDER_KINDS = [
  { value: "courtier", label: "Courtier agréé (SEM)" },
  { value: "banque", label: "Banque" },
  { value: "gestionnaire", label: "Gestionnaire de fonds" },
  { value: "courtier_international", label: "Courtier international" },
  { value: "autre", label: "Autre" },
] as const;
export const PROVIDER_KIND_LABEL: Record<string, string> = Object.fromEntries(PROVIDER_KINDS.map((k) => [k.value, k.label]));

/** Matches what a password / PIN / OTP disclosure might look like in a draft. */
export function looksLikeSecret(text: string): boolean {
  return /(mot de passe|password|\bmdp\b|code pin|\bpin\b|code sms|code otp|\botp\b|\bcvv\b)\s*[:=]/i.test(text);
}

/** Build a mailto: URL. Spaces must be %20 (not +) for mail clients. */
export function mailtoUrl(to: string[], subject: string, body: string, cc: string[] = []): string {
  const params = [`subject=${encodeURIComponent(subject)}`, `body=${encodeURIComponent(body.replace(/\r?\n/g, "\r\n"))}`];
  const clean = (list: string[]) => list.map((e) => e.trim()).filter((e) => EMAIL_RE.test(e));
  if (cc.length) params.unshift(`cc=${clean(cc).join(",")}`);
  return `mailto:${clean(to).join(",")}?${params.join("&")}`;
}

export const EMAIL_RE = /^[^\s@,;?&]+@[^\s@,;?&]+\.[^\s@,;?&]+$/;
