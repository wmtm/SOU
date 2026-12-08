import Decimal from "decimal.js";
import { requireHousehold } from "@/lib/session";
import { loadPortfolio } from "@/lib/data";
import { PageHeader, Card, FactCard, Notice, Disclaimer } from "@/components/ui";
import { fmtMoney } from "@/lib/money/format";
import { FACTS } from "@/content/facts";

export const metadata = { title: "Impôts & documents" };

export default async function Page() {
  const { household } = await requireHousehold();
  const p = await loadPortfolio(household.id);
  const year = String(new Date().getFullYear());
  const rows = new Map<string, { gross: Decimal; tax: Decimal; net: Decimal }>();
  for (const e of p.result?.income ?? []) {
    if (!e.date.startsWith(year)) continue;
    const k = `${e.type === "dividende" ? "Dividendes" : "Intérêts"} · ${e.country ?? "pays ?"}`;
    const r = rows.get(k) ?? { gross: new Decimal(0), tax: new Decimal(0), net: new Decimal(0) };
    rows.set(k, { gross: r.gross.add(e.grossMur), tax: r.tax.add(e.taxMur), net: r.net.add(e.netMur) });
  }
  return (
    <>
      <PageHeader title="Impôts & documents" subtitle="Comment la MRA traite (a priori) nos revenus de placement, avec les sources. À vérifier avec un conseiller fiscal." />
      <div className="mb-4">
        <Notice tone="serious" title="Information, pas conseil fiscal">
          Ces notes résument des sources publiques à une date donnée. Les règles changent chaque année avec le budget. Avant de remplir votre déclaration, vérifiez auprès de la
          MRA ou d'un conseiller fiscal. Chaque point indique s'il est « confirmé » ou « à vérifier ».
        </Notice>
      </div>
      <Card title={`Aperçu des revenus ${year} (année civile)`} className="mb-4">
        {rows.size === 0 ? (
          <p className="text-sm text-muted">Aucun revenu enregistré cette année.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted">
              <tr><th className="p-2">Type · pays</th><th className="p-2 text-right">Brut</th><th className="p-2 text-right">Impôt retenu</th><th className="p-2 text-right">Net</th></tr>
            </thead>
            <tbody>
              {[...rows.entries()].map(([k, v]) => (
                <tr key={k} className="border-t border-line">
                  <td className="p-2">{k}</td>
                  <td className="num p-2 text-right">{fmtMoney(v.gross)}</td>
                  <td className="num p-2 text-right">{fmtMoney(v.tax)}</td>
                  <td className="num p-2 text-right font-semibold">{fmtMoney(v.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-3 text-xs text-muted">
          Attention : l'année fiscale mauricienne court du 1er juillet au 30 juin. Le récapitulatif annuel par année fiscale, prêt pour la déclaration, et le coffre-fort de
          documents (relevés, avis d'opéré, certificats d'impôt) arrivent en phase 3.
        </p>
      </Card>
      <h2 className="mb-3 text-lg font-semibold">Ce que disent les sources</h2>
      <div className="space-y-3">
        {FACTS.filter((f) => f.topic === "tax").map((f) => (
          <FactCard key={f.id} id={f.id} />
        ))}
        <FactCard id="global-ucits" />
      </div>
      <div className="mt-6">
        <Disclaimer />
      </div>
    </>
  );
}
