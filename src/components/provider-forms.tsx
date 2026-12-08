"use client";
import { useActionState, useEffect, useRef } from "react";
import { saveProvider, saveContact, deleteProvider, deleteContact } from "@/app/actions/providers";
import { btn, Field, inputCls, Notice } from "@/components/ui";
import { PROVIDER_KINDS } from "@/content/email-templates";
import { ROUTE_SHORT, type Route } from "@/content/parcours";

type ProviderValues = {
  id?: string;
  name?: string;
  kind?: string;
  routes?: string[];
  licenceRef?: string | null;
  licenceCheckedOn?: string | null;
  website?: string | null;
  generalEmail?: string | null;
  phone?: string | null;
  clientRef?: string | null;
  notes?: string | null;
};

export function ProviderForm({ initial }: { initial?: ProviderValues }) {
  const [state, action, pending] = useActionState(saveProvider, undefined);
  const v = initial ?? {};
  return (
    <form action={action} className="space-y-3">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nom de l'établissement">
          <input name="name" required defaultValue={v.name ?? ""} placeholder="Ex. nom exact figurant sur le registre FSC" className={inputCls} />
        </Field>
        <Field label="Type">
          <select name="kind" defaultValue={v.kind ?? "courtier"} className={inputCls}>
            {PROVIDER_KINDS.map((k) => (
              <option key={k.value} value={k.value}>{k.label}</option>
            ))}
          </select>
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">Parcours concernés</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ROUTE_SHORT) as Route[]).map((r) => (
            <label key={r} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm">
              <input type="checkbox" name="routes" value={r} defaultChecked={v.routes?.includes(r)} className="h-4 w-4 accent-lagoon-600" />
              {ROUTE_SHORT[r]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="N° de licence (FSC / BoM)" hint="Tel que lu sur le registre officiel.">
          <input name="licenceRef" defaultValue={v.licenceRef ?? ""} className={inputCls} />
        </Field>
        <Field label="Vérifié sur le registre le">
          <input type="date" name="licenceCheckedOn" defaultValue={v.licenceCheckedOn ?? ""} className={inputCls} />
        </Field>
        <Field label="Site web">
          <input name="website" type="url" defaultValue={v.website ?? ""} placeholder="https://…" className={inputCls} />
        </Field>
        <Field label="E-mail général">
          <input name="generalEmail" type="email" defaultValue={v.generalEmail ?? ""} className={inputCls} />
        </Field>
        <Field label="Téléphone">
          <input name="phone" type="tel" defaultValue={v.phone ?? ""} className={inputCls} />
        </Field>
        <Field label="Notre référence client" hint="Numéro de client ou de compte. Jamais de mot de passe.">
          <input name="clientRef" defaultValue={v.clientRef ?? ""} className={inputCls} />
        </Field>
      </div>
      <Field label="Notes">
        <textarea name="notes" rows={2} defaultValue={v.notes ?? ""} className={inputCls} />
      </Field>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <button className={btn.primary} disabled={pending}>{v.id ? "Enregistrer la fiche" : "Ajouter l'intermédiaire"}</button>
    </form>
  );
}

type ContactValues = { id?: string; name?: string; role?: string | null; email?: string | null; phone?: string | null; notes?: string | null; isPrimary?: boolean };

export function ContactForm({ providerId, initial, compact = false }: { providerId: string; initial?: ContactValues; compact?: boolean }) {
  const [state, action, pending] = useActionState(saveContact, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const v = initial ?? {};
  useEffect(() => {
    if (state?.ok && !v.id) formRef.current?.reset();
  }, [state, v.id]);
  return (
    <form ref={formRef} action={action} className="space-y-3">
      <input type="hidden" name="providerId" value={providerId} />
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <div className={compact ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
        <Field label="Nom">
          <input name="name" required defaultValue={v.name ?? ""} className={inputCls} />
        </Field>
        <Field label="Rôle">
          <input name="role" defaultValue={v.role ?? ""} placeholder="Chargé·e de clientèle, back-office…" className={inputCls} />
        </Field>
        <Field label="E-mail">
          <input name="email" type="email" defaultValue={v.email ?? ""} className={inputCls} />
        </Field>
        <Field label="Téléphone">
          <input name="phone" type="tel" defaultValue={v.phone ?? ""} className={inputCls} />
        </Field>
      </div>
      <Field label="Notes">
        <input name="notes" defaultValue={v.notes ?? ""} placeholder="Ex. répond plutôt le matin" className={inputCls} />
      </Field>
      <label className="flex min-h-[44px] items-center gap-2 text-sm">
        <input type="checkbox" name="isPrimary" defaultChecked={v.isPrimary} className="h-4 w-4 accent-lagoon-600" />
        Contact principal (proposé en premier dans les brouillons)
      </label>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <div className="flex flex-wrap gap-2">
        <button className={btn.primary} disabled={pending}>{v.id ? "Enregistrer" : "Ajouter le contact"}</button>
      </div>
    </form>
  );
}

export function DeleteContactButton({ id, name }: { id: string; name: string }) {
  return (
    <form
      action={deleteContact}
      onSubmit={(e) => {
        if (!confirm(`Retirer le contact ${name} ?`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className={btn.ghost + " text-loss"}>Retirer ce contact</button>
    </form>
  );
}

export function DeleteProviderForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(deleteProvider, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <Field label="Tapez « supprimer » pour confirmer" hint="Supprime la fiche et ses contacts. Les comptes rattachés sont conservés. Le journal garde la trace.">
        <input name="confirm" autoComplete="off" className={inputCls} />
      </Field>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      <button className={btn.secondary + " text-loss"} disabled={pending}>Supprimer la fiche</button>
    </form>
  );
}
