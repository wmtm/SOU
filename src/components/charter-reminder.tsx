import Link from "next/link";
import { Card } from "@/components/ui";

type C = { version: number; why: string; horizonYears: number; maxDropPct: number; emergencyRule: string | null; rules: string[] | null };

/** Shown before any sale, withdrawal or change of target mix. */
export function CharterReminder({ charter }: { charter: C }) {
  return (
    <Card title={`📜 Notre charte (version ${charter.version})`}>
      <blockquote className="border-l-4 border-lagoon-300 pl-3 text-lg italic">{charter.why}</blockquote>
      <ul className="mt-3 space-y-1 text-sm">
        <li>Horizon : <strong>{charter.horizonYears} ans</strong>.</li>
        <li>
          Nous acceptons une baisse jusqu'à <strong>{charter.maxDropPct} %</strong> sans vendre. Une baisse n'est une perte réelle que si l'on vend.
        </li>
        {charter.emergencyRule && <li>En cas d'urgence : {charter.emergencyRule}</li>}
        {(charter.rules ?? []).map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm">
        <Link href="/charte" className="text-lagoon-700 underline">Relire toute la charte</Link>
      </p>
    </Card>
  );
}
