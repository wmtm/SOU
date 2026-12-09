import { requireHousehold } from "@/lib/session";
import { loadPortfolio } from "@/lib/data";
import { fmtMoney, fmtPct } from "@/lib/money/format";
import { SubHeader, Card, Stat, Term } from "@/components/ui";
import { FeeCalculator } from "@/components/fee-calculator";
import { FACTS_BY_ID } from "@/content/facts";
import { FEE_PRESETS } from "@/content/fee-presets";
import Decimal from "decimal.js";
import Link from "next/link";
import { Badge, FactRef } from "@/components/ui";
import { HOSTING_OPTIONS } from "@/content/hosting";
import { hostingShare } from "@/lib/money/hosting";

/** Fallback when no USD rate was entered: MRA customs rate, see fact "mra-customs-usd". */
const MRA_USD_FALLBACK = "47.8163";

export const metadata = { title: "Frais" };

export default async function Page() {
  const { household: h } = await requireHousehold();
  const p = await loadPortfolio(h.id);
  const r = p.result;
  const usdFromUs = Boolean(p.fx.USD);
  const usdRate = usdFromUs ? String(p.fx.USD.rate) : MRA_USD_FALLBACK;
  const usd = Number(usdRate);
  const myHosting = h.hostingCostUsd == null ? null : hostingShare(h.hostingCostUsd, usdRate, h.monthlyContribution);
  const factLinks = Object.fromEntries(
    FEE_PRESETS.flatMap((x) => x.factIds).map((id) => [id, { name: FACTS_BY_ID[id].sourceName, url: FACTS_BY_ID[id].sourceUrl, status: FACTS_BY_ID[id].status }]),
  );
  const byInstrument = r ? r.holdings.filter((x) => x.feesMur.gt(0)).sort((a, b) => b.feesMur.cmp(a.feesMur)) : [];
  return (
    <>
      <SubHeader title="Frais" subtitle="Avec environ Rs 2 000 par mois, les frais fixes peuvent manger une grosse part de chaque versement. Ici, on les regarde en face." />
      <Card className="mb-4">
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
          <Stat label="Frais payés au total" value={fmtMoney(r?.feesMur ?? new Decimal(0))} />
          <Stat label="En % de nos apports" value={fmtPct(r?.feesPctOfContrib ?? null, 2)} hint={`Seuil d'alerte par achat : ${Number(h.feeAlertPct)} %`} />
          <Stat label={<Term slug="frais-gestion">Frais de gestion des fonds</Term>} value="Non inclus" hint="Prélevés dans la valeur des parts : regardez la fiche du fonds" />
        </div>
        {byInstrument.length > 0 && (
          <ul className="mt-4 divide-y divide-line border-t border-line text-sm">
            {byInstrument.map((x) => (
              <li key={x.instrumentId} className="flex justify-between py-2">
                <span>{p.instMap[x.instrumentId]?.name}</span>
                <span className="num">{fmtMoney(x.feesMur)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="mb-4" title="🖥️ Et S.O.U. lui-même, combien coûte-t-il ?">
        <p className="mb-3 text-sm text-muted">
          L&apos;hébergement de l&apos;application est aussi un frais. Avec {fmtMoney(h.monthlyContribution)} investies par mois, il mérite d&apos;être regardé en face.
        </p>
        {myHosting ? (
          <div className="mb-4 grid grid-cols-2 gap-5 md:grid-cols-3">
            <Stat label="Notre hébergement" value={`${fmtMoney(myHosting.mur)} / mois`} hint={`${Number(h.hostingCostUsd)} USD`} />
            <Stat label="En % de notre versement" value={fmtPct(myHosting.pct, 1)} />
            <Stat label="Sur un an" value={fmtMoney(myHosting.yearlyMur)} />
          </div>
        ) : (
          <p className="mb-4 text-sm">
            Indiquez votre facture mensuelle dans <Link href="/reglages" className="text-lagoon-700 underline">Réglages</Link> pour la voir ici.
          </p>
        )}
        <ul className="grid gap-3 lg:grid-cols-3">
          {HOSTING_OPTIONS.map((o) => {
            const share = hostingShare(o.monthlyUsd, usdRate, h.monthlyContribution);
            return (
              <li key={o.id} className={"rounded-xl border bg-white p-3 text-sm " + (o.recommended ? "border-lagoon-500" : "border-line")}>
                <div className="mb-1 flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold">{o.title}</span>
                  {o.recommended && <Badge tone="teal">recommandé</Badge>}
                </div>
                <div className="num text-lg font-semibold">
                  {o.monthlyUsd} USD <span className="text-sm font-normal text-muted">≈ {fmtMoney(share.mur)} / mois · {fmtPct(share.pct, 1)} du versement</span>
                </div>
                <ul className="mt-2 space-y-0.5">
                  {o.pros.map((x) => <li key={x}>✓ {x}</li>)}
                  {o.cons.map((x) => <li key={x} className="text-muted">– {x}</li>)}
                </ul>
                <div className="mt-2 flex flex-wrap gap-2">
                  {o.factIds.map((id) => <FactRef key={id} id={id} />)}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted">
          Conversion à Rs {usd.toLocaleString("fr-FR", { maximumFractionDigits: 4 })} pour 1 USD
          {usdFromUs ? " (votre dernier taux saisi)." : " (taux douane MRA de la semaine du 30/11/2026, faute de taux saisi dans « Cours & change »)."}
          {" "}Prix hors taxes éventuelles et hors frais de carte bancaire en devise.
        </p>
      </Card>
      <Card title="🧮 Calculateur : ce que coûte un achat, et l'intérêt de regrouper">
        <FeeCalculator monthly={new Decimal(h.monthlyContribution).toString()} threshold={Number(h.feeAlertPct)} usdRate={usd} factLinks={factLinks} />
      </Card>
    </>
  );
}
