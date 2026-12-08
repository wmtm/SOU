import { requireHousehold } from "@/lib/session";
import { loadAccounts, loadInstruments } from "@/lib/data";
import { SubHeader, Card, Badge } from "@/components/ui";
import { AccountForm, InstrumentForm } from "@/components/account-forms";
import { ROUTE_SHORT, type Route } from "@/content/parcours";
import { KIND_LABEL } from "@/content/labels";
import { fmtDate } from "@/lib/money/format";

export const metadata = { title: "Comptes & placements" };

export default async function Page() {
  const { household } = await requireHousehold();
  const [accounts, instruments] = await Promise.all([loadAccounts(household.id), loadInstruments(household.id)]);
  return (
    <>
      <SubHeader title="Comptes & placements" subtitle="Les comptes (où est l'argent) et les placements (ce qu'on achète). S.O.U. ne stocke jamais d'identifiants ni de mots de passe." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`Comptes (${accounts.length})`}>
          <ul className="mb-4 divide-y divide-line text-sm">
            {accounts.map((a) => (
              <li key={a.id} className="py-2">
                <div className="font-medium">{a.name} <Badge>{a.currency}</Badge></div>
                <div className="text-xs text-muted">{[ROUTE_SHORT[a.route as Route], a.provider, a.reference].filter(Boolean).join(" · ")}</div>
              </li>
            ))}
          </ul>
          <details>
            <summary className="cursor-pointer font-semibold text-lagoon-700">+ Ajouter un compte</summary>
            <div className="mt-3"><AccountForm /></div>
          </details>
        </Card>
        <Card title={`Placements (${instruments.length})`}>
          <ul className="mb-4 divide-y divide-line text-sm">
            {instruments.map((i) => (
              <li key={i.id} className="py-2">
                <div className="font-medium">{i.name} {i.symbol && <span className="text-muted">({i.symbol})</span>}</div>
                <div className="text-xs text-muted">
                  {[ROUTE_SHORT[i.route as Route], KIND_LABEL[i.kind], i.currency, `risque ${i.riskLevel}/5`, i.maturityDate && `échéance ${fmtDate(i.maturityDate)}`, i.couponRate && `coupon ${Number(i.couponRate)} %`].filter(Boolean).join(" · ")}
                </div>
              </li>
            ))}
          </ul>
          <details>
            <summary className="cursor-pointer font-semibold text-lagoon-700">+ Ajouter un placement</summary>
            <div className="mt-3"><InstrumentForm /></div>
          </details>
        </Card>
      </div>
    </>
  );
}
