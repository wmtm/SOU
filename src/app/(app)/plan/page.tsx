import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { loadPlan } from "@/lib/plan-data";
import { isMonthKey, monthKey, monthLabel, shiftMonth, PLAN_KEYS, type PlanKey } from "@/lib/money/plan";
import { toggleCheck } from "@/app/actions/plan";
import { PlanForm, MinimumsForm } from "@/components/plan-forms";
import { PageHeader, Card, Notice, ProgressBar, Badge, FactRef, Disclaimer, btn } from "@/components/ui";
import { fmtDate, fmtMoney } from "@/lib/money/format";
import type { TargetMix } from "@/db/schema";

export const metadata = { title: "Plan du mois" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  const sp = await searchParams;
  const now = monthKey();
  const month = isMonthKey(sp.mois) && sp.mois <= shiftMonth(now, 1) ? sp.mois : now;
  const ctx = await requireHousehold();
  const h = ctx.household;
  const d = await loadPlan(ctx, month);
  const target = h.targetMix as TargetMix | null;
  const plan = d.plan;
  const defaultPots = Object.fromEntries(
    PLAN_KEYS.map((k) => [k, plan ? (plan.lines.find((l) => l.key === k)?.potBefore ?? "0") : (d.carried?.[k].toFixed(0) ?? "0")]),
  ) as Record<PlanKey, string>;
  const minimums = Object.fromEntries(PLAN_KEYS.map((k) => [k, d.minimums[k]])) as Record<PlanKey, (typeof d.minimums)[PlanKey]>;
  const factIds = [...new Set(PLAN_KEYS.flatMap((k) => d.minimums[k].factIds))];

  return (
    <>
      <PageHeader
        title={`Plan du mois — ${monthLabel(month)}`}
        subtitle="Dix minutes par mois, à deux : où va notre versement, ce qu'on met de côté pour limiter les frais, et la petite liste de ce qu'il reste à faire."
      >
        <div className="flex gap-2">
          <Link href={`/plan?mois=${shiftMonth(month, -1)}`} className={btn.secondary} aria-label="Mois précédent">←</Link>
          {month !== now && <Link href="/plan" className={btn.secondary}>Ce mois</Link>}
          {month < shiftMonth(now, 1) && <Link href={`/plan?mois=${shiftMonth(month, 1)}`} className={btn.secondary} aria-label="Mois suivant">→</Link>}
        </div>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card className="min-w-0" title={<span id="plan">Le plan</span>}>
          {plan && (
            <p className="mb-3 text-sm">
              <Badge tone="green">Validé</Badge> par {plan.validatedByName} le {fmtDate(plan.validatedAt, true)} ({fmtMoney(plan.amount, "MUR", 0)}).
              {plan.note && <> Note : « {plan.note} »</>}
            </p>
          )}
          {!plan && d.previous && (
            <p className="mb-3 text-sm text-muted">
              Les montants « déjà de côté » reprennent le plan de {monthLabel(d.previous.month)}. Corrigez-les si la réalité est différente.
            </p>
          )}
          {!target ? (
            <Notice tone="info" title="Il manque votre répartition cible">
              Le plan partage votre versement selon votre répartition cible. <Link href="/bienvenue" className="underline">Faites le questionnaire Bienvenue</Link> d'abord.
            </Notice>
          ) : (
            <PlanForm
              month={month}
              defaultAmount={plan ? String(Number(plan.amount)) : String(Number(h.monthlyContribution))}
              defaultPots={defaultPots}
              current={d.current}
              target={target}
              minimums={minimums}
              validated={Boolean(plan)}
              defaultNote={plan?.note ?? ""}
            />
          )}
          {d.usdFallback && (
            <p className="mt-3 text-xs text-muted">
              Aucun taux USD saisi : les frais en dollars sont convertis au taux douanier MRA <FactRef id="mra-customs-usd" inline />.{" "}
              <Link href="/cours" className="underline">Saisir le taux du jour</Link>
            </p>
          )}
        </Card>

        <Card className="min-w-0" title={`Check-list du mois (${d.doneCount}/${d.items.length})`}>
          <ProgressBar value={d.doneCount} max={d.items.length} label={`${d.doneCount} sur ${d.items.length} faits`} />
          <ul className="mt-3 divide-y divide-line">
            {d.items.map((it) => (
              <li key={it.key} className="flex items-start gap-3 py-3">
                <form action={toggleCheck} className="pt-0.5">
                  <input type="hidden" name="month" value={month} />
                  <input type="hidden" name="item" value={it.key} />
                  <input type="hidden" name="done" value={it.tick ? "0" : "1"} />
                  <button
                    className={
                      "flex h-11 w-11 items-center justify-center rounded-xl border text-lg " +
                      (it.done ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-line bg-white text-transparent hover:text-muted")
                    }
                    aria-label={it.tick ? `Décocher : ${it.label}` : `Cocher : ${it.label}`}
                    aria-pressed={it.done}
                    disabled={it.autoDone && !it.tick}
                    title={it.autoDone && !it.tick ? "Détecté automatiquement" : undefined}
                  >
                    ✓
                  </button>
                </form>
                <div className="min-w-0">
                  <div className={"font-medium " + (it.done ? "text-muted line-through decoration-1" : "")}>
                    {it.href ? <Link href={it.href} className="hover:underline">{it.label}</Link> : it.label}
                  </div>
                  <div className="text-xs text-muted">{it.help}</div>
                  {(it.tick || it.hint) && (
                    <div className="mt-1 text-xs">
                      {it.tick ? `Coché par ${it.tick.doneByName} le ${fmtDate(it.tick.doneAt)}` : it.autoDone ? `✓ ${it.hint}` : <span className="text-amber-800">{it.hint}</span>}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {d.doneCount === d.items.length && <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Mois bouclé. Un peu plus opulents, sou après sou. 🪙</p>}
        </Card>
      </div>

      <Card className="mt-4" title="Nos minimums d'achat par route">
        <p className="mb-3 text-sm text-muted">
          Sous ce montant, le plan propose de mettre de côté plutôt que d'acheter. Par défaut, c'est le montant à partir duquel les frais restent sous votre seuil d'alerte de {Number(h.feeAlertPct)} %
          (modifiable dans les <Link href="/reglages" className="underline">Réglages</Link>), calculé avec les barèmes du{" "}
          <Link href="/portefeuille/frais" className="underline">calculateur de frais</Link>. Votre courtier peut avoir ses propres minimums : ils priment.
        </p>
        <ul className="mb-4 space-y-1 text-sm">
          {PLAN_KEYS.map((k) => {
            const m = d.minimums[k];
            return (
              <li key={k}>
                <strong>{{ gov: "Titres d'État", funds: "Fonds", local: "Actions locales", global: "International" }[k]}</strong> :{" "}
                {m.value ? fmtMoney(m.value, "MUR", 0) : "pas de minimum"} — {m.explain} {m.toVerify && m.source !== "vous" && <Badge tone="amber">à vérifier</Badge>}
              </li>
            );
          })}
        </ul>
        <details>
          <summary className="cursor-pointer font-semibold text-lagoon-700">Mettre nos propres minimums</summary>
          <div className="mt-3">
            <MinimumsForm minimums={minimums} />
          </div>
        </details>
        <div className="mt-3 text-xs text-muted">
          Sources des barèmes :
          <ul className="mt-1 space-y-1">
            {factIds.map((id) => (
              <li key={id}><FactRef id={id} inline /></li>
            ))}
          </ul>
        </div>
      </Card>

      <div className="mt-4">
        <Disclaimer compact />
      </div>
    </>
  );
}
