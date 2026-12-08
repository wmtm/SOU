import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { PageHeader, Card, Badge, btn, Field, inputCls, ProgressBar, Notice } from "@/components/ui";
import { StatusSelect } from "@/components/status-select";
import { STATUS_LABEL, STATUS_TONE } from "@/content/labels";
import { ALL_TEMPLATES, ROUTE_LABELS, parcoursByRoute, type Route } from "@/content/parcours";
import { toggleStep, addStep, updateDetails, addNote, addContact, removeContact, deleteRequest } from "@/app/actions/requests";
import { fmtDate } from "@/lib/money/format";

export const metadata = { title: "Démarche" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { household, members } = await requireHousehold();
  const [r] = await db.select().from(schema.request).where(and(eq(schema.request.id, id), eq(schema.request.householdId, household.id)));
  if (!r) notFound();
  const [steps, notes, contacts, log] = await Promise.all([
    db.select().from(schema.requestStep).where(eq(schema.requestStep.requestId, r.id)).orderBy(asc(schema.requestStep.position)),
    db.select().from(schema.requestNote).where(eq(schema.requestNote.requestId, r.id)).orderBy(desc(schema.requestNote.createdAt)),
    db.select().from(schema.contact).where(eq(schema.contact.requestId, r.id)),
    db
      .select()
      .from(schema.activityLog)
      .where(and(eq(schema.activityLog.householdId, household.id), eq(schema.activityLog.entityId, r.id)))
      .orderBy(desc(schema.activityLog.at))
      .limit(30),
  ]);
  const who = (uid: string | null) => members.find((m) => m.id === uid)?.name ?? "—";
  const done = steps.filter((s) => s.doneAt).length;
  const next = steps.find((s) => !s.doneAt);
  const tpl = ALL_TEMPLATES.find((t) => t.id === r.templateId);
  const parcours = r.route ? parcoursByRoute(r.route) : null;
  const today = new Date().toISOString().slice(0, 10);
  const refs = [...(r.references ?? []), { label: "", value: "" }];

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/demarches" className="text-lagoon-700 underline">
          ← Mes démarches
        </Link>
      </p>
      <PageHeader
        title={r.title}
        subtitle={
          <>
            {r.route ? ROUTE_LABELS[r.route as Route] : "Démarche"} · créée le {fmtDate(r.createdAt)} par {who(r.createdBy)}
            {parcours && (
              <>
                {" "}
                ·{" "}
                <Link href={`/parcours/${parcours.slug}`} className="underline">
                  revoir le guide
                </Link>
              </>
            )}
          </>
        }
      >
        <Badge tone={STATUS_TONE[r.status]} className="text-sm">
          {STATUS_LABEL[r.status]}
        </Badge>
      </PageHeader>

      {r.followUpDate && r.followUpDate <= today && !["termine", "refuse"].includes(r.status) && (
        <div className="mb-4">
          <Notice tone="warn" title="C'est le moment de relancer">
            Pas de nouvelles depuis un moment ? Un petit message ou un appel à votre contact. Puis notez-le ici et choisissez une nouvelle date de relance.
          </Notice>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title={`Checklist · ${done}/${steps.length}`}>
            <ProgressBar value={done} max={Math.max(steps.length, 1)} label="Avancement de la checklist" />
            {next && <p className="mt-2 text-sm text-muted">Prochaine étape : <strong className="text-ink">{next.title}</strong></p>}
            <ul className="mt-3 divide-y divide-line">
              {steps.map((s) => (
                <li key={s.id} className="flex items-start gap-3 py-2.5">
                  <form action={toggleStep}>
                    <input type="hidden" name="requestId" value={r.id} />
                    <input type="hidden" name="stepId" value={s.id} />
                    <button
                      className={`flex h-7 w-7 items-center justify-center rounded-lg border-2 ${s.doneAt ? "border-lagoon-600 bg-lagoon-600 text-white" : "border-line bg-white"}`}
                      aria-label={s.doneAt ? `Décocher : ${s.title}` : `Cocher : ${s.title}`}
                      aria-pressed={!!s.doneAt}
                    >
                      {s.doneAt ? "✓" : ""}
                    </button>
                  </form>
                  <div className="min-w-0">
                    <div className={s.doneAt ? "text-muted line-through" : "font-medium"}>{s.title}</div>
                    {s.detail && <div className="text-xs text-muted">{s.detail}</div>}
                    {s.doneAt && (
                      <div className="text-xs text-lagoon-700">
                        Fait par {who(s.doneBy)} le {fmtDate(s.doneAt, true)}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <form action={addStep} className="mt-3 flex gap-2">
              <input type="hidden" name="requestId" value={r.id} />
              <input name="title" placeholder="Ajouter une étape…" className={inputCls} />
              <button className={btn.secondary}>Ajouter</button>
            </form>
          </Card>

          <Card title="Notes">
            <form action={addNote} className="space-y-2">
              <input type="hidden" name="requestId" value={r.id} />
              <textarea name="body" rows={3} required className={inputCls} placeholder="Ex. Appelé le courtier, il manque le justificatif de domicile." />
              <button className={btn.secondary}>Ajouter la note</button>
            </form>
            <ul className="mt-4 space-y-3">
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl bg-paper p-3 text-sm">
                  <div className="whitespace-pre-wrap">{n.body}</div>
                  <div className="mt-1 text-xs text-muted">
                    {who(n.authorId)} · {fmtDate(n.createdAt, true)}
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Historique de cette démarche">
            <ul className="space-y-2 text-sm">
              {log.map((l) => (
                <li key={l.id} className="flex gap-2">
                  <span className="shrink-0 text-xs text-muted">{fmtDate(l.at, true)}</span>
                  <span>
                    <strong>{l.actorName}</strong> — {l.summary}
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/journal" className="mt-2 inline-block text-sm text-lagoon-700 underline">
              Journal complet
            </Link>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Statut">
            <StatusSelect requestId={r.id} status={r.status} />
            <p className="mt-2 text-xs text-muted">
              Passer en « Soumis » ou « En attente de réponse » propose automatiquement une date de relance{tpl ? ` (${tpl.followUpDays} jours)` : ""}.
            </p>
          </Card>

          <Card title="Dates et références">
            <form action={updateDetails} className="space-y-3">
              <input type="hidden" name="requestId" value={r.id} />
              <Field label="Titre">
                <input name="title" defaultValue={r.title} required className={inputCls} />
              </Field>
              <Field label="Échéance" hint="Ex. date limite de souscription.">
                <input type="date" name="dueDate" defaultValue={r.dueDate ?? ""} className={inputCls} />
              </Field>
              <Field label="Relancer le" hint="S.O.U. vous le rappellera sur l'accueil.">
                <input type="date" name="followUpDate" defaultValue={r.followUpDate ?? ""} className={inputCls} />
              </Field>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Numéros de référence</legend>
                {refs.map((ref, i) => (
                  <div key={i} className="grid grid-cols-2 gap-2">
                    <input name="refLabel" defaultValue={ref.label} placeholder="Ex. N° CDS" className={inputCls} aria-label="Libellé de la référence" />
                    <input name="refValue" defaultValue={ref.value} placeholder="Valeur" className={inputCls} aria-label="Valeur de la référence" />
                  </div>
                ))}
              </fieldset>
              <p className="text-xs text-muted">Jamais de mots de passe ici : seulement des numéros de dossier ou de compte.</p>
              <button className={btn.primary + " w-full"}>Enregistrer</button>
            </form>
          </Card>

          <Card title="Contacts">
            <ul className="space-y-3 text-sm">
              {contacts.map((c) => (
                <li key={c.id} className="rounded-xl bg-paper p-3">
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted">{[c.role, c.organisation].filter(Boolean).join(" · ")}</div>
                  {c.phone && (
                    <a href={`tel:${c.phone}`} className="block text-lagoon-700 underline">
                      {c.phone}
                    </a>
                  )}
                  {c.email && (
                    <a href={`mailto:${c.email}`} className="block text-lagoon-700 underline">
                      {c.email}
                    </a>
                  )}
                  <form action={removeContact} className="mt-1">
                    <input type="hidden" name="requestId" value={r.id} />
                    <input type="hidden" name="contactId" value={c.id} />
                    <button className="text-xs text-loss underline">Retirer</button>
                  </form>
                </li>
              ))}
            </ul>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-semibold text-lagoon-700">+ Ajouter un contact</summary>
              <form action={addContact} className="mt-2 space-y-2">
                <input type="hidden" name="requestId" value={r.id} />
                <input name="name" required placeholder="Nom" className={inputCls} />
                <input name="organisation" placeholder="Société / banque" className={inputCls} />
                <input name="role" placeholder="Rôle" className={inputCls} />
                <input name="phone" type="tel" placeholder="Téléphone" className={inputCls} />
                <input name="email" type="email" placeholder="E-mail" className={inputCls} />
                <button className={btn.secondary + " w-full"}>Ajouter</button>
              </form>
            </details>
          </Card>

          <Card title="Documents">
            <p className="text-sm text-muted">Le coffre-fort de documents (relevés, avis d'opéré, KYC) arrive en phase 3. En attendant, notez ici où se trouve chaque document.</p>
          </Card>

          <details className="rounded-2xl border border-line bg-white p-4">
            <summary className="cursor-pointer text-sm text-loss">Supprimer cette démarche</summary>
            <form action={deleteRequest} className="mt-2">
              <input type="hidden" name="requestId" value={r.id} />
              <p className="mb-2 text-xs text-muted">La suppression reste inscrite dans le journal.</p>
              <button className={btn.danger}>Supprimer définitivement</button>
            </form>
          </details>
        </div>
      </div>
    </>
  );
}
