import Link from "next/link";
import { notFound } from "next/navigation";
import { requireHousehold } from "@/lib/session";
import { LESSONS, lessonBySlug } from "@/content/lessons";
import { GLOSSARY_BY_SLUG } from "@/content/glossary";
import { Card, Notice, Disclaimer } from "@/components/ui";
import { Quiz } from "@/components/quiz";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return { title: lessonBySlug((await params).slug)?.title ?? "Leçon" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  await requireHousehold();
  const l = lessonBySlug((await params).slug);
  if (!l) notFound();
  const idx = LESSONS.findIndex((x) => x.slug === l.slug);
  const next = LESSONS[idx + 1];
  const prev = LESSONS[idx - 1];
  return (
    <article className="mx-auto max-w-2xl">
      <p className="mb-2 text-sm">
        <Link href="/apprendre" className="text-lagoon-700 underline">
          ← Toutes les leçons
        </Link>
      </p>
      <div className="text-sm text-muted">
        Leçon {idx + 1}/{LESSONS.length} · {l.minutes} min de lecture
      </div>
      <h1 className="mb-4 font-[family-name:var(--font-display)] text-3xl font-bold text-lagoon-900">
        {l.emoji} {l.title}
      </h1>
      <div className="prose-sou text-[1.05rem]">
        {renderBody(l.body)}
      </div>
      <div className="my-6">
        <Notice tone="success" title="À retenir">
          {l.takeaway}
        </Notice>
      </div>
      {l.related && l.related.length > 0 && (
        <p className="mb-6 text-sm text-muted">
          Mots-clés :{" "}
          {l.related.map((s, i) => (
            <span key={s}>
              {i > 0 && ", "}
              <Link href={`/apprendre/glossaire#${s}`} className="underline">
                {GLOSSARY_BY_SLUG[s]?.term ?? s}
              </Link>
            </span>
          ))}
        </p>
      )}
      <Card title="🧩 Petit quiz">
        <Quiz slug={l.slug} questions={l.quiz} />
      </Card>
      <nav className="mt-6 flex justify-between text-sm" aria-label="Leçons">
        {prev ? <Link href={`/apprendre/${prev.slug}`} className="underline">← {prev.title}</Link> : <span />}
        {next ? <Link href={`/apprendre/${next.slug}`} className="font-semibold text-lagoon-700 underline">{next.title} →</Link> : <span />}
      </nav>
      <div className="mt-8">
        <Disclaimer compact />
      </div>
    </article>
  );
}

function renderBody(body: string[]) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (k: number) => {
    if (list.length) {
      out.push(<ul key={`ul${k}`}>{list.map((x, i) => <li key={i}>{x}</li>)}</ul>);
      list = [];
    }
  };
  body.forEach((b, i) => {
    if (b.startsWith("- ")) list.push(b.slice(2));
    else {
      flush(i);
      out.push(b.startsWith("## ") ? <h3 key={i}>{b.slice(3)}</h3> : <p key={i}>{b}</p>);
    }
  });
  flush(body.length);
  return out;
}
