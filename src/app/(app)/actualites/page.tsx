import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { loadPortfolio } from "@/lib/data";
import { PageHeader, Card, Badge, Notice, EmptyState, btn, cx } from "@/components/ui";
import { NewsForm, InfoUrlForm } from "@/components/news-forms";
import { togglePin, deleteNews } from "@/app/actions/news";
import { NEWS_CATEGORIES, NEWS_CATEGORY, sourcesFor } from "@/content/news";
import { ROUTE_SHORT, type Route } from "@/content/parcours";
import { fmtDate } from "@/lib/money/format";

export const metadata = { title: "Actualités" };

type News = typeof schema.newsItem.$inferSelect;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { household, members } = await requireHousehold();
  const { instruments, result } = await loadPortfolio(household.id);
  const held = new Set((result?.holdings ?? []).filter((h) => h.quantity.gt(0)).map((h) => h.instrumentId));
  const heldInstruments = instruments.filter((i) => held.has(i.id));
  const otherInstruments = instruments.filter((i) => !held.has(i.id));

  const conds = [eq(schema.newsItem.householdId, household.id)];
  if (sp.cat && NEWS_CATEGORY[sp.cat]) conds.push(eq(schema.newsItem.category, sp.cat));
  if (sp.placement) conds.push(eq(schema.newsItem.instrumentId, sp.placement));
  const items = await db
    .select()
    .from(schema.newsItem)
    .where(and(...conds))
    .orderBy(desc(sql`coalesce(${schema.newsItem.publishedOn}, ${schema.newsItem.createdAt}::date)`), desc(schema.newsItem.createdAt))
    .limit(200);
  const pinned = items.filter((n) => n.pinned);
  const insName = Object.fromEntries(instruments.map((i) => [i.id, i.name]));
  const who = Object.fromEntries(members.map((m) => [m.id, m.name]));
  const filtering = Boolean(sp.cat || sp.placement);
  const byInstrument = (id: string) => items.filter((n) => n.instrumentId === id).slice(0, 3);

  return (
    <>
      <PageHeader
        title="Actualités"
        subtitle="Publications et perspectives des sociétés et fonds que vous détenez : où les suivre, et ce que vous en avez retenu."
      />

      <Notice tone="info" title="Une actualité n'est pas un ordre de vente">
        Les titres font peur ou rêver plus que les chiffres. Avant toute décision : relisez votre objectif et votre horizon, regardez les résultats publiés plutôt que les prévisions, et laissez passer au moins une nuit. Pour un placement de long terme, ne rien faire est souvent la bonne décision.
      </Notice>

      {pinned.length > 0 && !filtering && (
        <section className="mt-5">
          <h2 className="mb-2 text-lg font-semibold text-lagoon-900">📌 À la une</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {pinned.slice(0, 4).map((n) => (
              <NewsCard key={n.id} n={n} insName={insName} who={who} />
            ))}
          </div>
        </section>
      )}

      {!filtering && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold text-lagoon-900">Ce que vous détenez</h2>
          {heldInstruments.length === 0 ? (
            <EmptyState title="Aucune position pour l'instant">Dès votre premier achat, vous retrouverez ici où suivre chaque société ou fonds.</EmptyState>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {heldInstruments.map((i) => (
                <Card key={i.id} title={i.name} action={<Badge>{ROUTE_SHORT[i.route as Route] ?? i.route}</Badge>}>
                  <ul className="mb-3 space-y-2">
                    {sourcesFor(i).map((s) => (
                      <li key={s.url}>
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-lagoon-700 underline">{s.label} ↗</a>
                        <span className="block text-xs text-muted">{s.hint}</span>
                      </li>
                    ))}
                  </ul>
                  {byInstrument(i.id).length > 0 ? (
                    <ul className="mb-3 divide-y divide-line rounded-xl border border-line bg-white text-sm">
                      {byInstrument(i.id).map((n) => (
                        <li key={n.id} className="p-2.5">
                          <span className="text-xs text-muted">{fmtDate(n.publishedOn ?? n.createdAt)} · {NEWS_CATEGORY[n.category]?.icon} {NEWS_CATEGORY[n.category]?.label}</span>
                          <div className="font-medium">{n.url ? <a href={n.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{n.title}</a> : n.title}</div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mb-3 text-sm text-muted">Rien d&apos;enregistré sur ce placement.</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-sm">
                    <Link href={`/actualites?placement=${i.id}`} className="text-lagoon-700 underline">Tout voir</Link>
                    <a href={`#ajouter`} className="text-lagoon-700 underline">+ Ajouter</a>
                  </div>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm text-lagoon-700">{i.infoUrl ? "Modifier la page officielle" : "Ajouter la page officielle"}</summary>
                    <div className="mt-2"><InfoUrlForm instrumentId={i.id} value={i.infoUrl} /></div>
                  </details>
                </Card>
              ))}
            </div>
          )}
          {otherInstruments.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-lagoon-700">Autres placements suivis ({otherInstruments.length})</summary>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {otherInstruments.map((i) => (
                  <li key={i.id} className="rounded-xl border border-line bg-white p-3 text-sm">
                    <div className="font-medium">{i.name}</div>
                    <div className="flex flex-wrap gap-x-3">
                      {sourcesFor(i).map((s) => (
                        <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="text-lagoon-700 underline">{s.label} ↗</a>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      <section className="mt-6">
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-lg font-semibold text-lagoon-900">
            {sp.placement ? `Actualités : ${insName[sp.placement] ?? "placement"}` : "Toutes les actualités enregistrées"}{" "}
            <span className="text-sm font-normal text-muted">({items.length})</span>
          </h2>
          <form className="flex flex-wrap gap-2" action="/actualites">
            <label className="sr-only" htmlFor="cat">Catégorie</label>
            <select id="cat" name="cat" defaultValue={sp.cat ?? ""} className="min-h-[44px] rounded-xl border border-line bg-white px-3 text-sm">
              <option value="">Toutes catégories</option>
              {NEWS_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="placement">Placement</label>
            <select id="placement" name="placement" defaultValue={sp.placement ?? ""} className="min-h-[44px] rounded-xl border border-line bg-white px-3 text-sm">
              <option value="">Tous placements</option>
              {instruments.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>
            <button className={btn.secondary}>Filtrer</button>
            {filtering && <Link href="/actualites" className={btn.ghost}>Effacer</Link>}
          </form>
        </div>
        {items.length === 0 ? (
          <EmptyState title="Rien d'enregistré">Quand vous lisez un communiqué ou un article utile, gardez-le ici avec ce que vous en retenez.</EmptyState>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {items.map((n) => (
              <NewsCard key={n.id} n={n} insName={insName} who={who} />
            ))}
          </div>
        )}
      </section>

      <Card className="mt-6" title={<span id="ajouter">Ajouter une actualité</span>}>
        <NewsForm instruments={instruments.map((i) => ({ id: i.id, name: i.name }))} defaultInstrument={sp.placement} />
      </Card>

      <p className="mt-4 text-xs text-muted">
        Phase 1 : S.O.U. ne récupère pas encore les actualités automatiquement. Un flux automatique (avec une clé d&apos;API dans les variables d&apos;environnement) est prévu en phase 2.
      </p>
    </>
  );
}

function NewsCard({ n, insName, who }: { n: News; insName: Record<string, string>; who: Record<string, string> }) {
  const cat = NEWS_CATEGORY[n.category] ?? NEWS_CATEGORY.autre;
  return (
    <article className={cx("rounded-2xl border bg-white p-4", n.pinned ? "border-coin-300" : "border-line")}>
      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span>{fmtDate(n.publishedOn ?? n.createdAt)}</span>
        <Badge>{cat.icon} {cat.label}</Badge>
        {n.instrumentId && insName[n.instrumentId] && <Badge tone="teal">{insName[n.instrumentId]}</Badge>}
        {n.demo && <Badge tone="amber">démo</Badge>}
      </div>
      <h3 className="font-semibold leading-snug">
        {n.url ? <a href={n.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{n.title} ↗</a> : n.title}
      </h3>
      {n.summary && <p className="mt-1 whitespace-pre-line text-sm">{n.summary}</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{[n.source, n.createdBy && who[n.createdBy] && `ajouté par ${who[n.createdBy]}`].filter(Boolean).join(" · ")}</span>
        <span className="flex gap-1">
          <form action={togglePin}>
            <input type="hidden" name="id" value={n.id} />
            <button className="min-h-[36px] rounded-lg px-2 text-lagoon-700 hover:bg-lagoon-50">{n.pinned ? "Retirer de la une" : "📌 À la une"}</button>
          </form>
          <form action={deleteNews}>
            <input type="hidden" name="id" value={n.id} />
            <button className="min-h-[36px] rounded-lg px-2 text-loss hover:bg-loss-bg">Supprimer</button>
          </form>
        </span>
      </div>
    </article>
  );
}
