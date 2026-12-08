import Decimal from "decimal.js";
import { requireHousehold } from "@/lib/session";
import { loadPortfolio } from "@/lib/data";
import { incomeByMonth, trailing12mIncome, yieldOnCost } from "@/lib/money/portfolio";
import { fmtMoney, fmtPct } from "@/lib/money/format";
import { SubHeader, Card, Stat, Bar, EmptyState, Term, Notice } from "@/components/ui";

export const metadata = { title: "Revenus" };

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export default async function Page() {
  const { household } = await requireHousehold();
  const p = await loadPortfolio(household.id);
  const r = p.result;
  if (!r || r.income.length === 0) {
    return (
      <>
        <SubHeader title="Revenus" />
        <EmptyState title="Pas encore de revenus">
          Le premier dividende ou coupon fera de vous des « un peu opulents » officiels. Enregistrez-le comme transaction « Dividende » ou « Intérêt ».
        </EmptyState>
      </>
    );
  }
  const today = new Date().toISOString().slice(0, 10);
  const t12 = trailing12mIncome(r.income, today);
  const byMonth = incomeByMonth(r.income);
  const last12 = byMonth.slice(-12);
  const maxM = Math.max(...last12.map((m) => m.net.toNumber()), 1);
  const years = new Map<string, { gross: Decimal; tax: Decimal; net: Decimal }>();
  for (const m of byMonth) {
    const y = m.month.slice(0, 4);
    const row = years.get(y) ?? { gross: new Decimal(0), tax: new Decimal(0), net: new Decimal(0) };
    years.set(y, { gross: row.gross.add(m.gross), tax: row.tax.add(m.tax), net: row.net.add(m.net) });
  }
  const byInstrument = new Map<string, Decimal>();
  for (const e of r.income) byInstrument.set(e.instrumentId ?? "-", (byInstrument.get(e.instrumentId ?? "-") ?? new Decimal(0)).add(e.netMur));
  let cum = new Decimal(0);
  const cumulative = byMonth.map((m) => ({ month: m.month, v: (cum = cum.add(m.net)) }));
  const maxCum = cum.toNumber() || 1;

  return (
    <>
      <SubHeader title="Revenus" subtitle="Dividendes, distributions et intérêts reçus, nets de la retenue à la source." />
      <Card className="mb-4">
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          <Stat label="12 derniers mois (net)" value={fmtMoney(t12)} hint={`soit ${fmtMoney(t12.div(12))} / mois en moyenne`} />
          <Stat label={<Term slug="yield-on-cost">Rendement sur coût</Term>} value={fmtPct(yieldOnCost(t12, r.costBasisMur), 2)} />
          <Stat label="Revenu annuel projeté" value={fmtMoney(t12)} hint="Hypothèse simple : les 12 prochains mois = les 12 derniers. Rien n'est garanti." />
          <Stat label="Impôt retenu (total)" value={fmtMoney(r.taxWithheldMur)} hint="À reporter dans votre déclaration si besoin" />
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Par mois (12 derniers mois avec revenus)">
          <div className="space-y-2">
            {last12.map((m) => (
              <Bar key={m.month} label={`${MONTHS[Number(m.month.slice(5)) - 1]} ${m.month.slice(0, 4)}`} value={m.net.toNumber()} max={maxM} display={fmtMoney(m.net)} tone="coin" />
            ))}
          </div>
        </Card>
        <Card title="Revenus cumulés depuis le début">
          <div className="space-y-2">
            {cumulative.slice(-12).map((m) => (
              <Bar key={m.month} label={`${MONTHS[Number(m.month.slice(5)) - 1]} ${m.month.slice(0, 4)}`} value={m.v.toNumber()} max={maxCum} display={fmtMoney(m.v)} />
            ))}
          </div>
        </Card>
        <Card title="Par année">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted">
              <tr><th className="p-2">Année</th><th className="p-2 text-right">Brut</th><th className="p-2 text-right">Impôt retenu</th><th className="p-2 text-right">Net</th></tr>
            </thead>
            <tbody>
              {[...years.entries()].sort().reverse().map(([y, v]) => (
                <tr key={y} className="border-t border-line">
                  <td className="p-2 font-medium">{y}</td>
                  <td className="num p-2 text-right">{fmtMoney(v.gross)}</td>
                  <td className="num p-2 text-right">{fmtMoney(v.tax)}</td>
                  <td className="num p-2 text-right font-semibold">{fmtMoney(v.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Par placement (net, depuis le début)">
          <ul className="divide-y divide-line text-sm">
            {[...byInstrument.entries()].sort((a, b) => b[1].cmp(a[1])).map(([id, v]) => (
              <li key={id} className="flex justify-between py-2">
                <span>{p.instMap[id]?.name ?? "Autre"}</span>
                <span className="num font-medium">{fmtMoney(v)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="mt-4">
        <Notice tone="info">Le calendrier des dividendes attendus et le graphique de valeur dans le temps arrivent en phase 2, avec les cours automatiques.</Notice>
      </div>
    </>
  );
}
