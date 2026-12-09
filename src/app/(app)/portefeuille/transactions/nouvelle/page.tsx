import { requireHousehold } from "@/lib/session";
import { loadAccounts, loadInstruments, loadLatestFx } from "@/lib/data";
import { SubHeader, Card, Notice } from "@/components/ui";
import { TxnForm } from "@/components/txn-form";
import Link from "next/link";
import { loadCharter, loadDecisions } from "@/lib/charter-data";
import { canAct, fmtWait, hoursLeft } from "@/lib/charter";

export const metadata = { title: "Nouvelle transaction" };

export default async function Page({ searchParams }: { searchParams: Promise<{ decision?: string; type?: string }> }) {
  const sp = await searchParams;
  const { household, members } = await requireHousehold();
  const [instruments, accounts, fx, ch, open] = await Promise.all([
    loadInstruments(household.id),
    loadAccounts(household.id),
    loadLatestFx(household.id),
    loadCharter(household.id, members),
    loadDecisions(household.id, { open: true }),
  ]);
  const inForce = ch.inForce;
  const charter = inForce
    ? {
        version: inForce.version,
        needs: inForce.needsBoth ?? [],
        maxDropPct: inForce.maxDropPct,
        decisions: open
          .filter((d) => d.status === "approuvee" && (d.kind === "vente" || d.kind === "retrait"))
          .map((d) => ({ id: d.id, kind: d.kind, summary: d.summary, instrumentId: (d.payload as { instrumentId?: string })?.instrumentId ?? null, ready: canAct(d), wait: fmtWait(hoursLeft(d)) })),
      }
    : null;
  const preset = charter?.decisions.find((d) => d.id === sp.decision);
  const initial = preset ? { type: preset.kind, instrumentId: preset.instrumentId ?? "", decisionId: preset.id } : sp.type ? { type: sp.type } : undefined;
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
          charter={charter}
          presetDecision={preset?.id}
          initial={initial}
        />
      </Card>
    </>
  );
}
