import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { parcoursBySlug } from "@/content/parcours";
import { PageHeader, Card, Badge, FactCard, Notice, Disclaimer, btn, Term } from "@/components/ui";
import { startTemplate } from "@/app/actions/requests";
import { STATUS_LABEL } from "@/content/labels";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = parcoursBySlug((await params).slug);
  return { title: p?.title ?? "Parcours" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const p = parcoursBySlug((await params).slug);
  if (!p) notFound();
  const { household } = await requireHousehold();
  const existing = await db.select().from(schema.request).where(and(eq(schema.request.householdId, household.id), eq(schema.request.route, p.route)));
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/parcours" className="text-lagoon-700 underline">
          ← Tous les parcours
        </Link>
      </p>
      <PageHeader title={`${p.emoji} ${p.title}`} subtitle={p.short}>
        <Badge tone={p.riskLevel <= 2 ? "teal" : p.riskLevel === 3 ? "amber" : "orange"}>
          <Term slug="risque">Risque</Term> {p.riskLevel}/5 · {p.riskLabel}
        </Badge>
      </PageHeader>

      <Card className="mb-4 border-lagoon-100 bg-lagoon-50" title="Démarrer ce parcours">
        <p className="mb-3 text-sm">Chaque bouton crée une démarche suivie, avec sa checklist pré-remplie, ses statuts et ses rappels de relance.</p>
        <div className="flex flex-wrap gap-2">
          {p.templates.map((t) => (
            <form key={t.id} action={startTemplate}>
              <input type="hidden" name="templateId" value={t.id} />
              <button className={btn.primary}>Démarrer : {t.title}</button>
            </form>
          ))}
        </div>
        {existing.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm">
            {existing.map((r) => (
              <li key={r.id}>
                Déjà en cours :{" "}
                <Link href={`/demarches/${r.id}`} className="underline">
                  {r.title}
                </Link>{" "}
                ({STATUS_LABEL[r.status]})
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title="C'est quoi ?">
            <div className="prose-sou text-sm">
              {p.whatItIs.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </div>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-paper p-3">
                <dt className="font-semibold">Revenus</dt>
                <dd className="mt-1 text-muted">{p.income}</dd>
              </div>
              <div className="rounded-xl bg-paper p-3">
                <dt className="font-semibold">Rendement</dt>
                <dd className="mt-1 text-muted">{p.returns}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Frais (à regarder de près)">
            <p className="text-sm">{p.fees}</p>
            <p className="mt-2 text-sm">
              <Link href="/portefeuille/frais" className="font-semibold text-lagoon-700 underline">
                Calculer l'impact des frais sur notre budget →
              </Link>
            </p>
          </Card>

          <Card title="Étape par étape">
            <ol className="space-y-3">
              {p.steps.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lagoon-600 text-sm font-bold text-white">{i + 1}</span>
                  <div>
                    <div className="font-medium">
                      {s.title} <span className="text-xs font-normal text-muted">· {s.duration}</span>
                    </div>
                    <p className="text-sm text-muted">{s.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Après l'ouverture du compte">
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {p.after.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </Card>

          <Card title="Les faits, avec leurs sources">
            <p className="mb-3 text-sm text-muted">
              « Confirmé » : lu dans une source officielle. « À vérifier » : source secondaire ou document daté — vérifiez avant d'agir.
            </p>
            <div className="space-y-3">
              {p.factIds.map((id) => (
                <FactCard key={id} id={id} />
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Qui contacter">
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {p.who.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
            <Link href="/parcours/verifier" className="mt-2 inline-block text-sm font-semibold text-lagoon-700 underline">
              Vérifier l'agrément FSC →
            </Link>
          </Card>
          <Card title="Documents à préparer (KYC)">
            <ul className="space-y-1.5 text-sm">
              {p.documents.map((d, i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden="true">📄</span>
                  {d}
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Montants minimums">
            <p className="text-sm">{p.minimums}</p>
          </Card>
          <Notice tone="serious" title="À savoir">
            <ul className="list-disc space-y-1 pl-4">
              {p.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </Notice>
        </div>
      </div>
      <div className="mt-6">
        <Disclaimer />
      </div>
    </>
  );
}
