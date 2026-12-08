import Link from "next/link";
import { GLOSSARY } from "@/content/glossary";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Glossaire" };

export default function Page() {
  const sorted = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, "fr"));
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/apprendre" className="text-lagoon-700 underline">
          ← Apprendre
        </Link>
      </p>
      <PageHeader title="Glossaire" subtitle="Tous les mots un peu barbares de la finance, en clair. Le petit « ? » dans l'application renvoie ici." />
      <dl className="space-y-3">
        {sorted.map((g) => (
          <div key={g.slug} id={g.slug} className="scroll-mt-20 rounded-2xl border border-line bg-white p-4 target:border-lagoon-500 target:ring-2 target:ring-lagoon-100">
            <dt className="font-semibold">{g.term}</dt>
            <dd className="mt-1 text-sm text-ink/90">
              {g.def}
              {g.lesson && (
                <>
                  {" "}
                  <Link href={`/apprendre/${g.lesson}`} className="text-lagoon-700 underline">
                    Leçon liée
                  </Link>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
