import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { loadPortfolio } from "@/lib/data";
import { allocation, driftFromTarget } from "@/lib/money/portfolio";
import { fmtMoney, fmtPct } from "@/lib/money/format";
import { SubHeader, Card, Bar, EmptyState, Notice, Term } from "@/components/ui";
import { MIX_LABELS } from "@/content/onboarding";
import { ROUTE_LABELS, type Route } from "@/content/parcours";
import { KIND_LABEL, RISK_LABEL } from "@/content/labels";
import type { TargetMix } from "@/db/schema";

export const metadata = { title: "Répartition" };

export default async function Page() {
  const { household: h } = await requireHousehold();
  const p = await loadPortfolio(h.id);
  const r = p.result;
  if (!r || !r.holdings.some((x) => x.quantity.gt(0))) {
    return (
      <>
        <SubHeader title="Répartition" />
        <EmptyState title="Rien à répartir pour l'instant">La répartition apparaîtra dès votre premier placement.</EmptyState>
      </>
    );
  }
  const byRoute = allocation(r.holdings, p.instMap, "route");
  const byKind = allocation(r.holdings, p.instMap, "kind");
  const byRisk = allocation(r.holdings, p.instMap, "risk");
  const target = h.targetMix as TargetMix | null;
  const drift = target ? driftFromTarget(byRoute, target, h.driftAlertPts) : null;
  const under = drift?.rows.filter((x) => x.drift.lt(0)).sort((a, b) => a.drift.cmp(b.drift))[0];

  return (
    <>
      <SubHeader title="Répartition" subtitle={<>Comment notre argent est réparti, comparé à notre cible. La <Term slug="diversification">diversification</Term> limite les mauvaises surprises.</>} />
      {drift && (
        <Card className="mb-4" title="Réel vs cible (par parcours)">
          <div className="space-y-4">
            {drift.rows.map((x) => (
              <div key={x.key}>
                <Bar
                  label={<>{MIX_LABELS[x.key]} {x.alert && <span className="text-xs font-semibold text-warn">· écart {x.drift.gt(0) ? "+" : ""}{x.drift.toFixed(0)} pts</span>}</>}
                  value={x.actual.toNumber()}
                  max={100}
                  marker={x.target}
                  display={`${fmtPct(x.actual, 0)} (cible ${x.target} %)`}
                  tone={x.alert ? "coin" : "lagoon"}
                />
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Le trait noir marque la cible. Seuil d'alerte : {h.driftAlertPts} points (modifiable dans les Réglages).</p>
          {drift.needsRebalancing && under && (
            <div className="mt-3">
              <Notice tone="info" title="🧭 Rééquilibrage en douceur">
                Avec de petits montants, inutile de vendre : orientez simplement vos prochains versements vers <strong>{MIX_LABELS[under.key]}</strong> (actuellement{" "}
                {fmtPct(under.actual, 0)} pour une cible de {under.target} %) jusqu'à vous rapprocher de la cible.
              </Notice>
            </div>
          )}
        </Card>
      )}
      {!target && (
        <div className="mb-4">
          <Notice tone="info">
            Pas encore de répartition cible. <Link href="/bienvenue" className="underline">Faites le questionnaire Bienvenue</Link> pour en définir une.
          </Notice>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Par parcours">
          <div className="space-y-3">
            {byRoute.map((x) => (
              <Bar key={x.key} label={ROUTE_LABELS[x.key as Route] ?? x.key} value={x.pct.toNumber()} max={100} display={`${fmtPct(x.pct, 0)} · ${fmtMoney(x.value)}`} />
            ))}
          </div>
        </Card>
        <Card title="Par type de placement">
          <div className="space-y-3">
            {byKind.map((x) => (
              <Bar key={x.key} label={KIND_LABEL[x.key] ?? x.key} value={x.pct.toNumber()} max={100} display={`${fmtPct(x.pct, 0)} · ${fmtMoney(x.value)}`} />
            ))}
          </div>
        </Card>
        <Card title="Par niveau de risque">
          <div className="space-y-3">
            {byRisk.sort((a, b) => a.key.localeCompare(b.key)).map((x) => (
              <Bar key={x.key} label={RISK_LABEL[x.key] ?? x.key} value={x.pct.toNumber()} max={100} display={`${fmtPct(x.pct, 0)} · ${fmtMoney(x.value)}`} tone={Number(x.key) >= 4 ? "coin" : "lagoon"} />
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
