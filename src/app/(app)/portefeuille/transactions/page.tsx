import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { loadPortfolio } from "@/lib/data";
import { grossTradeValue } from "@/lib/money/portfolio";
import { fmtMoney, fmtDate } from "@/lib/money/format";
import { SubHeader, ButtonLink, EmptyState, Notice, Badge } from "@/components/ui";
import { TXN_LABEL } from "@/content/labels";
import { Coin } from "@/components/logo";

export const metadata = { title: "Transactions" };

export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { household, members } = await requireHousehold();
  const sp = await searchParams;
  const p = await loadPortfolio(household.id);
  const who = (id: string | null) => members.find((m) => m.id === id)?.name ?? "—";
  return (
    <>
      <SubHeader title="Transactions" subtitle="Tout ce qui entre, sort ou s'achète. Chaque ligne garde sa devise d'origine et le taux de change utilisé.">
        <ButtonLink href="/portefeuille/transactions/nouvelle">+ Ajouter</ButtonLink>
        <ButtonLink href="/api/export?format=csv&quoi=transactions" variant="secondary">
          Export CSV
        </ButtonLink>
      </SubHeader>
      {sp.ok && (
        <div className="mb-4">
          {sp.ok === "dividende" || sp.ok === "interet" ? (
            <div className="flex items-center gap-3 rounded-2xl border border-coin-300 bg-coin-100 p-3 text-sm">
              <Coin size={32} className="coin-drop" />
              <span>
                <strong>Ding !</strong> Un revenu de plus. Sou après sou, on y arrive.
              </span>
            </div>
          ) : (
            <Notice tone="success">Transaction enregistrée (et inscrite au journal).</Notice>
          )}
        </div>
      )}
      {p.error && (
        <div className="mb-4">
          <Notice tone="serious">{p.error}</Notice>
        </div>
      )}
      {p.txns.length === 0 ? (
        <EmptyState title="Aucune transaction" action={<ButtonLink href="/portefeuille/transactions/nouvelle">Ajouter la première</ButtonLink>}>
          Commencez par un dépôt sur un compte, puis un achat. Pour un plan d'épargne de fonds payé depuis la banque, un simple « Achat » suffit.
        </EmptyState>
      ) : (
        <div className="relative overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-paper text-left text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Type</th>
                <th className="p-3">Placement / compte</th>
                <th className="p-3 text-right">Montant</th>
                <th className="p-3 text-right">Frais / impôt</th>
                <th className="p-3 text-right">En Rs</th>
                <th className="p-3">Par</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {p.txns.map((t) => {
                const gross = ["achat", "vente", "echeance"].includes(t.type) ? grossTradeValue(t) : null;
                const amount = gross ?? (t.amount ? grossTradeValue({ amount: t.amount }) : null);
                return (
                  <tr key={t.id} className="border-t border-line align-top">
                    <td className="whitespace-nowrap p-3">{fmtDate(t.date)}</td>
                    <td className="p-3">
                      <Badge tone={t.type === "dividende" || t.type === "interet" ? "gold" : t.type === "achat" ? "teal" : "slate"}>{TXN_LABEL[t.type]}</Badge>
                    </td>
                    <td className="p-3">
                      <div>{t.instrumentId ? p.instMap[t.instrumentId]?.name : p.accounts.find((a) => a.id === t.accountId)?.name ?? "—"}</div>
                      {t.quantity && (
                        <div className="text-xs text-muted">
                          {t.quantity.replace(/\.?0+$/, "")} × {fmtMoney(t.price, t.currency, 2)}
                        </div>
                      )}
                      {t.type === "change" && (
                        <div className="text-xs text-muted">→ {fmtMoney(t.counterAmount, t.counterCurrency ?? "")}</div>
                      )}
                      {t.note && <div className="text-xs text-muted">{t.note}</div>}
                    </td>
                    <td className="num p-3 text-right">{fmtMoney(amount, t.currency, t.currency === "MUR" ? 0 : 2)}</td>
                    <td className="num p-3 text-right text-muted">
                      {Number(t.fees) > 0 && <div>{fmtMoney(t.fees, t.currency, 2)}</div>}
                      {Number(t.tax) > 0 && <div>impôt {fmtMoney(t.tax, t.currency, 2)}</div>}
                    </td>
                    <td className="num p-3 text-right">
                      {amount && fmtMoney(amount.mul(t.fxRate))}
                      {t.currency !== "MUR" && <div className="text-xs text-muted">@ {t.fxRate.replace(/\.?0+$/, "")}</div>}
                    </td>
                    <td className="p-3 text-muted">{who(t.createdBy)}</td>
                    <td className="p-3">
                      <Link href={`/portefeuille/transactions/${t.id}`} className="text-lagoon-700 underline">
                        Modifier
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
