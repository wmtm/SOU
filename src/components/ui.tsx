import Link from "next/link";
import type { ReactNode } from "react";
import Decimal from "decimal.js";
import { fmtMoney, fmtPct } from "@/lib/money/format";
import { GLOSSARY_BY_SLUG } from "@/content/glossary";
import { FACTS_BY_ID } from "@/content/facts";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Card({ children, className, title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={cx("rounded-2xl border border-line bg-card p-4 shadow-[0_1px_0_rgba(0,0,0,0.02)] sm:p-5", className)}>
      {(title || action) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Every page answers: where are we, what's next, what do I need to do? */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-lagoon-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]";
export const btn = {
  primary: cx(btnBase, "bg-lagoon-600 text-white hover:bg-lagoon-700"),
  secondary: cx(btnBase, "border border-line bg-white text-ink hover:bg-lagoon-50"),
  ghost: cx(btnBase, "text-lagoon-700 hover:bg-lagoon-50"),
  danger: cx(btnBase, "border border-loss/40 bg-white text-loss hover:bg-loss-bg"),
  coin: cx(btnBase, "bg-coin-300 text-ink hover:bg-coin-500 hover:text-white"),
};

export function ButtonLink({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: keyof typeof btn }) {
  return (
    <Link href={href} className={btn[variant]}>
      {children}
    </Link>
  );
}

const tones: Record<string, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-300",
  blue: "bg-blue-50 text-blue-800 ring-blue-200",
  amber: "bg-amber-50 text-amber-900 ring-amber-200",
  violet: "bg-violet-50 text-violet-800 ring-violet-200",
  teal: "bg-lagoon-50 text-lagoon-700 ring-lagoon-100",
  orange: "bg-loss-bg text-loss ring-orange-200",
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  gold: "bg-coin-100 text-coin-700 ring-coin-300",
};

export function Badge({ children, tone = "slate", className }: { children: ReactNode; tone?: string; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone] ?? tones.slate, className)}>
      {children}
    </span>
  );
}

export function Stat({ label, value, hint, tone }: { label: ReactNode; value: ReactNode; hint?: ReactNode; tone?: "gain" | "loss" }) {
  return (
    <div className="min-w-0">
      <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className={cx("num mt-1 truncate text-2xl font-bold sm:text-[1.7rem]", tone === "gain" && "text-gain", tone === "loss" && "text-loss")}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
    </div>
  );
}

