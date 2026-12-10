import Link from "next/link";
import Decimal from "decimal.js";
import { and, eq, inArray, asc, desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { loadPortfolio, daysSince } from "@/lib/data";
import { syncMilestones } from "@/lib/milestones";
import { allocation, driftFromTarget, trailing12mIncome } from "@/lib/money/portfolio";
import { fmtMoney, fmtDate } from "@/lib/money/format";
import { Card, PageHeader, Stat, Delta, ButtonLink, Notice, Badge, Term, Disclaimer, EmptyState } from "@/components/ui";
import { MILESTONES, EVERYDAY, MIX_LABELS } from "@/content/onboarding";
import { OPEN_STATUSES, STATUS_LABEL, STATUS_TONE } from "@/content/labels";
import { Coin } from "@/components/logo";
import { NEWS_CATEGORY } from "@/content/news";
import type { TargetMix } from "@/db/schema";
import { loadCharter, loadDecisions } from "@/lib/charter-data";
import { DECISION_STATUS_LABEL, canDecide } from "@/lib/charter";
import { checklistProgress } from "@/lib/plan-data";
import { monthKey, monthLabel } from "@/lib/money/plan";
import { ProgressBar } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const ctx = await requireHousehold();
  const { household: h } = ctx;
  const p = await loadPortfolio(h.id);
  const { reached, fresh } = await syncMilestones(h, p, ctx.actor);
  const r = p.result;
  const today = new Date().toISOString().slice(0, 10);

  const news = await db
    .select()
    .from(schema.newsItem)
    .where(eq(schema.newsItem.householdId, h.id))
    .orderBy(desc(schema.newsItem.pinned), desc(sql`coalesce(${schema.newsItem.publishedOn}, ${schema.newsItem.createdAt}::date)`))
    .limit(3);
  const [charter, openDecisions] = await Promise.all([loadCharter(h.id, ctx.members), loadDecisions(h.id, { open: true })]);
  const thisMonth = monthKey();
  const progress = await checklistProgress(h.id, thisMonth);
  const toAnswer = openDecisions.filter((d) => canDecide(d, ctx.user.id, ctx.members.length));
  const iMustSign = charter.pendingVersion && charter.missing.some((m) => m.id === ctx.user.id);
  const openReqs = await db
    .select()
    .from(schema.request)
    .where(and(eq(schema.request.householdId, h.id), inArray(schema.request.status, OPEN_STATUSES)))
    .orderBy(asc(schema.request.updatedAt));
  const steps = openReqs.length
    ? await db.select().from(schema.requestStep).where(inArray(schema.requestStep.requestId, openReqs.map((x) => x.id))).orderBy(asc(schema.requestStep.position))
    : [];
  const nextStep = (rid: string) => steps.find((s) => s.requestId === rid && !s.doneAt);
  const followUps = openReqs.filter((x) => (x.followUpDate && x.followUpDate <= today) || (x.dueDate && x.dueDate <= addDays(today, 7)));

  const held = r?.holdings.filter((x) => x.quantity.gt(0)) ?? [];
  const stale = held.filter((x) => !x.priceDate || daysSince(x.priceDate) > h.stalePriceDays);
  const t12 = r ? trailing12mIncome(r.income, today) : new Decimal(0);
  const monthlyIncome = t12.div(12);
  const drift =
    r && h.targetMix && held.length ? driftFromTarget(allocation(r.holdings, p.instMap, "route"), h.targetMix as TargetMix, h.driftAlertPts) : null;
  const firstName = ctx.user.name.split(" ")[0];
  const lastMilestone = [...MILESTONES].reverse().find((m) => reached.has(m.key));
  const nextMilestone = MILESTONES.find((m) => !reached.has(m.key));
  const everyday = [...EVERYDAY].reverse().find((e) => monthlyIncome.gte(e.mur));

  return (
    <>
      <PageHeader
        title="Bonjour les futurs opulents (un peu) 👋"
        subtitle={`Content de vous voir, ${firstName}. Voici où on en est, ce qui arrive, et ce qu'il y a à faire.`}
      />

      {fresh.includes("un_peu") && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-coin-300 bg-coin-100 p-4">
          <Coin size={40} className="coin-drop" />
          <div>
            <div className="font-semibold">Premier dividende ! Vous êtes officiellement… un peu opulents.</div>
            <div className="text-sm text-muted">Nouveau jalon débloqué.</div>
          </div>
        </div>
      )}

      {!h.onboardedAt && (
        <div className="mb-4">
          <Notice tone="info" title="Commençons par faire connaissance">
            Un petit questionnaire de 3 minutes pour définir votre profil, votre objectif et vérifier votre fonds d'urgence.{" "}
            <Link href="/bienvenue" className="font-semibold underline">
              C'est parti →
            </Link>
          </Notice>
        </div>
      )}

      {p.error && (
        <div className="mb-4">
          <Notice tone="serious" title="Un calcul est bloqué">
            {p.error} — corrigez la transaction dans le{" "}
            <Link href="/portefeuille/transactions" className="underline">
              Portefeuille
            </Link>
            .
          </Notice>
        </div>
      )}

      {/* Household charter */}
      {!charter.latest ? (
        <div className="mb-4">
          <Notice tone="info" title="✍️ Écrivez votre charte du foyer">
            Vingt minutes à deux, un jour calme : pourquoi vous investissez, votre horizon, la baisse que vous acceptez sans vendre.{" "}
            <Link href="/charte" className="font-semibold underline">Écrire la charte</Link>
          </Notice>
        </div>
      ) : (toAnswer.length > 0 || iMustSign || openDecisions.length > 0) && (
        <div className="mb-4">
          <Notice tone={toAnswer.length || iMustSign ? "warn" : "info"} title="✍️ Décisions à deux">
            <ul className="space-y-1">
              {iMustSign && (
                <li>
                  <Link href="/charte" className="font-semibold underline">Signer la version {charter.pendingVersion!.version} de la charte</Link>
                </li>
              )}
              {openDecisions.map((d) => (
                <li key={d.id}>
                  <Link href={`/charte/decisions/${d.id}`} className="underline">{d.summary}</Link> — {toAnswer.includes(d) ? "à vous de répondre" : DECISION_STATUS_LABEL[d.status].toLowerCase()}
                </li>
              ))}
            </ul>
          </Notice>
        </div>
      )}

      {/* Plan du mois */}
      <Link href="/plan" className="mb-4 block rounded-2xl border border-line bg-white p-4 hover:bg-lagoon-50">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-semibold">🗓️ Plan de {monthLabel(thisMonth)}</span>
          <span className="text-sm text-muted">
            {progress.done}/{progress.total} fait{progress.done > 1 ? "s" : ""}
            {!progress.planValidated && " · plan à valider"}
          </span>
        </div>
        <div className="mt-2">
          <ProgressBar value={progress.done} max={progress.total} label={`Check-list : ${progress.done} sur ${progress.total}`} />
        </div>
      </Link>

      {/* Where are we */}
      <Card className="mb-4">
        {r && (r.contributionsMur.gt(0) || held.length) ? (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            <Stat label="Valeur totale" value={fmtMoney(r.totalValueMur)} hint={`dont ${fmtMoney(r.cashMur)} de liquidités`} />
            <Stat label="Nous avons apporté" value={fmtMoney(r.contributionsMur)} hint="Dépôts + achats payés depuis la banque" />
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted">Gain / perte total</div>
              <div className="mt-1 text-xl">
                <Delta value={r.totalGainMur} pct={r.contributionsMur.gt(0) ? r.totalGainMur.div(r.contributionsMur).mul(100) : null} />
              </div>
              <div className="mt-0.5 text-xs text-muted">Revenus et frais compris</div>
            </div>
            <Stat
              label={<Term slug="dividende">Revenus 12 mois</Term>}
              value={fmtMoney(t12)}
              hint={`soit ${fmtMoney(monthlyIncome)} / mois`}
            />
          </div>
        ) : (
          <EmptyState title="Rien d'investi pour l'instant" action={<ButtonLink href="/parcours">Voir les parcours</ButtonLink>}>
            Chaque grande fortune a commencé par un sou. Choisissez un parcours pour démarrer, puis enregistrez votre premier achat.
          </EmptyState>
        )}
        {r && r.totalGainMur.lt(0) && (
          <p className="mt-4 rounded-xl bg-lagoon-50 p-3 text-sm text-lagoon-900">
            Le marché fait la tête en ce moment. On respire : on est là pour le long terme.
            {charter.inForce && ` Notre charte : nous acceptons jusqu'à ${charter.inForce.maxDropPct} % de baisse sans vendre, sur ${charter.inForce.horizonYears} ans.`}{" "}
            <Link href="/apprendre/psychologie" className="underline">
              Pourquoi ne pas paniquer
            </Link>
          </p>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* What do I need to do */}
        <Card title="À faire" className="lg:col-span-2" action={<Link href="/demarches" className="text-sm font-semibold text-lagoon-700 underline">Toutes les démarches</Link>}>
          <ul className="space-y-3">
            {followUps.map((x) => (
              <li key={"f" + x.id}>
                <Notice tone="warn">
                  <Link href={`/demarches/${x.id}`} className="font-semibold underline">
                    {x.title}
                  </Link>{" "}
                  — {x.followUpDate && x.followUpDate <= today ? `relance prévue le ${fmtDate(x.followUpDate)}` : `échéance le ${fmtDate(x.dueDate)}`}.
                </Notice>
              </li>
            ))}
            {openReqs.slice(0, 5).map((x) => {
              const ns = nextStep(x.id);
              return (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
                  <div className="min-w-0">
                    <Link href={`/demarches/${x.id}`} className="font-medium hover:underline">
                      {x.title}
                    </Link>
                    <div className="text-sm text-muted">{ns ? `Prochaine étape : ${ns.title}` : "Toutes les étapes sont cochées"}</div>
                  </div>
                  <Badge tone={STATUS_TONE[x.status]}>{STATUS_LABEL[x.status]}</Badge>
                </li>
              );
            })}
            {stale.length > 0 && (
              <li>
                <Notice tone="warn">
                  {stale.length} cours datent de plus de {h.stalePriceDays} jours.{" "}
                  <Link href="/cours" className="font-semibold underline">
                    Mettre à jour
                  </Link>
                </Notice>
              </li>
            )}
            {drift?.needsRebalancing && (
              <li>
                <Notice tone="info" title="Petit rééquilibrage ?">
                  Votre répartition s'éloigne de la cible de plus de {h.driftAlertPts} points (
                  {drift.rows
                    .filter((x) => x.alert)
                    .map((x) => `${MIX_LABELS[x.key]} ${x.drift.gt(0) ? "+" : ""}${x.drift.toFixed(0)} pts`)
                    .join(", ")}
                  ). Le plus simple : orienter les prochains versements vers ce qui est en dessous.{" "}
                  <Link href="/portefeuille/repartition" className="underline">
                    Voir la répartition
                  </Link>
                </Notice>
              </li>
            )}
            {openReqs.length === 0 && followUps.length === 0 && (
              <li className="text-sm text-muted">
                Rien d'urgent. Petit rappel : vos {fmtMoney(h.monthlyContribution)} du mois ont hâte de travailler.{" "}
                <Link href="/parcours" className="underline">
                  Démarrer un parcours
                </Link>
              </li>
            )}
          </ul>
        </Card>

        {/* What's next */}
        <Card title="Notre opulence">
          <div className="flex items-center gap-3">
            <Coin size={36} />
            <div>
              <div className="text-xs uppercase tracking-wide text-muted">Niveau actuel</div>
              <div className="font-semibold">{lastMilestone?.label ?? "Pas encore opulents (même un peu)"}</div>
            </div>
          </div>
          {nextMilestone && (
            <p className="mt-3 text-sm text-muted">
              Prochain jalon : <strong className="text-ink">{nextMilestone.label}</strong> — {nextMilestone.desc}
            </p>
          )}
          <p className="mt-3 text-sm">
            {everyday ? (
              <>
                Nos revenus paient déjà{" "}
                <strong>
                  {monthlyIncome.div(everyday.mur).floor().toString()} {monthlyIncome.div(everyday.mur).floor().gt(1) ? everyday.plural : everyday.label}
                </strong>{" "}
                par mois {everyday.emoji}
              </>
            ) : (
              <>Nos revenus ne paient pas encore un samoussa par mois 🥟 — patience, sou après sou.</>
            )}
          </p>
          <ul className="mt-4 space-y-1.5">
            {MILESTONES.map((m) => (
              <li key={m.key} className="flex items-center gap-2 text-sm">
                <span aria-hidden="true">{reached.has(m.key) ? "🪙" : "○"}</span>
                <span className={reached.has(m.key) ? "font-medium" : "text-muted"}>{m.label}</span>
                <span className="sr-only">{reached.has(m.key) ? "atteint" : "pas encore atteint"}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-4" title="📰 À la une" action={<Link href="/actualites" className="text-sm font-semibold text-lagoon-700 underline">Toutes les actualités</Link>}>
        {news.length === 0 ? (
          <p className="text-sm text-muted">
            Rien d&apos;enregistré. Gardez ici les communiqués et articles sur les sociétés et fonds que vous détenez —{" "}
            <Link href="/actualites" className="underline">voir où les suivre</Link>.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-3">
            {news.map((n) => (
              <li key={n.id} className="rounded-xl border border-line bg-white p-3">
                <div className="text-xs text-muted">{n.pinned && "📌 "}{fmtDate(n.publishedOn ?? n.createdAt)} · {NEWS_CATEGORY[n.category]?.label}</div>
                <div className="mt-0.5 text-sm font-medium leading-snug">
                  {n.url ? <a href={n.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{n.title}</a> : n.title}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mt-6">
        <Disclaimer />
      </div>
    </>
  );
}

function addDays(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
