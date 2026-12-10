import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { loadPortfolio } from "@/lib/data";
import { grossTradeValue } from "@/lib/money/portfolio";
import { TXN_LABEL, STATUS_LABEL, KIND_LABEL } from "@/content/labels";

export type Sheet = { name: string; columns: string[]; rows: (string | number | null)[][] };

/** Builds every dataset of the household as plain tables (used for CSV and Excel export). */
export async function buildSheets(householdId: string, filter?: { journal?: Record<string, string | undefined> }): Promise<Sheet[]> {
  const p = await loadPortfolio(householdId);
  const users = await db.select({ id: schema.user.id, name: schema.user.name }).from(schema.user).where(eq(schema.user.householdId, householdId));
  const who = (id: string | null) => users.find((u) => u.id === id)?.name ?? "";
  const inst = (id: string | null) => (id ? p.instMap[id]?.name ?? "" : "");
  const acc = (id: string | null) => p.accounts.find((a) => a.id === id)?.name ?? "";

  const txns: Sheet = {
    name: "Transactions",
    columns: ["Date", "Type", "Compte", "Placement", "Quantité", "Prix", "Montant brut", "Frais", "Impôt retenu", "Devise", "Taux (Rs pour 1)", "Montant brut (Rs)", "Montant obtenu", "Devise obtenue", "Payé/versé hors portefeuille", "Pays", "Note", "Saisi par", "Saisi le"],
    rows: [...p.txns].reverse().map((t) => {
      const gross = grossTradeValue(t);
      return [t.date, TXN_LABEL[t.type], acc(t.accountId), inst(t.instrumentId), t.quantity, t.price, gross.toString(), t.fees, t.tax, t.currency, t.fxRate, gross.mul(t.fxRate).toFixed(2), t.counterAmount, t.counterCurrency, t.externalFunding ? "oui" : "non", t.country, t.note, who(t.createdBy), t.createdAt.toISOString()];
    }),
  };
  const holdings: Sheet = {
    name: "Positions",
    columns: ["Placement", "Type", "Parcours", "Devise", "Quantité", "Prix de revient moyen", "Coût (Rs)", "Cours", "Date du cours", "Valeur", "Valeur (Rs)", "Latent (Rs)", "dont change (Rs)", "Réalisé (Rs)", "Revenus nets (Rs)", "Frais (Rs)", "Rendement total (Rs)"],
    rows: (p.result?.holdings ?? []).map((h) => {
      const i = p.instMap[h.instrumentId];
      return [i?.name ?? "", KIND_LABEL[i?.kind ?? ""] ?? "", i?.route ?? "", i?.currency ?? "", h.quantity.toString(), h.avgCost.toFixed(4), h.costBasisMur.toFixed(2), h.price?.toString() ?? null, h.priceDate, h.marketValue?.toFixed(2) ?? null, h.marketValueMur?.toFixed(2) ?? null, h.unrealizedMur?.toFixed(2) ?? null, h.fxEffectMur?.toFixed(2) ?? null, h.realizedMur.toFixed(2), h.incomeMur.toFixed(2), h.feesMur.toFixed(2), h.totalReturnMur?.toFixed(2) ?? null];
    }),
  };
  const income: Sheet = {
    name: "Revenus",
    columns: ["Date", "Type", "Placement", "Pays", "Devise", "Brut (Rs)", "Impôt retenu (Rs)", "Net (Rs)"],
    rows: (p.result?.income ?? []).map((e) => [e.date, e.type === "dividende" ? "Dividende" : "Intérêt", inst(e.instrumentId), e.country, e.currency, e.grossMur.toFixed(2), e.taxMur.toFixed(2), e.netMur.toFixed(2)]),
  };
  const instruments: Sheet = {
    name: "Placements",
    columns: ["Nom", "Symbole", "Parcours", "Type", "Devise", "Risque", "Pays", "Échéance", "Coupon %", "Dernier cours", "Date du cours", "Source"],
    rows: p.instruments.map((i) => [i.name, i.symbol, i.route, KIND_LABEL[i.kind], i.currency, i.riskLevel, i.country, i.maturityDate, i.couponRate, p.prices[i.id]?.value ?? null, p.prices[i.id]?.date ?? null, p.prices[i.id]?.source ?? null]),
  };
  const accounts: Sheet = {
    name: "Comptes",
    columns: ["Nom", "Parcours", "Établissement", "Devise", "Référence"],
    rows: p.accounts.map((a) => [a.name, a.route, a.provider, a.currency, a.reference]),
  };
  const fx: Sheet = {
    name: "Taux de change",
    columns: ["Date", "Devise", "Rs pour 1", "Source"],
    rows: (await db.select().from(schema.fxRate).where(eq(schema.fxRate.householdId, householdId)).orderBy(asc(schema.fxRate.date))).map((r) => [r.date, r.currency, r.rateToMur, r.source]),
  };
  const reqs = await db.select().from(schema.request).where(eq(schema.request.householdId, householdId)).orderBy(asc(schema.request.createdAt));
  const steps = reqs.length ? await db.select().from(schema.requestStep).where(inArray(schema.requestStep.requestId, reqs.map((r) => r.id))).orderBy(asc(schema.requestStep.position)) : [];
  const requests: Sheet = {
    name: "Démarches",
    columns: ["Démarche", "Statut", "Parcours", "Échéance", "Relance", "Références", "Étapes faites", "Étapes totales", "Créée le", "Par"],
    rows: reqs.map((r) => {
      const s = steps.filter((x) => x.requestId === r.id);
      return [r.title, STATUS_LABEL[r.status], r.route, r.dueDate, r.followUpDate, (r.references ?? []).map((x) => `${x.label}: ${x.value}`).join(" | "), s.filter((x) => x.doneAt).length, s.length, r.createdAt.toISOString(), who(r.createdBy)];
    }),
  };
  const requestSteps: Sheet = {
    name: "Étapes",
    columns: ["Démarche", "N°", "Étape", "Faite le", "Par"],
    rows: steps.map((s) => [reqs.find((r) => r.id === s.requestId)?.title ?? "", s.position + 1, s.title, s.doneAt?.toISOString() ?? null, who(s.doneBy)]),
  };
  const logWhere = [eq(schema.activityLog.householdId, householdId)];
  const jf = filter?.journal;
  if (jf?.qui) logWhere.push(eq(schema.activityLog.actorId, jf.qui));
  if (jf?.type) logWhere.push(eq(schema.activityLog.type, jf.type));
  const logRows = await db.select().from(schema.activityLog).where(and(...logWhere)).orderBy(asc(schema.activityLog.at));
  const journal: Sheet = {
    name: "Journal",
    columns: ["Date", "Qui", "Type", "Résumé", "Avant", "Après", "Démo"],
    rows: logRows
      .filter((l) => (!jf?.du || l.at >= new Date(jf.du)) && (!jf?.au || l.at <= new Date(jf.au + "T23:59:59")) && (!jf?.q || `${l.summary} ${l.actorName}`.toLowerCase().includes(jf.q.toLowerCase())))
      .map((l) => [l.at.toISOString(), l.actorName, l.type, l.summary, l.before ? JSON.stringify(l.before) : null, l.after ? JSON.stringify(l.after) : null, l.demo ? "oui" : "non"]),
  };
  const provs = await db.select().from(schema.provider).where(eq(schema.provider.householdId, householdId)).orderBy(asc(schema.provider.name));
  const pcs = provs.length ? await db.select().from(schema.providerContact).where(inArray(schema.providerContact.providerId, provs.map((x) => x.id))) : [];
  const contacts: Sheet = {
    name: "Intermédiaires",
    columns: ["Intermédiaire", "Type", "Parcours", "N° licence", "Licence vérifiée le", "Site web", "E-mail général", "Téléphone", "Réf. client", "Contact", "Rôle", "E-mail", "Téléphone contact", "Principal"],
    rows: provs.flatMap((pv) => {
      const base = [pv.name, pv.kind, pv.routes.join(", "), pv.licenceRef, pv.licenceCheckedOn, pv.website, pv.generalEmail, pv.phone, pv.clientRef];
      const cs = pcs.filter((c) => c.providerId === pv.id);
      return cs.length ? cs.map((c) => [...base, c.name, c.role, c.email, c.phone, c.isPrimary ? "oui" : "non"]) : [[...base, null, null, null, null, null]];
    }),
  };
  const newsRows = await db.select().from(schema.newsItem).where(eq(schema.newsItem.householdId, householdId)).orderBy(asc(schema.newsItem.publishedOn));
  const news: Sheet = {
    name: "Actualités",
    columns: ["Date", "Placement", "Catégorie", "Titre", "Source", "Lien", "Ce qu'on en retient", "À la une", "Ajouté par"],
    rows: newsRows.map((n) => [n.publishedOn, inst(n.instrumentId), n.category, n.title, n.source, n.url, n.summary, n.pinned ? "oui" : "non", who(n.createdBy)]),
  };
  const charters = await db.select().from(schema.charter).where(eq(schema.charter.householdId, householdId)).orderBy(asc(schema.charter.version));
  const sigs = charters.length ? await db.select().from(schema.charterSignature).where(inArray(schema.charterSignature.charterId, charters.map((c) => c.id))) : [];
  const charterSheet: Sheet = {
    name: "Charte",
    columns: ["Version", "Écrite le", "Par", "Pourquoi", "Horizon (ans)", "Baisse acceptée (%)", "Urgence", "Règles", "Accord des deux pour", "Pause (h)", "Signatures"],
    rows: charters.map((c) => [
      c.version, c.createdAt.toISOString().slice(0, 10), c.createdByName, c.why, c.horizonYears, c.maxDropPct, c.emergencyRule, (c.rules ?? []).join(" | "), (c.needsBoth ?? []).join(", "), c.coolingHours,
      sigs.filter((x) => x.charterId === c.id).map((x) => `${x.userName} ${x.signedAt.toISOString().slice(0, 10)}`).join(", "),
    ]),
  };
  const decs = await db.select().from(schema.decision).where(eq(schema.decision.householdId, householdId)).orderBy(asc(schema.decision.requestedAt));
  const decisions: Sheet = {
    name: "Décisions",
    columns: ["Proposée le", "Par", "Type", "Résumé", "Raison", "Statut", "Réponse de", "Le", "Note", "Pause jusqu'au", "Version de la charte"],
    rows: decs.map((d) => [
      d.requestedAt.toISOString().slice(0, 16).replace("T", " "), d.requestedByName, d.kind, d.summary, d.reason, d.status, d.decidedByName,
      d.decidedAt ? d.decidedAt.toISOString().slice(0, 16).replace("T", " ") : null, d.decisionNote, d.earliestAt.toISOString().slice(0, 16).replace("T", " "), d.charterVersion,
    ]),
  };
  const plans = await db.select().from(schema.monthPlan).where(eq(schema.monthPlan.householdId, householdId)).orderBy(asc(schema.monthPlan.month));
  const planSheet: Sheet = {
    name: "Plans du mois",
    columns: ["Mois", "Versement", "Route", "Part du mois", "Déjà de côté", "Minimum", "Action", "Montant", "Validé par", "Le", "Note"],
    rows: plans.flatMap((pl) =>
      pl.lines.map((l) => [pl.month, pl.amount, l.key, l.share, l.potBefore, l.minimum, l.action, l.amount, pl.validatedByName, pl.validatedAt.toISOString().slice(0, 10), pl.note]),
    ),
  };
  const checks = await db.select().from(schema.monthCheck).where(eq(schema.monthCheck.householdId, householdId)).orderBy(asc(schema.monthCheck.month), asc(schema.monthCheck.doneAt));
  const checkSheet: Sheet = {
    name: "Check-lists",
    columns: ["Mois", "Tâche", "Cochée par", "Le"],
    rows: checks.map((c) => [c.month, c.item, c.doneByName, c.doneAt.toISOString().slice(0, 10)]),
  };
  return [txns, holdings, income, instruments, accounts, fx, requests, requestSteps, contacts, news, charterSheet, decisions, planSheet, checkSheet, journal];
}

export function toCsv(sheet: Sheet): string {
  const esc = (v: string | number | null) => {
    if (v == null) return "";
    const s = String(v);
    // Neutralise spreadsheet formula injection.
    const safe = /^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? "'" + s : s;
    return /[";\n\r,]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  // Semicolon separator + BOM: opens correctly in French-locale Excel.
  return "﻿" + [sheet.columns, ...sheet.rows].map((r) => r.map(esc).join(";")).join("\r\n");
}
