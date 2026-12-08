import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { loadProviders } from "@/lib/providers";
import { loadAccounts } from "@/lib/data";
import { PageHeader, Card, Badge, btn } from "@/components/ui";
import { ProviderForm, ContactForm, DeleteContactButton, DeleteProviderForm } from "@/components/provider-forms";
import { linkAccount } from "@/app/actions/providers";
import { EMAIL_TEMPLATES, PROVIDER_KIND_LABEL } from "@/content/email-templates";
import { fmtDate } from "@/lib/money/format";

export const metadata = { title: "Intermédiaire" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { household } = await requireHousehold();
  const [providers, accounts] = await Promise.all([loadProviders(household.id), loadAccounts(household.id)]);
  const p = providers.find((x) => x.id === id);
  if (!p) notFound();
  const contactIds = p.contacts.map((c) => c.id);
  const history = await db
    .select()
    .from(schema.activityLog)
    .where(and(eq(schema.activityLog.householdId, household.id), inArray(schema.activityLog.entityId, [p.id, ...contactIds])))
    .orderBy(desc(schema.activityLog.id))
    .limit(15);
  const unlinked = accounts.filter((a) => a.providerId !== p.id);
  const relevant = EMAIL_TEMPLATES.filter((t) => t.kinds.includes("*") || t.kinds.includes(p.kind));

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/intermediaires" className="text-lagoon-700 underline">← Tous les intermédiaires</Link></p>
      <PageHeader title={p.name} subtitle={PROVIDER_KIND_LABEL[p.kind]}>
        <Link href={`/intermediaires/ecrire?p=${p.id}`} className={btn.primary}>✉️ Écrire</Link>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`Contacts (${p.contacts.length})`}>
          <ul className="mb-3 divide-y divide-line">
            {p.contacts.map((c) => (
              <li key={c.id} className="py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium">{c.name} {c.isPrimary && <span title="Contact principal">⭐</span>}</div>
                    <div className="text-xs text-muted">{[c.role, c.email, c.phone].filter(Boolean).join(" · ")}</div>
                    {c.notes && <div className="text-xs text-muted">{c.notes}</div>}
                  </div>
                  <Link href={`/intermediaires/ecrire?p=${p.id}&c=${c.id}`} className={btn.secondary}>✉️ Écrire</Link>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-lagoon-700">Modifier</summary>
                  <div className="mt-2 space-y-2">
                    <ContactForm providerId={p.id} initial={c} />
                    <DeleteContactButton id={c.id} name={c.name} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
          <details>
            <summary className="cursor-pointer font-semibold text-lagoon-700">+ Ajouter un contact</summary>
            <div className="mt-3"><ContactForm providerId={p.id} /></div>
          </details>
        </Card>

        <Card title="Modèles d'e-mails utiles">
          <ul className="space-y-2">
            {relevant.map((t) => (
              <li key={t.id}>
                <Link href={`/intermediaires/ecrire?p=${p.id}&m=${t.id}`} className="block rounded-xl border border-line bg-white p-3 hover:bg-lagoon-50">
                  <span className="font-medium">{t.title}</span>
                  <span className="block text-xs text-muted">{t.when}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Fiche">
          <ProviderForm initial={p} />
        </Card>

        <div className="space-y-4">
          <Card title="Comptes rattachés">
            {p.accounts.length === 0 ? (
              <p className="mb-3 text-sm text-muted">Aucun compte rattaché. Rattacher un compte permet de remplir sa référence automatiquement dans les e-mails.</p>
            ) : (
              <ul className="mb-3 divide-y divide-line text-sm">
                {p.accounts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                    <span>{a.name} {a.reference && <span className="text-muted">({a.reference})</span>}</span>
                    <form action={linkAccount}>
                      <input type="hidden" name="providerId" value={p.id} />
                      <input type="hidden" name="accountId" value={a.id} />
                      <input type="hidden" name="unlink" value="1" />
                      <button className={btn.ghost}>Détacher</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            {unlinked.length > 0 && (
              <form action={linkAccount} className="flex flex-wrap gap-2">
                <input type="hidden" name="providerId" value={p.id} />
                <label className="sr-only" htmlFor="accountId">Compte</label>
                <select id="accountId" name="accountId" className="min-h-[44px] flex-1 rounded-xl border border-line bg-white px-3 text-sm">
                  {unlinked.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
                <button className={btn.secondary}>Rattacher</button>
              </form>
            )}
          </Card>

          <Card title="Historique">
            {history.length === 0 ? (
              <p className="text-sm text-muted">Rien pour l&apos;instant.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {history.map((h) => (
                  <li key={h.id}>
                    <span className="text-xs text-muted">{fmtDate(h.at)}</span>
                    {h.type === "email" && <Badge tone="blue" className="ml-1">e-mail</Badge>}
                    <div>{h.summary}</div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs"><Link href="/journal" className="text-lagoon-700 underline">Tout le journal</Link></p>
          </Card>

          <Card>
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-loss">Supprimer cette fiche</summary>
              <div className="mt-3"><DeleteProviderForm id={p.id} /></div>
            </details>
          </Card>
        </div>
      </div>
    </>
  );
}
