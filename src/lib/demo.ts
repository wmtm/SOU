/**
 * Demo data: clearly fictional instruments and prices (all marked "démo"),
 * so the household can explore every screen before entering real data.
 * Every demo row has demo=true and is wiped by "Réinitialiser la démo" / "Commencer pour de vrai".
 */
import { and, eq, inArray } from "drizzle-orm";
import { earliestAt } from "@/lib/charter";
import { monthKey, planRow, shiftMonth } from "@/lib/money/plan";
import { MONTHLY_CHECKLIST } from "@/content/monthly-checklist";
import { nanoid } from "nanoid";
import type { Tx } from "@/db";
import * as s from "@/db/schema";
import { ALL_TEMPLATES } from "@/content/parcours";

const id = () => nanoid(16);

/** YYYY-MM-DD, `monthsAgo` months before today, on `day`. */
function dateAgo(monthsAgo: number, day = 15) {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - monthsAgo);
  d.setUTCDate(Math.min(day, 28));
  return d.toISOString().slice(0, 10);
}

export async function clearDemo(tx: Tx, householdId: string) {
  const reqs = await tx.select({ id: s.request.id }).from(s.request).where(and(eq(s.request.householdId, householdId), eq(s.request.demo, true)));
  if (reqs.length) await tx.delete(s.request).where(inArray(s.request.id, reqs.map((r) => r.id)));
  await tx.delete(s.newsItem).where(and(eq(s.newsItem.householdId, householdId), eq(s.newsItem.demo, true)));
  await tx.delete(s.monthPlan).where(and(eq(s.monthPlan.householdId, householdId), eq(s.monthPlan.demo, true)));
  await tx.delete(s.monthCheck).where(and(eq(s.monthCheck.householdId, householdId), eq(s.monthCheck.demo, true)));
  await tx.delete(s.decision).where(and(eq(s.decision.householdId, householdId), eq(s.decision.demo, true)));
  await tx.delete(s.charter).where(and(eq(s.charter.householdId, householdId), eq(s.charter.demo, true)));
  await tx.delete(s.provider).where(and(eq(s.provider.householdId, householdId), eq(s.provider.demo, true)));
  await tx.delete(s.txn).where(and(eq(s.txn.householdId, householdId), eq(s.txn.demo, true)));
  await tx.delete(s.instrument).where(and(eq(s.instrument.householdId, householdId), eq(s.instrument.demo, true)));
  await tx.delete(s.investAccount).where(and(eq(s.investAccount.householdId, householdId), eq(s.investAccount.demo, true)));
  await tx.delete(s.fxRate).where(and(eq(s.fxRate.householdId, householdId), eq(s.fxRate.demo, true)));
  await tx.delete(s.milestone).where(and(eq(s.milestone.householdId, householdId), eq(s.milestone.demo, true)));
  await tx.delete(s.activityLog).where(and(eq(s.activityLog.householdId, householdId), eq(s.activityLog.demo, true)));
}

