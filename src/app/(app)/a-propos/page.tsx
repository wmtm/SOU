import { requireHousehold } from "@/lib/session";
import { PageHeader, Card, FactCard, Disclaimer } from "@/components/ui";
import { Logo } from "@/components/logo";
import { FACTS, TOPIC_LABELS, type Fact } from "@/content/facts";

export const metadata = { title: "À propos & sources" };

const LOGOS = [
  { v: "piece" as const, name: "1. La pièce trouée", why: "Le « O » est un sou, avec un petit trou au centre comme certaines vieilles pièces. Simple, lisible en petit : c'est la version utilisée dans l'app." },
  { v: "pile" as const, name: "2. La petite pile", why: "Trois pièces empilées : « sou après sou ». Plus narratif, un peu moins lisible en très petit." },
  { v: "pousse" as const, name: "3. La pièce qui pousse", why: "Une pousse sort de la pièce : patience et croissance. Plus doux, plus « jardin ». Le vert rappelle le lagon." },
];

export default async function Page() {
  await requireHousehold();
  const topics = [...new Set(FACTS.map((f) => f.topic))] as Fact["topic"][];
  const toVerify = FACTS.filter((f) => f.status === "a_verifier").length;
  return (
    <>
      <PageHeader title="À propos, sources & logo" subtitle="S.O.U. – Soyons Opulents… Un peu. Sou après sou, on y arrive." />
      <Card title="Trois idées de logo" className="mb-4">
        <div className="grid gap-4 md:grid-cols-3">
          {LOGOS.map((l) => (
            <div key={l.v} className="rounded-2xl border border-line p-4">
              <div className="flex h-20 items-center justify-center rounded-xl bg-paper">
                <div className="scale-150">
                  <Logo variant={l.v} />
                </div>
              </div>
              <h3 className="mt-3 font-semibold">{l.name}</h3>
              <p className="mt-1 text-sm text-muted">{l.why}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Comment les faits sont vérifiés" className="mb-4">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Chaque fait affiché dans S.O.U. a une source et une date de dernière vérification.</li>
          <li>« Confirmé » : lu dans une source officielle ou primaire (FSC, SEM, Banque de Maurice, MRA, prestataire lui-même).</li>
          <li>« À vérifier » : source secondaire, document daté, ou information non confirmée sur une page officielle. Actuellement : {toVerify} sur {FACTS.length}.</li>
          <li>Aucun chiffre n'est inventé. Les exemples de la démo (noms, cours, taux) sont fictifs et marqués « démo ».</li>
          <li>Note de recherche (9 décembre 2026) : les pages officielles de la MRA, de la MCB, de MCB Capital Markets, de la SICOM, de l'IRS, de Twelve Data et d'Interactive Brokers ont été lues directement. Celles de la FSC, de la Bourse de Maurice et de la Banque de Maurice n'ont pas pu être ouvertes depuis l'environnement de recherche : leurs faits restent « à vérifier ». Cliquez sur le lien et confirmez avant d'agir.</li>
        </ul>
      </Card>
      {topics.map((t) => (
        <section key={t} className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">{TOPIC_LABELS[t]}</h2>
          <div className="space-y-3">
            {FACTS.filter((f) => f.topic === t).map((f) => (
              <FactCard key={f.id} id={f.id} />
            ))}
          </div>
        </section>
      ))}
      <Disclaimer />
    </>
  );
}
