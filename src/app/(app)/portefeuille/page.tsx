import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { loadPortfolio, daysSince } from "@/lib/data";
import { trailing12mIncome, yieldOnCost } from "@/lib/money/portfolio";
import { fmtMoney, fmtNumber, fmtDate, fmtPct } from "@/lib/money/format";
import { Card, Stat, Delta, Notice, EmptyState, ButtonLink, Term, Badge } from "@/components/ui";
import { KIND_LABEL } from "@/content/labels";
import { ROUTE_SHORT, type Route } from "@/content/parcours";

export const metadata = { title: "Portefeuille" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const { household: h } = await requireHousehold();
  const p = await loadPortfolio(h.id);
  const r = p.result;
  if (p.error) return <Notice tone="serious" title="Calcul impossible">{p.error}</Notice>;
  if (!r || (p.txns.length === 0)) {
    return (
      <EmptyState title="Votre portefeuille est vide" action={<ButtonLink href="/portefeuille/transactions/nouvelle">Ajouter une transaction</ButtonLink>}>
        Ajoutez d'abord un compte et un placement (onglet « Comptes & placements »), puis enregistrez vos dépôts et achats.
      </EmptyState>
    );
  }
  const today = new Date().toISOString().slice(0, 10);
  const t12 = trailing12mIncome(r.income, today);
  const yoc = yieldOnCost(t12, r.costBasisMur);
  const held = r.holdings.filter((x) => x.quantity.gt(0));
  const closed = r.holdings.filter((x) => x.quantity.isZero());
  const accName = (id: string | null) => p.accounts.find((a) => a.id === id)?.name ?? "Sans compte";

  return (
    <>
      <Card className="mb-4">
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          <Stat label="Valeur totale" value={fmtMoney(r.totalValueMur)} hint={`Placements ${fmtMoney(r.holdingsValueMur)} + liquidités ${fmtMoney(r.cashMur)}`} />
          <Stat label="Apports" value={fmtMoney(r.contributionsMur)} hint="Ce que nous avons mis de notre poche" />
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted">
              <Term slug="total-return">Rendement total</Term>
            </div>
            <div className="mt-1 text-xl">
              <Delta value={r.totalGainMur} pct={r.contributionsMur.gt(0) ? r.totalGainMur.div(r.contributionsMur).mul(100) : null} />
            </div>
            <div className="mt-0.5 text-xs text-muted">Valeur − apports (revenus et frais inclus)</div>
          </div>
          <Stat label={<Term slug="yield-on-cost">Rendement sur coût</Term>} value={fmtPct(yoc, 2)} hint={`Revenus nets 12 mois : ${fmtMoney(t12)}`} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted"><Term slug="plus-value">Plus-values latentes</Term></dt>
            <dd><Delta value={r.unrealizedMur} /></dd>
          </div>
          <div>
            <dt className="text-muted">Plus-values réalisées</dt>
            <dd><Delta value={r.realizedMur} /></dd>
          </div>
          <div>
            <dt className="text-muted">Revenus reçus (nets)</dt>
            <dd className="num font-semibold">{fmtMoney(r.incomeNetMur)}</dd>
          </div>
          <div>
            <dt className="text-muted">Frais payés</dt>
            <dd className="num font-semibold">
              {fmtMoney(r.feesMur)} {r.feesPctOfContrib && <span className="font-normal text-muted">({fmtPct(r.feesPctOfContrib, 2)} des apports)</span>}
            </dd>
          </div>
        </dl>
      </Card>

      {r.warnings.length > 0 && (
        <div className="mb-4 space-y-2">
          {r.warnings.map((w) => (
            <Notice key={w} tone="warn">
              {w.replace(/\(([\w-]{16})\)/, (_, id) => `(${p.instMap[id]?.name ?? id})`)} <Link href="/cours" className="underline">Mettre à jour les cours</Link>
            </Notice>
          ))}
        </div>
      )}

      <Card title="Ce que nous détenons" className="mb-4" action={<Link href="/portefeuille/transactions/nouvelle" className="text-sm font-semibold text-lagoon-700 underline">+ Transaction</Link>}>
        <div className="-mx-4 relative overflow-x-auto sm:mx-0">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-xs uppercase text-muted">
              <tr>
                <th className="p-2">Placement</th>
                <th className="p-2 text-right">Quantité</th>
                <th className="p-2 text-right"><Term slug="prix-revient">Prix de revient</Term></th>
                <th className="p-2 text-right"><Term slug="cours">Cours</Term></th>
                <th className="p-2 text-right">Valeur</th>
                <th className="p-2 text-right">Valeur (Rs)</th>
                <th className="p-2 text-right">Latent (Rs)</th>
                <th className="p-2 text-right">Revenus</th>
                <th className="p-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {held.map((x) => {
                const i = p.instMap[x.instrumentId];
                const stale = x.priceDate && daysSince(x.priceDate) > h.stalePriceDays;
                return (
                  <tr key={x.instrumentId} className="border-t border-line align-top">
                    <td className="p-2">
                      <div className="font-medium">{i?.name}</div>
                      <div className="text-xs text-muted">
                        {ROUTE_SHORT[i?.route as Route]} · {KIND_LABEL[i?.kind ?? ""]} · risque {i?.riskLevel}/5
                      </div>
                    </td>
                    <td className="num p-2 text-right">{fmtNumber(x.quantity, x.quantity.isInteger() ? 0 : 4)}</td>
                    <td className="num p-2 text-right">{fmtMoney(x.avgCost, i?.currency, 2)}</td>
                    <td className="num p-2 text-right">
                      {fmtMoney(x.price, i?.currency, 2)}
                      <div className={stale ? "text-xs font-semibold text-warn" : "text-xs text-muted"}>
                        {stale ? "⚠︎ " : ""}
                        {fmtDate(x.priceDate)}
                      </div>
                    </td>
                    <td className="num p-2 text-right">{fmtMoney(x.marketValue, i?.currency)}</td>
                    <td className="num p-2 text-right font-semibold">{fmtMoney(x.marketValueMur)}</td>
                    <td className="p-2 text-right">
                      <Delta value={x.unrealizedMur} />
                      {x.fxEffectMur && !x.fxEffectMur.isZero() && <div className="text-xs text-muted">dont change : {fmtMoney(x.fxEffectMur)}</div>}
                    </td>
                    <td className="num p-2 text-right">{fmtMoney(x.incomeMur)}</td>
                    <td className="p-2 text-right">
                      <Delta value={x.totalReturnMur} />
                      {x.totalReturnPct && <div className="text-xs text-muted">{fmtPct(x.totalReturnPct, 1, true)}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          Valeur en roupies au dernier taux de change connu. « Dont change » = part du gain ou de la perte due uniquement au taux de change (
          <Link href="/apprendre/risque-change" className="underline">en savoir plus</Link>).
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Liquidités sur les comptes">
          {r.cash.length === 0 ? (
            <p className="text-sm text-muted">Aucune liquidité en attente.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {r.cash.map((c) => (
                <li key={`${c.accountId}-${c.currency}`} className="flex justify-between py-2">
                  <span>{accName(c.accountId)}</span>
                  <span className={`num font-medium ${c.balance.lt(0) ? "text-loss" : ""}`}>{fmtMoney(c.balance, c.currency, 2)}</span>
                </li>
              ))}
            </ul>
          )}
          {r.cash.some((c) => c.balance.lt(0)) && <p className="mt-2 text-xs text-warn">Un solde négatif signifie souvent qu'un dépôt n'a pas été enregistré.</p>}
        </Card>
        <Card title="Positions soldées">
          {closed.length === 0 ? (
            <p className="text-sm text-muted">Aucune pour l'instant.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {closed.map((x) => (
                <li key={x.instrumentId} className="flex justify-between gap-2 py-2">
                  <span>
                    {p.instMap[x.instrumentId]?.name} <Badge>soldé</Badge>
                  </span>
                  <Delta value={x.totalReturnMur} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
