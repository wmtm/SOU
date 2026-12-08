import Link from "next/link";
import { and, eq, desc, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { REQUEST_STATUSES, STATUS_LABEL, STATUS_TONE } from "@/content/labels";
import { ROUTE_SHORT, type Route } from "@/content/parcours";
import { PageHeader, Badge, ButtonLink, EmptyState, ProgressBar, cx } from "@/components/ui";
import { StatusSelect } from "@/components/status-select";
import { fmtDate } from "@/lib/money/format";

export const metadata = { title: "Mes démarches" };

export default async function Page({ searchParams }: { searchParams: Promise<{ vue?: string; statut?: string }> }) {
  const { household } = await requireHousehold();
  const sp = await searchParams;
  const view = sp.vue === "liste" ? "liste" : "kanban";
  const filter = sp.statut && STATUS_LABEL[sp.statut] ? sp.statut : null;
  const reqs = await db
    .select()
    .from(schema.request)
    .where(filter ? and(eq(schema.request.householdId, household.id), eq(schema.request.status, filter)) : eq(schema.request.householdId, household.id))
    .orderBy(desc(schema.request.updatedAt));
  const steps = reqs.length ? await db.select().from(schema.requestStep).where(inArray(schema.requestStep.requestId, reqs.map((r) => r.id))) : [];
  const progress = (id: string) => {
    const s = steps.filter((x) => x.requestId === id);
    return { done: s.filter((x) => x.doneAt).length, total: s.length };
  };
  const today = new Date().toISOString().slice(0, 10);
  const late = (r: (typeof reqs)[number]) => (r.followUpDate && r.followUpDate <= today) || (r.dueDate && r.dueDate < today);

  return (
    <>
      <PageHeader title="Mes démarches" subtitle="Chaque démarche (ouvrir un compte, souscrire, premier achat…) avec son statut, sa checklist, ses contacts et ses relances.">
        <ButtonLink href="/demarches/nouvelle">+ Nouvelle démarche</ButtonLink>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <div className="inline-flex rounded-xl border border-line bg-white p-1">
          <Link href={`/demarches${filter ? `?statut=${filter}` : ""}`} className={cx("rounded-lg px-3 py-1.5", view === "kanban" && "bg-lagoon-600 text-white")} aria-current={view === "kanban" ? "page" : undefined}>
            Tableau
          </Link>
          <Link href={`/demarches?vue=liste${filter ? `&statut=${filter}` : ""}`} className={cx("rounded-lg px-3 py-1.5", view === "liste" && "bg-lagoon-600 text-white")} aria-current={view === "liste" ? "page" : undefined}>
            Liste
          </Link>
        </div>
        <span className="ml-2 text-muted">Filtrer :</span>
        <Link href={`/demarches${view === "liste" ? "?vue=liste" : ""}`} className={cx("rounded-full px-3 py-1 ring-1 ring-line", !filter && "bg-ink text-white")}>
          Tous
        </Link>
        {REQUEST_STATUSES.map((s) => (
          <Link key={s.key} href={`/demarches?statut=${s.key}${view === "liste" ? "&vue=liste" : ""}`} className={cx("rounded-full px-3 py-1 ring-1 ring-line", filter === s.key && "bg-ink text-white")}>
            {s.label}
          </Link>
        ))}
      </div>

      {reqs.length === 0 ? (
        <EmptyState title={filter ? "Aucune démarche avec ce statut" : "Aucune démarche pour l'instant"} action={<ButtonLink href="/parcours">Choisir un parcours</ButtonLink>}>
          Une démarche se crée depuis un parcours (« Démarrer ce parcours ») ou à la main. Elle vous guide étape par étape et vous rappelle quand relancer.
        </EmptyState>
      ) : view === "kanban" ? (
        <div className="-mx-4 relative overflow-x-auto px-4 pb-2">
          <div className="flex gap-3" style={{ minWidth: "min-content" }}>
            {REQUEST_STATUSES.filter((s) => !filter || s.key === filter).map((s) => {
              const col = reqs.filter((r) => r.status === s.key);
              return (
                <section key={s.key} className="w-64 shrink-0 rounded-2xl bg-white/60 p-2 ring-1 ring-line" aria-label={s.label}>
                  <h2 className="mb-2 flex items-center justify-between px-1 text-sm font-semibold">
                    <Badge tone={s.tone}>{s.label}</Badge>
                    <span className="text-muted">{col.length}</span>
                  </h2>
                  <ul className="space-y-2">
                    {col.map((r) => {
                      const pr = progress(r.id);
                      return (
                        <li key={r.id} className="rounded-xl border border-line bg-white p-3 shadow-sm">
                          <Link href={`/demarches/${r.id}`} className="text-sm font-medium hover:underline">
                            {r.title}
                          </Link>
                          <div className="mt-1 flex flex-wrap gap-1 text-xs text-muted">
                            {r.route && <span>{ROUTE_SHORT[r.route as Route]}</span>}
                            {late(r) && <Badge tone="amber">⏰ à relancer</Badge>}
                          </div>
                          {pr.total > 0 && (
                            <div className="mt-2">
                              <ProgressBar value={pr.done} max={pr.total} label="Avancement" />
                              <div className="mt-1 text-xs text-muted">
                                {pr.done}/{pr.total} étapes
                              </div>
                            </div>
                          )}
                          <div className="mt-2">
                            <StatusSelect requestId={r.id} status={r.status} compact />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full text-sm">
            <thead className="bg-paper text-left text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Démarche</th>
                <th className="p-3">Statut</th>
                <th className="p-3">Avancement</th>
                <th className="p-3">Relance</th>
                <th className="p-3">Échéance</th>
                <th className="p-3">Mise à jour</th>
              </tr>
            </thead>
            <tbody>
              {reqs.map((r) => {
                const pr = progress(r.id);
                return (
                  <tr key={r.id} className="border-t border-line">
                    <td className="p-3">
                      <Link href={`/demarches/${r.id}`} className="font-medium hover:underline">
                        {r.title}
                      </Link>
                      {r.route && <div className="text-xs text-muted">{ROUTE_SHORT[r.route as Route]}</div>}
                    </td>
                    <td className="p-3">
                      <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                    </td>
                    <td className="num p-3">
                      {pr.done}/{pr.total}
                    </td>
                    <td className={cx("p-3", r.followUpDate && r.followUpDate <= today && "font-semibold text-warn")}>{fmtDate(r.followUpDate)}</td>
                    <td className="p-3">{fmtDate(r.dueDate)}</td>
                    <td className="p-3 text-muted">{fmtDate(r.updatedAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
