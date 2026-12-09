import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { loadCharter } from "@/lib/charter-data";
import { DECISION_LABEL, DECISION_STATUS_LABEL, DECISION_STATUS_TONE, canAct, canDecide, fmtWait, hoursLeft, isCoolingOver, mixText } from "@/lib/charter";
import { cancelDecision, applyRepartition } from "@/app/actions/charter";
import { DecideForm } from "@/components/charter-forms";
import { CharterReminder } from "@/components/charter-reminder";
import { SubHeader, Card, Badge, Notice, btn } from "@/components/ui";
import { fmtDate } from "@/lib/money/format";
import type { TargetMix } from "@/db/schema";

export const metadata = { title: "Décision à deux" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { household, members, user } = await requireHousehold();
  const [d] = await db.select().from(schema.decision).where(and(eq(schema.decision.id, id), eq(schema.decision.householdId, household.id)));
  if (!d) notFound();
  const ch = await loadCharter(household.id, members);
  const shownCharter = ch.versions.find((v) => v.charter.version === d.charterVersion)?.charter ?? ch.inForce;
  const isOpen = d.status === "en_attente" || d.status === "approuvee";
  const mayDecide = canDecide(d, user.id, members.length);
  const ready = canAct(d);
  const p = (d.payload ?? {}) as { from?: TargetMix | null; to?: TargetMix; instrumentId?: string; purpose?: string };

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/charte" className="text-lagoon-700 underline">← Charte du foyer</Link>
      </p>
      <SubHeader title={DECISION_LABEL[d.kind] ?? "Décision"} subtitle={d.summary} />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          <Card title={<span className="flex flex-wrap items-center gap-2">Proposition <Badge tone={DECISION_STATUS_TONE[d.status]}>{DECISION_STATUS_LABEL[d.status]}</Badge></span>}>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-semibold text-muted">Proposée par</dt>
                <dd>{d.requestedByName} le {fmtDate(d.requestedAt, true)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-muted">Pourquoi maintenant</dt>
                <dd className="whitespace-pre-line text-base">{d.reason}</dd>
              </div>
              {d.kind === "repartition" && p.to && (
                <div>
                  <dt className="font-semibold text-muted">Répartition</dt>
                  <dd>Avant : {p.from ? mixText(p.from) : "non définie"}</dd>
                  <dd>Après : <strong>{mixText(p.to)}</strong></dd>
                </div>
              )}
              {p.purpose && (
                <div>
                  <dt className="font-semibold text-muted">Pour quoi faire</dt>
                  <dd>{p.purpose}</dd>
                </div>
              )}
              {d.status !== "hors_charte" && (
                <div>
                  <dt className="font-semibold text-muted">Pause</dt>
                  <dd>{isCoolingOver(d) ? `Terminée depuis le ${fmtDate(d.earliestAt, true)}.` : `Jusqu'au ${fmtDate(d.earliestAt, true)} (possible ${fmtWait(hoursLeft(d))}).`}</dd>
                </div>
              )}
              {d.decidedAt && (
                <div>
                  <dt className="font-semibold text-muted">Réponse</dt>
                  <dd>
                    {d.decidedByName} le {fmtDate(d.decidedAt, true)}
                    {d.decisionNote && <> : « {d.decisionNote} »</>}
                  </dd>
                </div>
              )}
              {d.txnId && (
                <div>
                  <dt className="font-semibold text-muted">Opération enregistrée</dt>
                  <dd><Link href={`/portefeuille/transactions/${d.txnId}`} className="text-lagoon-700 underline">Voir la transaction</Link></dd>
                </div>
              )}
            </dl>
          </Card>

          {d.status === "en_attente" &&
            (mayDecide ? (
              <Card title="Votre réponse">
                {members.length < 2 && <p className="mb-3 text-sm text-muted">Vous êtes seul·e dans le foyer : vous répondez vous-même, mais la pause s'applique quand même.</p>}
                <DecideForm id={d.id} />
              </Card>
            ) : (
              <Notice tone="info" title="En attente de l'autre membre du foyer">
                {members.filter((m) => m.id !== d.requestedBy).map((m) => m.name).join(", ") || "L'autre membre"} doit répondre. Rien ne presse : la pause sert justement à cela.
              </Notice>
            ))}

          {d.status === "approuvee" && !ready && (
            <Notice tone="info" title="Approuvée, pause en cours">
              Vous pourrez agir {fmtWait(hoursLeft(d))}. Si l'envie est passée d'ici là, annulez simplement : ce n'est pas un échec.
            </Notice>
          )}
          {d.status === "approuvee" && ready && d.kind === "repartition" && (
            <form action={applyRepartition}>
              <input type="hidden" name="id" value={d.id} />
              <button className={btn.primary}>Appliquer la nouvelle répartition cible</button>
            </form>
          )}
          {d.status === "approuvee" && ready && d.kind !== "repartition" && (
            <Notice tone="success" title="Vous pouvez agir">
              Passez l'ordre vous-mêmes chez votre courtier ou à la banque (S.O.U. ne le fait jamais), puis{" "}
              <Link href={`/portefeuille/transactions/nouvelle?decision=${d.id}`} className="font-semibold underline">enregistrez l'opération ici</Link>.
              Pensez aux frais de vente et, à l'étranger, au taux de change.
            </Notice>
          )}
          {isOpen && (
            <form action={cancelDecision}>
              <input type="hidden" name="id" value={d.id} />
              <button className={btn.ghost}>Annuler la proposition</button>
            </form>
          )}
        </div>
        <div>{shownCharter ? <CharterReminder charter={shownCharter} /> : <Notice tone="warn">Pas de charte signée au moment de la proposition.</Notice>}</div>
      </div>
    </>
  );
}
