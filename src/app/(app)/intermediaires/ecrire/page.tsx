import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { loadProviders, sendersLine } from "@/lib/providers";
import { PageHeader, Card, EmptyState, ButtonLink } from "@/components/ui";
import { EmailComposer, type ComposerProvider } from "@/components/email-composer";

export const metadata = { title: "Écrire un e-mail" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { household, members } = await requireHousehold();
  const providers = await loadProviders(household.id);
  const data: ComposerProvider[] = providers.map((p) => ({
    id: p.id,
    name: p.name,
    kind: p.kind,
    clientRef: p.clientRef,
    generalEmail: p.generalEmail,
    contacts: p.contacts.map((c) => ({ id: c.id, name: c.name, role: c.role, email: c.email, isPrimary: c.isPrimary })),
    accounts: p.accounts.map((a) => ({ id: a.id, name: a.name, reference: a.reference })),
  }));

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/intermediaires" className="text-lagoon-700 underline">← Intermédiaires</Link></p>
      <PageHeader title="Écrire un e-mail" subtitle="Choisissez un modèle, complétez, relisez : le brouillon s'ouvre dans votre messagerie, il ne reste qu'à cliquer sur « Envoyer »." />
      {data.length === 0 ? (
        <EmptyState title="Aucun intermédiaire" action={<ButtonLink href="/intermediaires">Ajouter un intermédiaire</ButtonLink>}>
          Ajoutez d&apos;abord une fiche et un contact.
        </EmptyState>
      ) : (
        <Card>
          <EmailComposer providers={data} senders={sendersLine(members)} initialProvider={sp.p} initialContact={sp.c} initialTemplate={sp.m} />
        </Card>
      )}
    </>
  );
}
