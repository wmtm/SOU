import { requireHousehold } from "@/lib/session";
import { loadAccounts, loadInstruments, loadLatestFx } from "@/lib/data";
import { SubHeader, Card, Notice } from "@/components/ui";
import { TxnForm } from "@/components/txn-form";
import Link from "next/link";

export const metadata = { title: "Nouvelle transaction" };

export default async function Page() {
  const { household } = await requireHousehold();
  const [instruments, accounts, fx] = await Promise.all([loadInstruments(household.id), loadAccounts(household.id), loadLatestFx(household.id)]);
  return (
    <>
      <SubHeader title="Nouvelle transaction" subtitle="Recopiez les chiffres de votre avis d'opéré ou de votre relevé. S.O.U. ne se connecte jamais à votre banque ni à votre courtier." />
      {instruments.length === 0 && (
        <div className="mb-4">
          <Notice tone="info">
            Aucun placement pour l'instant : <Link href="/portefeuille/comptes" className="underline">ajoutez-en un</Link> avant d'enregistrer un achat.
          </Notice>
        </div>
      )}
      <Card>
        <TxnForm
          instruments={instruments.map((i) => ({ id: i.id, name: i.name, currency: i.currency, route: i.route }))}
          accounts={accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency, route: a.route }))}
          fx={Object.fromEntries(Object.entries(fx).map(([k, v]) => [k, v.rate.replace(/\.?0+$/, "")]))}
          feeAlertPct={Number(household.feeAlertPct)}
        />
      </Card>
    </>
  );
}
