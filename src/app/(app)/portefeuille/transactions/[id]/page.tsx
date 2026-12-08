import { notFound } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { loadAccounts, loadInstruments, loadLatestFx } from "@/lib/data";
import { SubHeader, Card, btn } from "@/components/ui";
import { TxnForm } from "@/components/txn-form";
import { deleteTxn } from "@/app/actions/portfolio";

export const metadata = { title: "Modifier une transaction" };

const clean = (v: string | null) => (v == null ? "" : v.includes(".") ? v.replace(/\.?0+$/, "") : v);

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { household } = await requireHousehold();
  const [t] = await db.select().from(schema.txn).where(and(eq(schema.txn.id, id), eq(schema.txn.householdId, household.id), isNull(schema.txn.deletedAt)));
  if (!t) notFound();
  const [instruments, accounts, fx] = await Promise.all([loadInstruments(household.id), loadAccounts(household.id), loadLatestFx(household.id)]);
  return (
    <>
      <SubHeader title="Modifier la transaction" subtitle="L'ancienne et la nouvelle version seront inscrites au journal." />
      <Card>
        <TxnForm
          instruments={instruments.map((i) => ({ id: i.id, name: i.name, currency: i.currency, route: i.route }))}
          accounts={accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency, route: a.route }))}
          fx={Object.fromEntries(Object.entries(fx).map(([k, v]) => [k, clean(v.rate)]))}
          feeAlertPct={Number(household.feeAlertPct)}
          initial={{
            id: t.id,
            type: t.type,
            date: t.date,
            accountId: t.accountId ?? "",
            instrumentId: t.instrumentId ?? "",
            currency: t.currency,
            fxRate: clean(t.fxRate),
            quantity: clean(t.quantity),
            price: clean(t.price),
            amount: clean(t.amount),
            fees: clean(t.fees),
            tax: clean(t.tax),
            counterAmount: clean(t.counterAmount),
            counterCurrency: t.counterCurrency ?? "",
            country: t.country ?? "",
            note: t.note ?? "",
            externalFunding: t.externalFunding,
          }}
        />
      </Card>
      <details className="mt-4 rounded-2xl border border-line bg-white p-4">
        <summary className="cursor-pointer text-sm text-loss">Supprimer cette transaction</summary>
        <form action={deleteTxn} className="mt-2">
          <input type="hidden" name="id" value={t.id} />
          <p className="mb-2 text-xs text-muted">Elle disparaîtra des calculs mais restera visible dans le journal.</p>
          <button className={btn.danger}>Supprimer</button>
        </form>
      </details>
    </>
  );
}
