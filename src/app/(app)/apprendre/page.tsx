import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireHousehold } from "@/lib/session";
import { LESSONS } from "@/content/lessons";
import { PageHeader, Card, Badge, ProgressBar } from "@/components/ui";

export const metadata = { title: "Apprendre" };

export default async function Page() {
  const { user } = await requireHousehold();
  const progress = await db.select().from(schema.lessonProgress).where(eq(schema.lessonProgress.userId, user.id));
  const done = (slug: string) => progress.find((p) => p.lessonSlug === slug);
  const count = LESSONS.filter((l) => done(l.slug)).length;
  const next = LESSONS.find((l) => !done(l.slug));
  return (
    <>
      <PageHeader title="Apprendre" subtitle="Des leçons de 2–3 minutes, dans l'ordre. Chacune se termine par un petit quiz.">
        <Link href="/apprendre/glossaire" className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold hover:bg-lagoon-50">
          📖 Glossaire
        </Link>
      </PageHeader>
      <Card className="mb-4">
        <div className="mb-2 flex justify-between text-sm">
          <span>
            Votre progression : <strong>{count}/{LESSONS.length}</strong> leçons
          </span>
          {next && (
            <Link href={`/apprendre/${next.slug}`} className="font-semibold text-lagoon-700 underline">
              Continuer : {next.title} →
            </Link>
          )}
        </div>
        <ProgressBar value={count} max={LESSONS.length} label="Leçons terminées" />
      </Card>
      <ol className="grid gap-3 md:grid-cols-2">
        {LESSONS.map((l, i) => {
          const d = done(l.slug);
          return (
            <li key={l.slug}>
              <Link href={`/apprendre/${l.slug}`} className="flex h-full items-start gap-3 rounded-2xl border border-line bg-white p-4 hover:border-lagoon-500">
                <span className="text-2xl" aria-hidden="true">{l.emoji}</span>
                <div className="min-w-0">
                  <div className="text-xs text-muted">Leçon {i + 1} · {l.minutes} min</div>
                  <div className="font-semibold">{l.title}</div>
                  <div className="mt-1 text-sm text-muted">{l.takeaway}</div>
                  {d && (
                    <Badge tone="teal" className="mt-2">
                      ✓ lue{d.quizScore != null ? ` · quiz ${d.quizScore}/${d.quizTotal}` : ""}
                    </Badge>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}
