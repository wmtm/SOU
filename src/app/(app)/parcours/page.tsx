import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { PARCOURS } from "@/content/parcours";
import { PageHeader, Card, Badge, Notice, Disclaimer } from "@/components/ui";
import { STATUS_LABEL } from "@/content/labels";

export const metadata = { title: "Parcours" };

export default async function Page() {
  const { household } = await requireHousehold();
  const reqs = await db.select().from(schema.request).where(eq(schema.request.householdId, household.id));
  return (
    <>
      <PageHeader
        title="Parcours"
        subtitle="Quatre façons d'investir depuis Maurice, expliquées pas à pas. Commencez par ce qui est le plus simple et le moins risqué ; aucune n'est obligatoire."
      />
      {household.emergencyFund && household.emergencyFund !== "oui" && (
        <div className="mb-4">
          <Notice tone="warn" title="Avant tout : le fonds d'urgence">
            Vous avez indiqué ne pas encore avoir de fonds d'urgence complet. On vous conseille de le constituer avant d'investir.{" "}
            <Link href="/demarches/nouvelle?modele=emergency-fund" className="underline">
              Démarrer cette démarche
            </Link>
          </Notice>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {PARCOURS.map((p) => {
          const mine = reqs.filter((r) => r.route === p.route);
          return (
            <Link key={p.slug} href={`/parcours/${p.slug}`} className="group">
              <Card className="h-full transition group-hover:border-lagoon-500">
                <div className="flex items-start gap-3">
                  <span className="text-3xl" aria-hidden="true">
                    {p.emoji}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-semibold group-hover:underline">{p.title}</h2>
                    <p className="mt-1 text-sm text-muted">{p.short}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge tone={p.riskLevel <= 2 ? "teal" : p.riskLevel === 3 ? "amber" : "orange"}>
                        Risque {p.riskLevel}/5 · {p.riskLabel}
                      </Badge>
                      {mine.map((r) => (
                        <Badge key={r.id} tone="slate">
                          {r.title.length > 28 ? r.title.slice(0, 28) + "…" : r.title} : {STATUS_LABEL[r.status]}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
      <Card className="mt-4" title="🔎 Comment vérifier qu'un intermédiaire est agréé par la FSC">
        <p className="text-sm text-muted">Avant de confier un sou à qui que ce soit : 5 minutes de vérification.</p>
        <Link href="/parcours/verifier" className="mt-2 inline-block font-semibold text-lagoon-700 underline">
          Lire le guide de vérification →
        </Link>
      </Card>
      <div className="mt-6">
        <Disclaimer />
      </div>
    </>
  );
}
