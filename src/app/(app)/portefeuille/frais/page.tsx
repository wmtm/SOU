import { requireHousehold } from "@/lib/session";
import { loadPortfolio } from "@/lib/data";
import { fmtMoney, fmtPct } from "@/lib/money/format";
import { SubHeader, Card, Stat, Term } from "@/components/ui";
import { FeeCalculator } from "@/components/fee-calculator";
import { FACTS_BY_ID } from "@/content/facts";
import { FEE_PRESETS } from "@/content/fee-presets";
import Decimal from "decimal.js";

export const metadata = { title: "Frais" };

export default async function Page() {
  const { household: h } = await requireHousehold();
  const p = await loadPortfolio(h.id);
  const r = p.result;
  const usd = p.fx.USD ? Number(p.fx.USD.rate) : 46;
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
      <Card title="🧮 Calculateur : ce que coûte un achat, et l'intérêt de regrouper">
        <FeeCalculator monthly={new Decimal(h.monthlyContribution).toString()} threshold={Number(h.feeAlertPct)} usdRate={usd} factLinks={factLinks} />
      </Card>
    </>
  );
}
