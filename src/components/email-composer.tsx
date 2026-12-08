"use client";
import { useMemo, useState } from "react";
import { logDraft } from "@/app/actions/providers";
import { btn, Field, inputCls, Notice, cx } from "@/components/ui";
import { EMAIL_TEMPLATES, TEMPLATE_BY_ID, looksLikeSecret, mailtoUrl, EMAIL_RE } from "@/content/email-templates";

export type ComposerProvider = {
  id: string;
  name: string;
  kind: string;
  clientRef: string | null;
  generalEmail: string | null;
  contacts: { id: string; name: string; role: string | null; email: string | null; isPrimary: boolean }[];
  accounts: { id: string; name: string; reference: string | null }[];
};

/** Some mail apps cut mailto: links beyond ~2000 characters. */
const MAILTO_SOFT_LIMIT = 1900;

export function EmailComposer({
  providers,
  senders,
  initialProvider,
  initialContact,
  initialTemplate,
}: {
  providers: ComposerProvider[];
  senders: string;
  initialProvider?: string;
  initialContact?: string;
  initialTemplate?: string;
}) {
  const [providerId, setProviderId] = useState(initialProvider && providers.some((p) => p.id === initialProvider) ? initialProvider : providers[0]?.id ?? "");
  const provider = providers.find((p) => p.id === providerId);
  const defaultContacts = (p?: ComposerProvider, preferred?: string) => {
    if (!p) return [];
    if (preferred && p.contacts.some((c) => c.id === preferred)) return [preferred];
    const primary = p.contacts.find((c) => c.isPrimary) ?? p.contacts[0];
    return primary ? [primary.id] : [];
  };
  const [contactIds, setContactIds] = useState<string[]>(() => defaultContacts(provider, initialContact));
  const [useGeneral, setUseGeneral] = useState(false);
  const [templateId, setTemplateId] = useState(initialTemplate && TEMPLATE_BY_ID[initialTemplate] ? initialTemplate : "grille-tarifaire");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [accountId, setAccountId] = useState(provider?.accounts[0]?.id ?? "");
  const [override, setOverride] = useState<{ subject: string; body: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const tpl = TEMPLATE_BY_ID[templateId] ?? EMAIL_TEMPLATES[0];
  const selected = provider?.contacts.filter((c) => contactIds.includes(c.id)) ?? [];
  const account = provider?.accounts.find((a) => a.id === accountId);

  const generated = useMemo(
    () =>
      tpl.build({
        salutationName: selected.length === 1 ? selected[0].name : "",
        senders,
        providerName: provider?.name ?? "",
        clientRef: provider?.clientRef ?? "",
        accountRef: account?.reference ?? "",
        fields,
      }),
    [tpl, selected, senders, provider, account, fields],
  );
  const subject = override?.subject ?? generated.subject;
  const body = override?.body ?? generated.body;

  const to = [...selected.map((c) => c.email).filter((e): e is string => !!e && EMAIL_RE.test(e)), ...(useGeneral && provider?.generalEmail ? [provider.generalEmail] : [])];
  const missingEmail = selected.filter((c) => !c.email);
  const secret = looksLikeSecret(subject + "\n" + body);
  const missingRequired = tpl.fields.filter((fl) => fl.required && !fields[fl.key]?.trim());
  const href = mailtoUrl(to, subject, body);
  const tooLong = href.length > MAILTO_SOFT_LIMIT;

  function pickProvider(id: string) {
    const p = providers.find((x) => x.id === id);
    setProviderId(id);
    setContactIds(defaultContacts(p));
    setAccountId(p?.accounts[0]?.id ?? "");
    setUseGeneral(false);
  }

  function record(how: "messagerie" | "copie") {
    if (!provider) return;
    logDraft({ providerId: provider.id, contactIds, templateId: tpl.id, subject, how }).catch(() => {});
  }

  async function copy() {
    await navigator.clipboard.writeText(`À : ${to.join(", ")}\nObjet : ${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
    record("copie");
  }

  if (!provider) return <Notice>Ajoutez d&apos;abord un intermédiaire et au moins un contact.</Notice>;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="min-w-0 space-y-4">
        <Field label="Intermédiaire">
          <select value={providerId} onChange={(e) => pickProvider(e.target.value)} className={inputCls}>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </Field>

        <fieldset>
          <legend className="mb-1 text-sm font-medium">Destinataires</legend>
          {provider.contacts.length === 0 && !provider.generalEmail && <p className="text-sm text-muted">Aucun contact pour cet intermédiaire.</p>}
          <div className="space-y-1">
            {provider.contacts.map((c) => (
              <label key={c.id} className="flex min-h-[44px] items-center gap-3 rounded-xl border border-line bg-white px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={contactIds.includes(c.id)}
                  onChange={(e) => setContactIds((ids) => (e.target.checked ? [...ids, c.id] : ids.filter((x) => x !== c.id)))}
                  className="h-4 w-4 accent-lagoon-600"
                />
                <span className="min-w-0">
                  <span className="font-medium">{c.name}</span> {c.isPrimary && <span title="Contact principal">⭐</span>}
                  <span className="block truncate text-xs text-muted">{[c.role, c.email ?? "pas d'e-mail"].filter(Boolean).join(" · ")}</span>
                </span>
              </label>
            ))}
            {provider.generalEmail && (
              <label className="flex min-h-[44px] items-center gap-3 rounded-xl border border-line bg-white px-3 py-2 text-sm">
                <input type="checkbox" checked={useGeneral} onChange={(e) => setUseGeneral(e.target.checked)} className="h-4 w-4 accent-lagoon-600" />
                <span className="min-w-0">
                  <span className="font-medium">Adresse générale</span>
                  <span className="block truncate text-xs text-muted">{provider.generalEmail}</span>
                </span>
              </label>
            )}
          </div>
        </fieldset>

        <Field label="Modèle">
          <select
            value={templateId}
            onChange={(e) => {
              setTemplateId(e.target.value);
              setOverride(null);
            }}
            className={inputCls}
          >
            {EMAIL_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-muted">{tpl.when}</span>
        </Field>

        {provider.accounts.length > 0 && (
          <Field label="Compte concerné">
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={inputCls}>
              <option value="">— aucun —</option>
              {provider.accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}{a.reference ? ` (${a.reference})` : ""}</option>
              ))}
            </select>
          </Field>
        )}

        {tpl.fields.map((fl) => (
          <Field key={fl.key} label={<>{fl.label}{fl.required && <span className="text-loss"> *</span>}</>}>
            {fl.long ? (
              <textarea rows={4} value={fields[fl.key] ?? ""} placeholder={fl.placeholder} onChange={(e) => { setFields({ ...fields, [fl.key]: e.target.value }); setOverride(null); }} className={inputCls} />
            ) : (
              <input value={fields[fl.key] ?? ""} placeholder={fl.placeholder} onChange={(e) => { setFields({ ...fields, [fl.key]: e.target.value }); setOverride(null); }} className={inputCls} />
            )}
          </Field>
        ))}
      </div>

      <div className="min-w-0 space-y-3">
        {tpl.warning && <Notice tone="warn">{tpl.warning}</Notice>}
        <Field label="Objet">
          <input value={subject} onChange={(e) => setOverride({ subject: e.target.value, body })} className={inputCls} />
        </Field>
        <Field label="Message" hint={override ? undefined : "Vous pouvez modifier le texte librement avant de l'envoyer."}>
          <textarea value={body} rows={16} onChange={(e) => setOverride({ subject, body: e.target.value })} className={cx(inputCls, "font-[inherit] leading-relaxed")} />
        </Field>
        {override && (
          <button type="button" onClick={() => setOverride(null)} className={btn.ghost}>
            ↺ Revenir au texte du modèle
          </button>
        )}

        {secret && (
          <Notice tone="serious" title="On dirait un mot de passe ou un code">
            Ne mettez jamais de mot de passe, code PIN, code SMS ou code de sécurité dans un e-mail, même à votre courtier. Aucun intermédiaire sérieux ne vous les demandera.
          </Notice>
        )}
        {missingEmail.length > 0 && (
          <Notice tone="warn">
            Pas d&apos;adresse e-mail pour {missingEmail.map((c) => c.name).join(", ")}. Ajoutez-la sur la fiche de l&apos;intermédiaire.
          </Notice>
        )}
        {to.length === 0 && <Notice tone="warn">Aucun destinataire avec une adresse e-mail : vous pourrez la saisir dans votre messagerie.</Notice>}
        {missingRequired.length > 0 && <Notice>À compléter : {missingRequired.map((f) => f.label.toLowerCase()).join(", ")}.</Notice>}
        {tooLong && <Notice tone="warn">Message long : certaines messageries coupent le texte. Utilisez plutôt « Copier » puis collez-le.</Notice>}

        <div className="flex flex-wrap gap-2">
          <a
            href={secret ? undefined : href}
            aria-disabled={secret}
            onClick={(e) => {
              if (secret) {
                e.preventDefault();
                return;
              }
              record("messagerie");
            }}
            className={cx(btn.primary, secret && "pointer-events-none opacity-50")}
          >
            ✉️ Ouvrir dans ma messagerie
          </a>
          <button type="button" onClick={copy} disabled={secret} className={btn.secondary}>
            {copied ? "✓ Copié" : "Copier le texte"}
          </button>
        </div>
        <p className="text-xs text-muted">
          S.O.U. n&apos;envoie rien : le brouillon s&apos;ouvre dans votre propre messagerie, vous relisez et cliquez sur « Envoyer ». Le journal note seulement qu&apos;un e-mail a été préparé (objet et destinataires, pas le texte).
        </p>
      </div>
    </div>
  );
}
