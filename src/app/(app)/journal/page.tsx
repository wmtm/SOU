import Link from "next/link";
import { and, desc, eq, gte, ilike, lte, or, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { ACTIVITY_LABELS, type ActivityType } from "@/lib/activity";
import { PageHeader, Badge, btn, inputCls, EmptyState } from "@/components/ui";
import { fmtDate } from "@/lib/money/format";

export const metadata = { title: "Journal" };

const PAGE = 100;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { household, members } = await requireHousehold();
  const sp = await searchParams;
  const where: SQL[] = [eq(schema.activityLog.householdId, household.id)];
  if (sp.qui) where.push(eq(schema.activityLog.actorId, sp.qui));
  if (sp.type) where.push(eq(schema.activityLog.type, sp.type));
  if (sp.du) where.push(gte(schema.activityLog.at, new Date(sp.du + "T00:00:00")));
  if (sp.au) where.push(lte(schema.activityLog.at, new Date(sp.au + "T23:59:59")));
  if (sp.q) where.push(or(ilike(schema.activityLog.summary, `%${sp.q}%`), ilike(schema.activityLog.actorName, `%${sp.q}%`))!);
  const page = Math.max(1, Number(sp.page ?? 1));
  const rows = await db
    .select()
    .from(schema.activityLog)
    .where(and(...where))
    .orderBy(desc(schema.activityLog.at), desc(schema.activityLog.id))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  const hasMore = rows.length > PAGE;
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]);
  return (
    <>
      <PageHeader title="Journal" subtitle="Tout ce qui s'est passé, qui l'a fait et quand. Le journal ne peut être ni modifié ni effacé (seules les entrées de démo s'effacent avec la démo).">
        <a href={`/api/export?format=csv&quoi=journal&${qs}`} className={btn.secondary}>
          Export CSV
        </a>
      </PageHeader>
      <form className="mb-4 grid gap-2 rounded-2xl border border-line bg-white p-3 sm:grid-cols-6" role="search">
        <input name="q" defaultValue={sp.q} placeholder="Rechercher…" className={inputCls + " sm:col-span-2"} aria-label="Rechercher" />
        <select name="qui" defaultValue={sp.qui ?? ""} className={inputCls} aria-label="Personne">
          <option value="">Tout le monde</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
        <select name="type" defaultValue={sp.type ?? ""} className={inputCls} aria-label="Type">
          <option value="">Tous les types</option>
          {(Object.keys(ACTIVITY_LABELS) as ActivityType[]).map((t) => (
            <option key={t} value={t}>{ACTIVITY_LABELS[t]}</option>
          ))}
        </select>
        <input type="date" name="du" defaultValue={sp.du} className={inputCls} aria-label="Du" />
        <input type="date" name="au" defaultValue={sp.au} className={inputCls} aria-label="Au" />
        <div className="flex gap-2 sm:col-span-6">
          <button className={btn.primary}>Filtrer</button>
          <Link href="/journal" className={btn.ghost}>Réinitialiser</Link>
        </div>
      </form>
      {rows.length === 0 ? (
        <EmptyState title="Rien ne correspond à ces filtres" />
      ) : (
        <ol className="space-y-2">
          {rows.slice(0, PAGE).map((r) => (
            <li key={r.id} className="rounded-xl border border-line bg-white p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="num text-xs text-muted">{fmtDate(r.at, true)}</span>
                <Badge tone={r.type === "connexion" ? "slate" : r.type.startsWith("demarche") ? "blue" : r.type === "transaction" ? "teal" : r.type === "jalon" ? "gold" : "slate"}>
                  {ACTIVITY_LABELS[r.type as ActivityType] ?? r.type}
                </Badge>
                <strong>{r.actorName}</strong>
                {r.demo && <Badge tone="gold">démo</Badge>}
              </div>
              <div className="mt-1">{r.summary}</div>
              {(r.before != null || r.after != null) && (
                <details className="mt-1">
                  <summary className="cursor-pointer text-xs text-lagoon-700">Avant / après</summary>
                  <div className="mt-1 grid gap-2 text-xs sm:grid-cols-2">
                    <pre className="relative overflow-x-auto rounded-lg bg-loss-bg/50 p-2">{r.before ? JSON.stringify(r.before, null, 1) : "—"}</pre>
                    <pre className="relative overflow-x-auto rounded-lg bg-lagoon-50 p-2">{r.after ? JSON.stringify(r.after, null, 1) : "—"}</pre>
                  </div>
                </details>
              )}
            </li>
          ))}
        </ol>
      )}
      <nav className="mt-4 flex justify-between text-sm" aria-label="Pages">
        {page > 1 ? <Link href={`/journal?${qs}&page=${page - 1}`} className="underline">← Plus récent</Link> : <span />}
        {hasMore ? <Link href={`/journal?${qs}&page=${page + 1}`} className="underline">Plus ancien →</Link> : <span />}
      </nav>
    </>
  );
}
