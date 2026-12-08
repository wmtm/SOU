import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { ALL_TEMPLATES, ROUTE_LABELS, type Route } from "@/content/parcours";
import { PageHeader, Card, btn, Field, inputCls } from "@/components/ui";
import { startTemplate, createCustomRequest } from "@/app/actions/requests";

export const metadata = { title: "Nouvelle démarche" };

export default async function Page({ searchParams }: { searchParams: Promise<{ modele?: string }> }) {
  await requireHousehold();
  const sp = await searchParams;
  const highlighted = ALL_TEMPLATES.find((t) => t.id === sp.modele);
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/demarches" className="text-lagoon-700 underline">
          ← Mes démarches
        </Link>
      </p>
      <PageHeader title="Nouvelle démarche" subtitle="Partez d'un modèle (checklist pré-remplie) ou créez la vôtre." />
      {highlighted && (
        <Card className="mb-4 border-lagoon-500" title={`Démarrer : ${highlighted.title}`}>
          <ul className="mb-3 list-disc pl-5 text-sm text-muted">
            {highlighted.steps.map((s) => (
              <li key={s.title}>{s.title}</li>
            ))}
          </ul>
          <form action={startTemplate}>
            <input type="hidden" name="templateId" value={highlighted.id} />
            <button className={btn.primary}>Créer cette démarche</button>
          </form>
        </Card>
      )}
      <Card title="Modèles" className="mb-4">
        <ul className="divide-y divide-line">
          {ALL_TEMPLATES.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <div className="font-medium">{t.title}</div>
                <div className="text-xs text-muted">
                  {t.route ? ROUTE_LABELS[t.route as Route] : "Préparation"} · {t.steps.length} étapes · relance après {t.followUpDays} jours sans réponse
                </div>
              </div>
              <form action={startTemplate}>
                <input type="hidden" name="templateId" value={t.id} />
                <button className={btn.secondary}>Démarrer</button>
              </form>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Démarche personnalisée">
        <form action={createCustomRequest} className="space-y-3">
          <Field label="Titre">
            <input name="title" required className={inputCls} placeholder="Ex. Demander la grille tarifaire de la banque" />
          </Field>
          <Field label="Parcours lié (optionnel)">
            <select name="route" className={inputCls}>
              <option value="">—</option>
              {(Object.keys(ROUTE_LABELS) as Route[]).map((r) => (
                <option key={r} value={r}>
                  {ROUTE_LABELS[r]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Étapes (une par ligne)">
            <textarea name="steps" rows={4} className={inputCls} />
          </Field>
          <button className={btn.primary}>Créer</button>
        </form>
      </Card>
    </>
  );
}
