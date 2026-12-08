/**
 * News & publications helpers. In Phase 1, S.O.U. does not fetch news itself:
 * it points to official sources and a news search, and lets you save what you
 * read with your own short summary.
 */

export const NEWS_CATEGORIES = [
  { value: "perspectives", label: "Perspectives & stratégie", icon: "🔭" },
  { value: "resultats", label: "Résultats publiés", icon: "📊" },
  { value: "dividende", label: "Dividende annoncé", icon: "🪙" },
  { value: "gouvernance", label: "Gouvernance & direction", icon: "🏛️" },
  { value: "marche", label: "Marché & économie", icon: "🌍" },
  { value: "autre", label: "Autre", icon: "📰" },
] as const;

export const NEWS_CATEGORY: Record<string, { label: string; icon: string }> = Object.fromEntries(NEWS_CATEGORIES.map((c) => [c.value, c]));

export type SourceLink = { label: string; url: string; hint: string };

/** Official homepages only — no guessed deep links. */
const SEM_HOME = "https://www.stockexchangeofmauritius.com";
const BOM_HOME = "https://www.bom.mu";

export function newsSearchUrl(query: string) {
  return `https://news.google.com/search?q=${encodeURIComponent(query)}&hl=fr&gl=MU&ceid=MU:fr`;
}

export function sourcesFor(ins: { name: string; symbol: string | null; route: string; infoUrl: string | null; demo?: boolean }): SourceLink[] {
  const links: SourceLink[] = [];
  if (ins.infoUrl) links.push({ label: "Page officielle", url: ins.infoUrl, hint: "Rapports annuels, communiqués, fiche du fonds." });
  if (ins.route === "sem") links.push({ label: "Bourse de Maurice (SEM)", url: SEM_HOME, hint: "Communiqués officiels des sociétés cotées (résultats, dividendes, assemblées)." });
  if (ins.route === "gov") links.push({ label: "Banque de Maurice", url: BOM_HOME, hint: "Communiqués sur les émissions et les taux." });
  if (!ins.demo) {
    const q = ins.symbol && ins.route === "global" ? `${ins.name} ${ins.symbol}` : ins.name;
    links.push({ label: "Recherche d'actualités", url: newsSearchUrl(q), hint: "Résultats d'un moteur de recherche : vérifiez toujours la source." });
  }
  return links;
}
