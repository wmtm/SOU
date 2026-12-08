import Link from "next/link";
import Decimal from "decimal.js";
import { requireHousehold } from "@/lib/session";
import { PageHeader, Card, Notice, Disclaimer, ButtonLink } from "@/components/ui";
import { profileByKey, MIX_LABELS } from "@/content/onboarding";
import { capitalNeeded } from "@/lib/money/projection";
import { fmtMoney } from "@/lib/money/format";
import { OnboardingForm } from "./form";
import type { TargetMix } from "@/db/schema";

export const metadata = { title: "Bienvenue" };

export default async function Page({ searchParams }: { searchParams: Promise<{ fait?: string }> }) {
  const { household: h } = await requireHousehold();
  const sp = await searchParams;
  const profile = profileByKey(h.riskProfile);
  const mix = h.targetMix as TargetMix | null;
  return (
    <>
      <PageHeader title="Bienvenue" subtitle="Trois minutes pour vous connaître : votre profil, votre objectif, votre filet de sécurité. Vous pourrez tout modifier plus tard." />
      {sp.fait && profile && mix && (
        <Card className="mb-6 border-lagoon-100 bg-lagoon-50">
          <h2 className="text-lg font-semibold">Votre profil : {profile.label}</h2>
          <p className="mt-2 text-sm leading-relaxed">{profile.explain}</p>
          <h3 className="mt-4 font-semibold">Un mélange de départ, pour apprendre</h3>
          <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(MIX_LABELS) as (keyof TargetMix)[]).map((k) => (
              <li key={k} className="rounded-xl bg-white p-3 text-center">
                <div className="num text-2xl font-bold text-lagoon-700">{mix[k]} %</div>
                <div className="text-xs text-muted">{MIX_LABELS[k]}</div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">
            C'est un point de départ éducatif, pas une recommandation : S.O.U. s'en sert pour vous montrer quand votre répartition réelle s'en éloigne.
          </p>
          {h.emergencyFund !== "oui" && (
            <div className="mt-4">
              <Notice tone="warn" title="D'abord, le fonds d'urgence">
                Avant d'investir, mettez de côté 3 à 6 mois de dépenses sur un compte d'épargne. Sans ce coussin, un imprévu (voiture, santé, perte d'emploi)
                pourrait vous obliger à vendre vos placements au pire moment. Une démarche « Constituer notre fonds d'urgence » vous attend.
              </Notice>
            </div>
          )}
          {h.goalMonthlyIncome && (
            <p className="mt-4 text-sm">
              Objectif : <strong>{fmtMoney(h.goalMonthlyIncome)} de revenus par mois</strong>
              {h.goalYears ? ` d'ici ${h.goalYears} ans` : ""}. Pour le produire avec un rendement de 4 % par an (hypothèse, pas une promesse), il faudrait un capital
              d'environ <strong>{fmtMoney(capitalNeeded(new Decimal(h.goalMonthlyIncome), 4))}</strong>. Le calculateur « Et si… » arrive en phase 2.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink href="/parcours">Voir les parcours</ButtonLink>
            {h.emergencyFund !== "oui" && <ButtonLink href="/demarches/nouvelle?modele=emergency-fund" variant="secondary">Démarrer le fonds d'urgence</ButtonLink>}
          </div>
        </Card>
      )}
      <OnboardingForm
        defaults={{
          monthly: new Decimal(h.monthlyContribution).toString(),
          goal: h.goalMonthlyIncome ? new Decimal(h.goalMonthlyIncome).toString() : "",
          years: h.goalYears ?? 10,
          emergency: h.emergencyFund ?? "",
          emergencyMonths: h.emergencyMonths ?? undefined,
          mix: mix ?? undefined,
        }}
      />
      <div className="mt-6">
        <Disclaimer />
      </div>
      <p className="mt-2 text-xs text-muted">
        Questions sur le fonds d'urgence ? <Link href="/apprendre/pourquoi-investir" className="underline">Lire la leçon</Link>.
      </p>
    </>
  );
}
