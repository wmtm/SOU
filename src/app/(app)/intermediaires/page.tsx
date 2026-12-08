import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { loadProviders, type ProviderFull } from "@/lib/providers";
import { PageHeader, Card, Badge, EmptyState, Notice, ButtonLink, btn, cx } from "@/components/ui";
import { ProviderForm, ContactForm, DeleteContactButton } from "@/components/provider-forms";
import { PROVIDER_KINDS, PROVIDER_KIND_LABEL } from "@/content/email-templates";
import { ROUTE_SHORT, type Route } from "@/content/parcours";
import { fmtDate } from "@/lib/money/format";

export const metadata = { title: "Intermédiaires" };

const SORTS = [
  { value: "nom", label: "Par nom" },
  { value: "type", label: "Par type" },
  { value: "parcours", label: "Par parcours" },
] as const;

type Group = { key: string; title: string; items: ProviderFull[] };

function group(providers: ProviderFull[], sort: string): Group[] {
  if (sort === "type") {
    return PROVIDER_KINDS.map((k) => ({ key: k.value, title: k.label, items: providers.filter((p) => p.kind === k.value) })).filter((g) => g.items.length);
  }
  if (sort === "parcours") {
    const groups: Group[] = (Object.keys(ROUTE_SHORT) as Route[]).map((r) => ({ key: r, title: ROUTE_SHORT[r], items: providers.filter((p) => p.routes.includes(r)) }));
    groups.push({ key: "aucun", title: "Sans parcours", items: providers.filter((p) => p.routes.length === 0) });
    return groups.filter((g) => g.items.length);
  }
  return [{ key: "all", title: "", items: providers }];
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { household } = await requireHousehold();
  const all = await loadProviders(household.id);
  const sort = SORTS.some((s) => s.value === sp.tri) ? sp.tri! : "nom";
  const q = (sp.q ?? "").trim().toLowerCase();
  const filtered = q
    ? all.filter((p) => [p.name, p.notes, ...p.contacts.flatMap((c) => [c.name, c.role, c.email])].some((x) => x?.toLowerCase().includes(q)))
    : all;
  const groups = group(filtered, sort);
  const qs = (extra: Record<string, string>) => {
    const u = new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), tri: sort, ...extra });
    return `/intermediaires?${u}`;
  };

  return (
    <>
      <PageHeader
        title="Intermédiaires"
        subtitle="Vos courtiers, banques et gestionnaires, leurs contacts, et des e-mails prêts à envoyer. Coordonnées uniquement : jamais d'identifiants ni de mots de passe."
      >
        <ButtonLink href="/intermediaires/ecrire">✉️ Écrire un e-mail</ButtonLink>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Trier" className="flex flex-wrap gap-2">
          {SORTS.map((s) => (
            <Link key={s.value} href={qs({ tri: s.value })} aria-current={sort === s.value ? "page" : undefined} className={cx("rounded-full px-3 py-1.5 text-sm ring-1 ring-inset", sort === s.value ? "bg-lagoon-600 text-white ring-lagoon-600" : "bg-white text-ink ring-line hover:bg-lagoon-50")}>
              {s.label}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" action="/intermediaires">
          <input type="hidden" name="tri" value={sort} />
          <label className="sr-only" htmlFor="q">Rechercher</label>
          <input id="q" name="q" defaultValue={sp.q ?? ""} placeholder="Nom, contact, e-mail…" className="min-h-[44px] w-full rounded-xl border border-line bg-white px-3 text-sm sm:w-64" />
          <button className={btn.secondary}>Chercher</button>
        </form>
      </div>

      {all.length === 0 ? (
        <EmptyState title="Aucun intermédiaire pour l'instant">
          Ajoutez votre banque, votre courtier ou votre gestionnaire de fonds, après avoir vérifié son agrément sur le{" "}
          <Link href="/parcours/verifier" className="underline">registre de la FSC</Link>.
        </EmptyState>
      ) : filtered.length === 0 ? (
        <Notice>Rien ne correspond à « {sp.q} ».</Notice>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.key}>
              {g.title && <h2 className="mb-2 text-lg font-semibold text-lagoon-900">{g.title} <span className="text-sm font-normal text-muted">({g.items.length})</span></h2>}
              <div className="grid gap-4 lg:grid-cols-2">
                {g.items.map((p) => (
                  <ProviderCard key={`${g.key}-${p.id}`} p={p} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Card className="mt-6">
        <details>
          <summary className="cursor-pointer font-semibold text-lagoon-700">+ Ajouter un intermédiaire</summary>
          <div className="mt-3">
            <Notice tone="info">Avant d&apos;ajouter un intermédiaire, vérifiez qu&apos;il est agréé : <Link href="/parcours/verifier" className="underline">comment vérifier</Link>.</Notice>
            <div className="mt-3"><ProviderForm /></div>
          </div>
        </details>
      </Card>
    </>
  );
}

function ProviderCard({ p }: { p: ProviderFull }) {
  return (
    <Card
      title={<Link href={`/intermediaires/${p.id}`} className="hover:underline">{p.name}</Link>}
      action={<Badge tone="teal">{PROVIDER_KIND_LABEL[p.kind] ?? p.kind}</Badge>}
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
        {p.routes.map((r) => (
          <Badge key={r}>{ROUTE_SHORT[r as Route] ?? r}</Badge>
        ))}
        {p.licenceCheckedOn ? (
          <Badge tone="green">Agrément vérifié le {fmtDate(p.licenceCheckedOn)}</Badge>
        ) : (
          <Link href="/parcours/verifier"><Badge tone="amber">Agrément à vérifier</Badge></Link>
        )}
        {p.demo && <Badge tone="amber">démo</Badge>}
      </div>
      {(p.website || p.generalEmail || p.phone) && (
        <p className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
          {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer" className="text-lagoon-700 underline">Site web ↗</a>}
          {p.generalEmail && <a href={`mailto:${p.generalEmail}`} className="text-lagoon-700 underline">{p.generalEmail}</a>}
          {p.phone && <a href={`tel:${p.phone.replace(/\s/g, "")}`} className="text-lagoon-700 underline">{p.phone}</a>}
        </p>
      )}
      <ul className="divide-y divide-line rounded-xl border border-line bg-white">
        {p.contacts.length === 0 && <li className="p-3 text-sm text-muted">Pas encore de contact.</li>}
        {p.contacts.map((c) => (
          <li key={c.id} className="p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-medium">{c.name} {c.isPrimary && <span title="Contact principal" aria-label="contact principal">⭐</span>}</div>
                <div className="text-xs text-muted">{c.role}</div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-sm">
                  {c.email && <span className="break-all">{c.email}</span>}
                  {c.phone && <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="text-lagoon-700 underline">{c.phone}</a>}
                </div>
              </div>
              <Link href={`/intermediaires/ecrire?p=${p.id}&c=${c.id}`} className={btn.secondary}>✉️ Écrire</Link>
            </div>
            <details className="mt-2">
              <summary className="cursor-pointer text-sm text-lagoon-700">Modifier</summary>
              <div className="mt-2 space-y-2">
                <ContactForm providerId={p.id} initial={c} compact />
                <DeleteContactButton id={c.id} name={c.name} />
              </div>
            </details>
          </li>
        ))}
      </ul>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-semibold text-lagoon-700">+ Ajouter un contact</summary>
        <div className="mt-2"><ContactForm providerId={p.id} compact /></div>
      </details>
    </Card>
  );
}