export async function seedDemo(tx: Tx, householdId: string, actor: { id: string; name: string }) {
  const demo = true;
  // Accounts
  const acc = {
    sem: id(),
    gov: id(),
    funds: id(),
    global: id(),
  };
  await tx.insert(s.investAccount).values([
    { id: acc.sem, householdId, name: "Compte courtier + CDS (démo)", route: "sem", provider: "Courtier agréé (exemple)", currency: "MUR", reference: "CDS-DEMO-0001", demo },
    { id: acc.gov, householdId, name: "Titres d'État – banque (démo)", route: "gov", provider: "Banque (exemple)", currency: "MUR", demo },
    { id: acc.funds, householdId, name: "Plan d'épargne fonds (démo)", route: "funds", provider: "Gestionnaire (exemple)", currency: "MUR", demo },
    { id: acc.global, householdId, name: "Courtier international (démo)", route: "global", provider: "Courtier international (exemple)", currency: "USD", demo },
  ]);

  // Instruments (fictional)
  const ins = {
    fund: id(),
    bond: id(),
    lagon: id(),
    sucre: id(),
    etf: id(),
  };
  await tx.insert(s.instrument).values([
    { id: ins.fund, householdId, name: "Fonds Diversifié Démo", route: "funds", kind: "fonds", currency: "MUR", riskLevel: 3, demo, notes: "Fonds fictif pour la démo." },
    { id: ins.bond, householdId, name: "Obligation d'épargne Démo 3 ans", route: "gov", kind: "obligation", currency: "MUR", riskLevel: 1, couponRate: "3.5", maturityDate: dateAgo(-26, 15), demo, notes: "Obligation fictive : taux et dates inventés pour la démo." },
    { id: ins.lagon, householdId, name: "Banque du Lagon Ltée (démo)", symbol: "LAGON", route: "sem", kind: "action", currency: "MUR", riskLevel: 4, country: "MU", demo },
    { id: ins.sucre, householdId, name: "Sucre & Soleil Ltée (démo)", symbol: "SUCRE", route: "sem", kind: "action", currency: "MUR", riskLevel: 4, country: "MU", demo },
    { id: ins.etf, householdId, name: "ETF Monde Dividendes Démo", symbol: "DEMOW", route: "global", kind: "etf", currency: "USD", riskLevel: 3, country: "IE", demo },
  ]);

  // FX (fictional demo rates)
  await tx.insert(s.fxRate).values([
    { id: id(), householdId, currency: "USD", date: dateAgo(11, 10), rateToMur: "45.60", source: "démo", demo },
    { id: id(), householdId, currency: "USD", date: dateAgo(0, 1), rateToMur: "46.20", source: "démo", demo },
    { id: id(), householdId, currency: "EUR", date: dateAgo(0, 1), rateToMur: "50.10", source: "démo", demo },
  ]);

  // Prices
  await tx.insert(s.price).values([
    { id: id(), instrumentId: ins.fund, date: dateAgo(0, 1), value: "21.40", source: "démo" },
    { id: id(), instrumentId: ins.bond, date: dateAgo(0, 1), value: "1", source: "démo" },
    { id: id(), instrumentId: ins.lagon, date: dateAgo(0, 1), value: "312", source: "démo" },
    // Deliberately stale, to show the warning:
    { id: id(), instrumentId: ins.sucre, date: dateAgo(2, 1), value: "48.50", source: "démo" },
    { id: id(), instrumentId: ins.etf, date: dateAgo(0, 1), value: "27.10", source: "démo" },
  ]);

  // Transactions
  const T: (typeof s.txn.$inferInsert)[] = [];
  const add = (o: Omit<typeof s.txn.$inferInsert, "id" | "householdId">) => T.push({ id: id(), householdId, createdBy: actor.id, demo, ...o });

  // Monthly fund plan: Rs 1,000/month for 18 months, NAV slowly rising.
  for (let m = 18; m >= 1; m--) {
    const nav = (20 + (18 - m) * 0.08).toFixed(2);
    const qty = (1000 / Number(nav)).toFixed(4);
    add({ date: dateAgo(m, 5), type: "achat", accountId: acc.funds, instrumentId: ins.fund, quantity: qty, price: nav, fees: "7.50", currency: "MUR", fxRate: "1", externalFunding: true, note: "Plan d'épargne mensuel (frais d'entrée 0,75 %)" });
  }
  add({ date: dateAgo(6, 30), type: "dividende", accountId: acc.funds, instrumentId: ins.fund, amount: "180", currency: "MUR", fxRate: "1", externalFunding: true, country: "MU", note: "Distribution semestrielle (démo)" });

  // Savings bond
  add({ date: dateAgo(10, 12), type: "achat", accountId: acc.gov, instrumentId: ins.bond, quantity: "25000", price: "1", fees: "100", currency: "MUR", fxRate: "1", externalFunding: true, note: "Souscription obligation d'épargne (démo)" });
  add({ date: dateAgo(4, 12), type: "interet", accountId: acc.gov, instrumentId: ins.bond, amount: "437.50", currency: "MUR", fxRate: "1", externalFunding: true, country: "MU", note: "Coupon semestriel 3,5 %/an" });

  // Local shares
  add({ date: dateAgo(9, 3), type: "depot", accountId: acc.sem, amount: "8000", currency: "MUR", fxRate: "1" });
  add({ date: dateAgo(9, 8), type: "achat", accountId: acc.sem, instrumentId: ins.lagon, quantity: "15", price: "290", fees: "95", currency: "MUR", fxRate: "1" });
  add({ date: dateAgo(9, 8), type: "achat", accountId: acc.sem, instrumentId: ins.sucre, quantity: "60", price: "52", fees: "60", currency: "MUR", fxRate: "1" });
  add({ date: dateAgo(3, 20), type: "dividende", accountId: acc.sem, instrumentId: ins.lagon, amount: "165", currency: "MUR", fxRate: "1", country: "MU", note: "Dividende final (démo)" });

  // Global: one grouped transfer, conversion, ETF purchase, dividends with 30 % withholding
  add({ date: dateAgo(8, 2), type: "depot", accountId: acc.global, amount: "18000", fees: "0", currency: "MUR", fxRate: "1", note: "Virement groupé (6 mois d'épargne)" });
  add({ date: dateAgo(8, 2), type: "frais", accountId: acc.global, amount: "706", currency: "MUR", fxRate: "1", externalFunding: true, note: "Frais de virement SWIFT + commission (démo)" });
  add({ date: dateAgo(8, 6), type: "change", accountId: acc.global, amount: "18000", currency: "MUR", fxRate: "1", counterAmount: "393.70", counterCurrency: "USD", note: "Conversion MUR → USD (taux obtenu 45,72)" });
  add({ date: dateAgo(8, 7), type: "achat", accountId: acc.global, instrumentId: ins.etf, quantity: "15", price: "25.90", fees: "1", currency: "USD", fxRate: "45.72" });
  add({ date: dateAgo(5, 25), type: "dividende", accountId: acc.global, instrumentId: ins.etf, amount: "2.40", tax: "0.72", currency: "USD", fxRate: "45.90", country: "US", note: "Dividende trimestriel, retenue 30 % (démo)" });
  add({ date: dateAgo(2, 25), type: "dividende", accountId: acc.global, instrumentId: ins.etf, amount: "2.55", tax: "0.77", currency: "USD", fxRate: "46.10", country: "US", note: "Dividende trimestriel, retenue 30 % (démo)" });

  await tx.insert(s.txn).values(T);

  // Requests from templates
  const tplById = Object.fromEntries(ALL_TEMPLATES.map((t) => [t.id, t]));
  const mkReq = async (tplId: string, status: string, doneSteps: number, extra: Partial<typeof s.request.$inferInsert> = {}) => {
    const tpl = tplById[tplId];
    const rid = id();
    await tx.insert(s.request).values({ id: rid, householdId, title: tpl.title, route: tpl.route, templateId: tpl.id, status, createdBy: actor.id, demo, ...extra });
    await tx.insert(s.requestStep).values(
      tpl.steps.map((st, i) => ({
        id: id(),
        requestId: rid,
        position: i,
        title: st.title,
        detail: st.detail,
        doneAt: i < doneSteps ? new Date(Date.now() - (doneSteps - i) * 86400000 * 3) : null,
        doneBy: i < doneSteps ? actor.id : null,
      })),
    );
    return rid;
  };
  const r1 = await mkReq("emergency-fund", "termine", 5);
  const r2 = await mkReq("sem-cds", "termine", 8, { references: [{ label: "N° compte CDS", value: "CDS-DEMO-0001" }] });
  const r3 = await mkReq("global-open", "attente_reponse", 5, {
    followUpDate: dateAgo(0, new Date().getUTCDate() + 2),
    references: [{ label: "N° de demande", value: "DEMO-APP-42" }],
  });
  const r4 = await mkReq("gov-subscribe", "en_cours", 2, { dueDate: dateAgo(-1, 20) });
  await tx.insert(s.contact).values([
    { id: id(), requestId: r2, name: "Service clients (exemple)", organisation: "Courtier agréé (démo)", role: "Ouverture de comptes", phone: "+230 000 0000", email: "exemple@example.com" },
    { id: id(), requestId: r3, name: "Support en ligne", organisation: "Courtier international (démo)", role: "Validation KYC" },
  ]);
  await tx.insert(s.requestNote).values([
    { id: id(), requestId: r3, body: "Ils demandent un justificatif de domicile de moins de 3 mois : facture CEB envoyée.", authorId: actor.id },
    { id: id(), requestId: r1, body: "Objectif atteint : 4 mois de dépenses sur le compte épargne. On continue à l'alimenter un peu.", authorId: actor.id },
  ]);

  // Intermediaries directory (fictional names, example.com addresses)
  const prov = { broker: id(), bank: id(), manager: id(), intl: id() };
  await tx.insert(s.provider).values([
    { id: prov.broker, householdId, name: "Courtier Corail Ltée (démo)", kind: "courtier", routes: ["sem"], licenceRef: "DEMO-INV-001", licenceCheckedOn: dateAgo(2, 3), generalEmail: "contact@courtier-demo.example.com", phone: "+230 000 0001", clientRef: "CLI-DEMO-42", notes: "Fictif. Ouverture CDS faite en agence.", demo },
    { id: prov.bank, householdId, name: "Banque du Lagon – Agence Port-Louis (démo)", kind: "banque", routes: ["gov", "global"], licenceRef: null, licenceCheckedOn: null, generalEmail: "service@banque-demo.example.com", phone: "+230 000 0002", notes: "Fictif. Virements SWIFT et titres d'État.", demo },
    { id: prov.manager, householdId, name: "Gestion Filao (démo)", kind: "gestionnaire", routes: ["funds"], licenceRef: "DEMO-CIS-007", licenceCheckedOn: dateAgo(5, 10), website: "https://example.com", generalEmail: "fonds@gestion-demo.example.com", clientRef: "PLAN-DEMO-2000", demo },
    { id: prov.intl, householdId, name: "Courtier International Démo", kind: "courtier_international", routes: ["global"], licenceRef: null, licenceCheckedOn: null, website: "https://example.com", notes: "Fictif. Agrément à vérifier dans son pays d'origine.", demo },
  ]);
  await tx.insert(s.providerContact).values([
    { id: id(), providerId: prov.broker, name: "Priya Ramdin", role: "Chargée de clientèle", email: "priya.ramdin@courtier-demo.example.com", phone: "+230 000 0011", isPrimary: true, notes: "Personne fictive." },
    { id: id(), providerId: prov.broker, name: "Back-office titres", role: "Règlements & CDS", email: "backoffice@courtier-demo.example.com", isPrimary: false },
    { id: id(), providerId: prov.bank, name: "Jean-Marc Lebon", role: "Conseiller clientèle", email: "jm.lebon@banque-demo.example.com", phone: "+230 000 0022", isPrimary: true, notes: "Personne fictive." },
    { id: id(), providerId: prov.manager, name: "Service souscriptions", role: "Plans d'épargne", email: "souscriptions@gestion-demo.example.com", isPrimary: true },
    { id: id(), providerId: prov.intl, name: "Support clients", role: "Assistance (anglais)", email: "support@intl-demo.example.com", isPrimary: true },
  ]);
  await tx.update(s.investAccount).set({ providerId: prov.broker }).where(eq(s.investAccount.id, acc.sem));
  await tx.update(s.investAccount).set({ providerId: prov.bank }).where(eq(s.investAccount.id, acc.gov));
  await tx.update(s.investAccount).set({ providerId: prov.manager }).where(eq(s.investAccount.id, acc.funds));
  await tx.update(s.investAccount).set({ providerId: prov.intl }).where(eq(s.investAccount.id, acc.global));

  // Saved news (fictional, for the demo only)
  await tx.insert(s.newsItem).values([
    { id: id(), householdId, instrumentId: ins.lagon, title: "Banque du Lagon (démo) annonce un dividende final", source: "Communiqué officiel (fictif)", publishedOn: dateAgo(1, 28), category: "dividende", summary: "Fait : dividende annoncé, date de paiement dans un mois. Rien à faire de notre côté : il sera versé sur le compte.", pinned: true, createdBy: actor.id, demo },
    { id: id(), householdId, instrumentId: ins.sucre, title: "Sucre & Soleil (démo) : résultats semestriels en baisse, plan de diversification présenté", source: "Rapport semestriel (fictif)", publishedOn: dateAgo(1, 5), category: "perspectives", summary: "Faits : bénéfice en baisse (mauvaise récolte). Prévisions : la direction mise sur l'énergie solaire. C'est une prévision, pas un résultat : on relira le rapport annuel avant d'en conclure quoi que ce soit.", pinned: true, createdBy: actor.id, demo },
    { id: id(), householdId, instrumentId: ins.etf, title: "ETF Monde Dividendes Démo : rapport annuel et composition publiés", source: "Émetteur de l'ETF (fictif)", publishedOn: dateAgo(2, 12), category: "resultats", summary: "Frais courants inchangés. Environ 1 500 sociétés : aucune ne pèse plus de quelques pour cent.", createdBy: actor.id, demo },
    { id: id(), householdId, instrumentId: null, title: "Banque de Maurice : décision sur le taux directeur (exemple)", source: "Communiqué (fictif)", publishedOn: dateAgo(1, 25), category: "marche", summary: "Les taux influencent le rendement des futurs titres d'État et le prix des obligations existantes.", createdBy: actor.id, demo },
  ]);

  // Household charter (signed by the current user only) and one pending decision written "on impulse".
  const [existing] = await tx.select({ id: s.charter.id }).from(s.charter).where(eq(s.charter.householdId, householdId)).limit(1);
  if (!existing) {
    const cid = id();
    await tx.insert(s.charter).values({
      id: cid, householdId, version: 1,
      why: "Nous construire, sou après sou, un petit revenu régulier pour dans 15 ans, sans jamais toucher à notre épargne de sécurité. (Exemple de démo : écrivez la vôtre.)",
      horizonYears: 15, maxDropPct: 25,
      emergencyRule: "On puise d'abord dans le fonds d'urgence (3 mois de dépenses), jamais dans le portefeuille.",
      rules: ["Pas plus de 20 % du portefeuille sur une seule entreprise.", "On ne vend pas dans la semaine qui suit une mauvaise nouvelle."],
      needsBoth: ["vente", "retrait", "repartition"], coolingHours: 24,
      createdBy: actor.id, createdByName: actor.name, demo,
    });
    await tx.insert(s.charterSignature).values({ charterId: cid, userId: actor.id, userName: actor.name });
    const asked = new Date(Date.now() - 3 * 3600_000);
    await tx.insert(s.decision).values({
      id: id(), householdId, kind: "vente", summary: "vendre tout de Sucre & Soleil Ltée (démo)",
      reason: "Les résultats sont en baisse et l'action a perdu 7 %. J'ai peur que ça continue, je préfère tout vendre avant que ce soit pire. (Exemple de démo.)",
      payload: { instrumentId: ins.sucre, instrumentName: "Sucre & Soleil Ltée (démo)", share: "tout", quantity: null },
      charterVersion: 1, requestedBy: actor.id, requestedByName: actor.name, requestedAt: asked, earliestAt: earliestAt(asked, 24), demo,
    });
  }

  // Last month's plan, validated, and its checklist done; this month just started.
  const last = shiftMonth(monthKey(), -1);
  const [hasPlan] = await tx.select({ id: s.monthPlan.id }).from(s.monthPlan).where(and(eq(s.monthPlan.householdId, householdId), eq(s.monthPlan.month, last)));
  if (!hasPlan) {
    const lines = [planRow("gov", 600, 3000, 5000), planRow("funds", 800, 0, 1), planRow("local", 300, 2400, 2500), planRow("global", 300, 3600, 38800)].map((r) => ({
      key: r.key,
      share: r.share.toFixed(0),
      potBefore: r.potBefore.toFixed(0),
      minimum: r.minimum?.toFixed(0) ?? null,
      action: r.action,
      amount: r.amount.toFixed(0),
    }));
    await tx.insert(s.monthPlan).values({ id: id(), householdId, month: last, amount: "2000", lines, note: "Exemple de démo", validatedBy: actor.id, validatedByName: actor.name, demo });
    await tx.insert(s.monthCheck).values(MONTHLY_CHECKLIST.map((it) => ({ id: id(), householdId, month: last, item: it.key, doneBy: actor.id, doneByName: actor.name, demo })));
    await tx.insert(s.monthCheck).values({ id: id(), householdId, month: monthKey(), item: "virement", doneBy: actor.id, doneByName: actor.name, demo }).onConflictDoNothing();
  }

  await tx.insert(s.milestone).values([
    { id: id(), householdId, key: "premier_pas", demo },
    { id: id(), householdId, key: "tout_petit_peu", demo },
    { id: id(), householdId, key: "un_peu", demo },
    { id: id(), householdId, key: "sou_10000", demo },
    { id: id(), householdId, key: "diversifies", demo },
  ]);

  await tx.insert(s.activityLog).values([
    { householdId, actorId: actor.id, actorName: actor.name, type: "demo", summary: "Données de démonstration chargées", demo },
    { householdId, actorId: actor.id, actorName: actor.name, type: "demarche_statut", entity: "request", entityId: r3, summary: "« Ouvrir un compte chez un courtier international » : Soumis → En attente de réponse", before: { status: "soumis" }, after: { status: "attente_reponse" }, demo },
    { householdId, actorId: actor.id, actorName: actor.name, type: "demarche", entity: "request", entityId: r4, summary: "Démarche créée : « Souscrire à un titre d'État »", demo },
  ]);
}
