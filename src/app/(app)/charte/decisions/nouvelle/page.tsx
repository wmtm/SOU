import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { loadInstruments } from "@/lib/data";
import { loadCharter } from "@/lib/charter-data";
import { DECISION_KINDS, DECISION_LABEL } from "@/lib/charter";
import { DecisionForm } from "@/components/charter-forms";
import { CharterReminder } from "@/components/charter-reminder";
import { SubHeader, Card, Notice } from "@/components/ui";

export const metadata = { title: "Proposer une décision" };

export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string; placement?: string }> }) {
  const sp = await searchParams;
  const kind = DECISION_KINDS.some((k) => k.key === sp.type) ? sp.type! : "vente";
  const { household, members } = await requireHousehold();
  const [instruments, ch] = await Promise.all([loadInstruments(household.id), loadCharter(household.id, members)]);
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/charte" className="text-lagoon-700 underline">← Charte du foyer</Link>
      </p>
      <SubHeader title={DECISION_LABEL[kind]} subtitle="Une proposition, pas un ordre : S.O.U. ne passe jamais d'opération chez votre courtier ni à la banque." />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card>
          <DecisionForm
            kind={kind}
            instruments={instruments.map((i) => ({ id: i.id, name: i.name }))}
            currentMix={(household.targetMix as Record<string, number> | null) ?? null}
            presetInstrument={sp.placement}
          />
        </Card>
        <div className="space-y-4">
          {ch.inForce ? (
            <CharterReminder charter={ch.inForce} />
          ) : (
            <Notice tone="warn" title="Pas encore de charte signée">
              Vous pouvez proposer cette décision, mais elle aura plus de sens avec une charte écrite à froid. <Link href="/charte" className="underline">Écrire la charte</Link>
            </Notice>
          )}
        </div>
      </div>
    </>
  );
}
