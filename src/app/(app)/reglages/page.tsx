import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { PageHeader, Card, btn, Badge, Disclaimer } from "@/components/ui";
import { SettingsForm, StartForRealForm } from "@/components/settings-forms";
import { TwoFactorSetup, ChangePassword } from "@/components/security";
import { resetDemo, backToDemo, regenerateInvite } from "@/app/actions/household";

export const metadata = { title: "Réglages" };

const EXPORTS = [
  ["transactions", "Transactions"],
  ["positions", "Positions"],
  ["revenus", "Revenus"],
  ["placements", "Placements & cours"],
  ["comptes", "Comptes"],
  ["change", "Taux de change"],
  ["demarches", "Démarches"],
  ["etapes", "Étapes des démarches"],
  ["intermediaires", "Intermédiaires"],
  ["actualites", "Actualités"],
  ["charte", "Charte"],
  ["decisions", "Décisions à deux"],
  ["plans", "Plans du mois"],
  ["checklists", "Check-lists"],
  ["journal", "Journal"],
];

export default async function Page() {
  const { household: h, members, user, isDemo } = await requireHousehold();
  return (
    <>
      <PageHeader title="Réglages" subtitle="Votre foyer, votre sécurité, vos seuils d'alerte et vos exports." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Foyer">
          <p className="text-sm">
            Membres : {members.map((m) => (
              <Badge key={m.id} tone="teal" className="mr-1">{m.name}</Badge>
            ))}
          </p>
          {members.length < 2 ? (
            <div className="mt-3 rounded-xl bg-lagoon-50 p-3 text-sm">
              Pour inviter votre partenaire : il/elle crée un compte, puis saisit ce code :
              <div data-invite-code className="num mt-2 text-2xl font-bold tracking-[0.3em] text-lagoon-900">{h.inviteCode}</div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">Le foyer est complet (2 membres). Code d'invitation : <span data-invite-code className="font-mono">{h.inviteCode}</span></p>
          )}
          <form action={regenerateInvite} className="mt-2">
            <button className="text-xs text-lagoon-700 underline">Générer un nouveau code</button>
          </form>
        </Card>

        <Card title={`Sécurité de votre compte (${user.email})`}>
          <TwoFactorSetup enabled={!!user.twoFactorEnabled} />
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold text-lagoon-700">Changer de mot de passe</summary>
            <div className="mt-2"><ChangePassword /></div>
          </details>
          <p className="mt-4 text-xs text-muted">
            S.O.U. ne vous demandera jamais vos identifiants de banque ou de courtier, et ne peut pas déplacer d'argent.
          </p>
        </Card>

        <Card title="Montants et alertes" className="lg:col-span-2">
          <SettingsForm d={{ name: h.name, monthly: String(Number(h.monthlyContribution)), fee: String(Number(h.feeAlertPct)), drift: h.driftAlertPts, stale: h.stalePriceDays, hosting: h.hostingCostUsd == null ? "" : String(Number(h.hostingCostUsd)) }} />
          <p className="mt-3 text-sm">
            Profil de risque, objectif et répartition cible : <Link href="/bienvenue" className="underline">refaire le questionnaire Bienvenue</Link>.
          </p>
        </Card>

        <Card title="Exporter nos données">
          <p className="mb-3 text-sm text-muted">Tout est à vous. Le fichier Excel contient tous les onglets ; les CSV s'ouvrent dans Excel ou LibreOffice.</p>
          <a href="/api/export?format=xlsx" className={btn.primary}>⬇ Tout exporter (Excel)</a>
          <ul className="mt-3 grid grid-cols-2 gap-1 text-sm">
            {EXPORTS.map(([k, l]) => (
              <li key={k}>
                <a href={`/api/export?format=csv&quoi=${k}`} className="text-lagoon-700 underline">{l} (CSV)</a>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Démo" className={isDemo ? "border-coin-300" : ""}>
          <div id="demo" className="scroll-mt-24" />
          {isDemo ? (
            <div className="space-y-4">
              <p className="text-sm">Vous êtes en <strong>mode démo</strong> : les chiffres sont fictifs. Explorez librement, cassez tout, puis :</p>
              <form action={resetDemo}>
                <button className={btn.secondary}>↺ Réinitialiser la démo</button>
              </form>
              <StartForRealForm />
              <p className="text-xs text-muted">« Commencer pour de vrai » efface toutes les données de démo (y compris celles que vous avez ajoutées en mode démo) et leurs entrées de journal.</p>
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <p>Vous êtes en mode réel. Vous pouvez recharger des données de démo pour tester : elles s'ajoutent (marquées « démo ») sans toucher à vos vraies données, et s'effaceront quand vous repasserez en réel.</p>
              <form action={backToDemo}>
                <button className={btn.secondary}>Recharger la démo</button>
              </form>
            </div>
          )}
        </Card>
      </div>
      <div className="mt-6">
        <Disclaimer />
      </div>
    </>
  );
}
