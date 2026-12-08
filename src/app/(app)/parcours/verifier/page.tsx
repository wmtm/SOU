import Link from "next/link";
import { PageHeader, Card, FactCard, Notice, Disclaimer } from "@/components/ui";

export const metadata = { title: "Vérifier un intermédiaire" };

export default function Page() {
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/parcours" className="text-lagoon-700 underline">
          ← Tous les parcours
        </Link>
      </p>
      <PageHeader title="🔎 Vérifier qu'un intermédiaire est agréé" subtitle="À faire avant chaque nouveau courtier, fonds ou plateforme. Cinq minutes qui peuvent sauver toutes vos économies." />
      <Card title="La méthode en 6 étapes" className="mb-4">
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>
            Notez le <strong>nom légal exact</strong> de la société (pas seulement la marque), son adresse et son numéro de licence s'il est affiché.
          </li>
          <li>
            Ouvrez vous-mêmes le{" "}
            <a href="https://www.fscmauritius.org/en/supervision/register-of-licensees" target="_blank" rel="noopener noreferrer" className="underline">
              registre des agréés de la FSC
            </a>{" "}
            (tapez l'adresse, ne cliquez pas sur un lien reçu par message).
          </li>
          <li>Cherchez le nom : vérifiez que la licence correspond à l'activité (par ex. « Investment Dealer » pour un courtier) et qu'elle n'est pas expirée ou rendue.</li>
          <li>
            Consultez les{" "}
            <a href="https://www.fscmauritius.org/en/enforcement/enforcement-actions" target="_blank" rel="noopener noreferrer" className="underline">
              alertes aux investisseurs et actions de la FSC
            </a>
            .
          </li>
          <li>Pour un courtier de la Bourse : recoupez avec la liste « Find a broker » de la SEM.</li>
          <li>
            Un doute ? Écrivez à la FSC (mail@fscmauritius.org) <strong>avant</strong> de payer quoi que ce soit.
          </li>
        </ol>
      </Card>
      <Notice tone="serious" title="Signaux d'alarme : on arrête tout">
        Rendement « garanti » élevé · pression pour décider vite · contact spontané (WhatsApp, réseaux sociaux) · paiement en crypto ou vers le compte d'un
        particulier · « recrutez des amis pour gagner plus » · demande de vos mots de passe ou codes.
      </Notice>
      <div className="mt-4 space-y-3">
        <FactCard id="fsc-register" />
        <FactCard id="fsc-register-caveat" />
        <FactCard id="fsc-impersonation" />
        <FactCard id="sem-dealers-list" />
      </div>
      <div className="mt-6">
        <Disclaimer />
      </div>
    </>
  );
}
