import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { loadCharter, loadDecisions } from "@/lib/charter-data";
import { DECISION_KINDS, DECISION_LABEL, DECISION_SHORT, DECISION_STATUS_LABEL, DECISION_STATUS_TONE, canAct, fmtWait, hoursLeft } from "@/lib/charter";
import { signCharter } from "@/app/actions/charter";
import { CharterForm } from "@/components/charter-forms";
import { PageHeader, Card, Badge, Notice, EmptyState, btn } from "@/components/ui";
import { fmtDate } from "@/lib/money/format";

export const metadata = { title: "Charte du foyer" };

export default async function Page({ searchParams }: { searchParams: Promise<{ version?: string }> }) {
  const sp = await searchParams;
  const { household, members, user } = await requireHousehold();
  const [ch, decisions] = await Promise.all([loadCharter(household.id, members), loadDecisions(household.id)]);
  const { inForce, latest, pendingVersion, missing } = ch;
  const shown = ch.versions.find((v) => String(v.charter.version) === sp.version) ?? ch.versions.find((v) => v.charter.id === inForce?.id) ?? ch.versions[0];
  const c = shown?.charter;
  const iMustSign = pendingVersion && missing.some((m) => m.id === user.id);
  const open = decisions.filter((d) => d.status === "en_attente" || d.status === "approuvee");
  const past = decisions.filter((d) => !open.includes(d));

  return (
    <>
      <PageHeader
        title="Charte du foyer"
        subtitle="Ce que nous avons décidé ensemble, à froid : pourquoi nous investissons, pour combien de temps, et quelles décisions demandent nos deux accords. On la relit avant toute vente."
      />

      {members.length < 2 && (
        <div className="mb-4">
          <Notice tone="info" title="Seul·e dans le foyer pour l'instant">
            Invitez l'autre membre depuis les <Link href="/reglages" className="underline">Réglages</Link>. En attendant, la charte s'applique avec votre seule signature, et la pause avant d'agir reste en place.
          </Notice>
        </div>
      )}

      {pendingVersion && (
        <div className="mb-4">
          <Notice tone="warn" title={`Version ${pendingVersion.version} en attente de signature`}>
            Proposée par {pendingVersion.createdByName ?? "un membre"} le {fmtDate(pendingVersion.createdAt)}. Manque : {missing.map((m) => m.name).join(", ")}.
            {inForce ? ` En attendant, la version ${inForce.version} reste en vigueur.` : " Aucune version n'est encore en vigueur."}
            {iMustSign && (
              <form action={signCharter} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="charterId" value={pendingVersion.id} />
                <Link href={`/charte?version=${pendingVersion.version}`} className={btn.secondary}>Lire la version {pendingVersion.version}</Link>
                <button className={btn.primary}>✍️ Je signe la version {pendingVersion.version}</button>
              </form>
            )}
          </Notice>
        </div>
      )}

      {!c ? (
        <Card>
          <EmptyState title="Votre charte n'est pas encore écrite">
            Prenez vingt minutes à deux, un jour calme. Ce que vous écrivez ici servira de rappel le jour où les marchés baissent : c'est là qu'elle est utile.
          </EmptyState>
          <div className="mt-4">
            <CharterForm submitLabel="Écrire et signer la charte" />
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Card
            title={
              <span className="flex flex-wrap items-center gap-2">
                Version {c.version}
                {c.id === inForce?.id ? <Badge tone="green">En vigueur</Badge> : c.id === pendingVersion?.id ? <Badge tone="amber">À signer</Badge> : <Badge>Ancienne version</Badge>}
              </span>
            }
          >
            <dl className="space-y-4">
              <div>
                <dt className="text-sm font-semibold text-muted">Pourquoi nous investissons</dt>
                <dd className="whitespace-pre-line text-lg">{c.why}</dd>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-sm font-semibold text-muted">Horizon</dt>
                  <dd className="text-lg">{c.horizonYears} ans</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-muted">Baisse acceptée sans vendre</dt>
                  <dd className="text-lg">{c.maxDropPct} %</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-muted">Pause avant d'agir</dt>
                  <dd className="text-lg">{c.coolingHours < 168 ? `${c.coolingHours} h` : "7 jours"}</dd>
                </div>
              </div>
              {c.emergencyRule && (
                <div>
                  <dt className="text-sm font-semibold text-muted">En cas d'urgence</dt>
                  <dd className="whitespace-pre-line">{c.emergencyRule}</dd>
                </div>
              )}
              {(c.rules ?? []).length > 0 && (
                <div>
                  <dt className="text-sm font-semibold text-muted">Nos règles</dt>
                  <dd>
                    <ul className="list-disc space-y-1 pl-5">
                      {(c.rules ?? []).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-sm font-semibold text-muted">Demandent nos deux accords</dt>
                <dd className="flex flex-wrap gap-2 pt-1">
                  {(c.needsBoth ?? []).length ? (c.needsBoth ?? []).map((k) => <Badge key={k} tone="teal">{DECISION_LABEL[k]}</Badge>) : <span>Aucune décision (déconseillé).</span>}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-muted">Signatures</dt>
                <dd className="text-sm">
                  {shown.signatures.map((s) => `${s.userName} (${fmtDate(s.signedAt)})`).join(" · ") || "Aucune"}
                </dd>
              </div>
            </dl>
            {ch.versions.length > 1 && (
              <p className="mt-4 text-sm">
                Versions :{" "}
                {ch.versions.map((v) => (
                  <Link key={v.charter.id} href={`/charte?version=${v.charter.version}`} className="mr-2 text-lagoon-700 underline">
                    v{v.charter.version}
                  </Link>
                ))}
              </p>
            )}
          </Card>

          <div className="space-y-4">
            <Card title="Proposer une décision à deux">
              <p className="mb-3 text-sm text-muted">L'autre membre du foyer reçoit la proposition dans S.O.U. Même approuvée, elle ne peut être réalisée qu'après la pause.</p>
              <div className="flex flex-col gap-2">
                {DECISION_KINDS.map((k) => (
                  <Link key={k.key} href={`/charte/decisions/nouvelle?type=${k.key}`} className={btn.secondary}>
                    {k.label}
                  </Link>
                ))}
              </div>
            </Card>
            <Card title="Modifier la charte">
              <details>
                <summary className="cursor-pointer font-semibold text-lagoon-700">Proposer une nouvelle version</summary>
                <p className="my-2 text-sm text-muted">L'ancienne version reste en vigueur jusqu'à ce que vous ayez signé la nouvelle tous les deux. Rien n'est effacé.</p>
                <CharterForm initial={latest ?? undefined} submitLabel="Proposer et signer cette version" />
              </details>
            </Card>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title={`Décisions en cours (${open.length})`}>
          {open.length === 0 ? (
            <p className="text-sm text-muted">Rien en cours. C'est souvent bon signe.</p>
          ) : (
            <DecisionList items={open} />
          )}
        </Card>
        <Card title="Historique des décisions">
          {past.length === 0 ? <p className="text-sm text-muted">Aucune décision passée.</p> : <DecisionList items={past.slice(0, 20)} />}
          <p className="mt-3 text-sm">
            <Link href="/journal?type=decision" className="text-lagoon-700 underline">Tout voir dans le journal</Link>
          </p>
        </Card>
      </div>
    </>
  );
}

function DecisionList({ items }: { items: Awaited<ReturnType<typeof loadDecisions>> }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((d) => (
        <li key={d.id} className="py-3">
          <Link href={`/charte/decisions/${d.id}`} className="block hover:underline">
            <span className="mr-2 text-xs font-semibold uppercase text-muted">{DECISION_SHORT[d.kind]}</span>
            {d.summary}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
            <Badge tone={DECISION_STATUS_TONE[d.status]}>{DECISION_STATUS_LABEL[d.status]}</Badge>
            <span>par {d.requestedByName} le {fmtDate(d.requestedAt)}</span>
            {(d.status === "en_attente" || d.status === "approuvee") && !canAct(d) && <span>· pause : possible {fmtWait(hoursLeft(d))}</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}