/** Signed amount with arrow + colour (never colour alone). */
export function Delta({ value, currency = "MUR", pct, className }: { value: Decimal | null | undefined; currency?: string; pct?: Decimal | null; className?: string }) {
  if (value == null) return <span className="text-muted">—</span>;
  const pos = value.gt(0);
  const neg = value.lt(0);
  return (
    <span className={cx("num inline-flex flex-wrap items-center gap-x-1 font-semibold", pos && "text-gain", neg && "text-loss", !pos && !neg && "text-muted", className)}>
      <span aria-hidden="true">{pos ? "▲" : neg ? "▼" : "•"}</span>
      <span className="whitespace-nowrap">
        {pos ? "+" : ""}
        {fmtMoney(value, currency)}
      </span>
      {pct != null && <span className="whitespace-nowrap font-normal opacity-80">({fmtPct(pct, 1, true)})</span>}
      <span className="sr-only">{pos ? "gain" : neg ? "perte" : "stable"}</span>
    </span>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white/60 p-6 text-center">
      <div className="mx-auto mb-2 text-3xl" aria-hidden="true">🪙</div>
      <h3 className="font-semibold">{title}</h3>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Notice({ children, tone = "info", title }: { children: ReactNode; tone?: "info" | "warn" | "serious" | "success"; title?: string }) {
  const s = {
    info: "border-lagoon-100 bg-lagoon-50 text-lagoon-900",
    warn: "border-amber-200 bg-warn-bg text-warn",
    serious: "border-orange-200 bg-loss-bg text-ink",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  }[tone];
  return (
    <div className={cx("rounded-xl border p-3 text-sm", s)} role={tone === "warn" || tone === "serious" ? "alert" : undefined}>
      {title && <div className="mb-0.5 font-semibold">{title}</div>}
      {children}
    </div>
  );
}

/** Financial term with a « ? » linking to the glossary. */
export function Term({ slug, children }: { slug: string; children?: ReactNode }) {
  const g = GLOSSARY_BY_SLUG[slug];
  return (
    <span className="whitespace-nowrap">
      {children ?? g?.term}
      <Link
        href={`/apprendre/glossaire#${slug}`}
        title={g ? `${g.term} : ${g.def}` : "Glossaire"}
        className="ml-0.5 inline-flex h-4 w-4 -translate-y-1 items-center justify-center rounded-full bg-lagoon-100 text-[10px] font-bold text-lagoon-700 no-underline hover:bg-lagoon-500 hover:text-white"
        aria-label={`Définition : ${g?.term ?? slug}`}
      >
        ?
      </Link>
    </span>
  );
}

/** Small source reference with status + date, for any fact shown in the UI. */
export function FactRef({ id, inline = false }: { id: string; inline?: boolean }) {
  const f = FACTS_BY_ID[id];
  if (!f) return null;
  return (
    <span className={cx("text-xs text-muted", inline ? "" : "mt-1 block")}>
      <a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-lagoon-700">
        Source : {f.sourceName}
      </a>{" "}
      · vérifié le {new Date(f.lastChecked).toLocaleDateString("fr-FR")}{" "}
      {f.status === "a_verifier" ? <Badge tone="amber">à vérifier</Badge> : <Badge tone="teal">confirmé</Badge>}
    </span>
  );
}

export function FactCard({ id }: { id: string }) {
  const f = FACTS_BY_ID[id];
  if (!f) return null;
  return (
    <div className="rounded-xl border border-line bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="text-sm font-semibold">{f.title}</div>
        {f.status === "a_verifier" ? <Badge tone="amber">à vérifier</Badge> : <Badge tone="teal">confirmé</Badge>}
      </div>
      <p className="mt-1 text-sm leading-relaxed text-ink/90">{f.text}</p>
      {f.note && <p className="mt-1 text-xs text-warn">⚠︎ {f.note}</p>}
      <div className="mt-2 text-xs text-muted">
        <a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-lagoon-700">
          {f.sourceName}
        </a>
        {f.more?.map((m) => (
          <span key={m.url}>
            {" · "}
            <a href={m.url} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-lagoon-700">
              {m.name}
            </a>
          </span>
        ))}
        <span> · dernière vérification : {new Date(f.lastChecked).toLocaleDateString("fr-FR")}</span>
      </div>
    </div>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: ReactNode; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <label className="block" htmlFor={htmlFor}>
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base text-ink placeholder:text-slate-400 focus:border-lagoon-500 focus:outline-none focus:ring-2 focus:ring-lagoon-100 min-h-[44px]";

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <p className={cx("text-xs text-muted", compact ? "" : "rounded-xl border border-line bg-white p-3")}>
      <strong>Outil éducatif, pas un conseil financier.</strong> S.O.U. vous aide à apprendre et à suivre vos placements. Il ne recommande aucun produit
      et ne déplace jamais d'argent. Pour une décision importante, consultez un conseiller agréé par la FSC.
    </p>
  );
}

export function ProgressBar({ value, max = 100, label }: { value: number; max?: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-lagoon-50" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full bg-lagoon-500 transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function SubHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {subtitle && <p className="mt-0.5 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Horizontal bar used for allocation / income charts (accessible: value is in text too). */
export function Bar({ label, value, max, display, tone = "lagoon", marker }: { label: ReactNode; value: number; max: number; display: ReactNode; tone?: "lagoon" | "coin" | "gain" | "loss"; marker?: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const color = { lagoon: "bg-lagoon-500", coin: "bg-coin-500", gain: "bg-gain", loss: "bg-loss" }[tone];
  const markerPct = marker != null && max > 0 ? Math.max(0, Math.min(100, (marker / max) * 100)) : null;
  return (
    <div>
      <div className="mb-1 flex justify-between gap-2 text-sm">
        <span>{label}</span>
        <span className="num font-medium">{display}</span>
      </div>
      <div className="relative h-3 w-full rounded-full bg-lagoon-50">
        <div className={cx("h-full rounded-full", color)} style={{ width: `${pct}%` }} />
        {markerPct != null && <div className="absolute -top-1 h-5 w-0.5 bg-ink" style={{ left: `${markerPct}%` }} title="Cible" />}
      </div>
    </div>
  );
}
