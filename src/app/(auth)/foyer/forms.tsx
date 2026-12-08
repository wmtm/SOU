"use client";
import { useActionState } from "react";
import { createHousehold, joinHousehold } from "@/app/actions/household";
import { btn, Field, inputCls, Notice } from "@/components/ui";

export function FoyerForms() {
  const [cState, create, cPending] = useActionState(createHousehold, undefined);
  const [jState, join, jPending] = useActionState(joinHousehold, undefined);
  return (
    <div className="space-y-6">
      <form action={create} className="space-y-3 rounded-xl border border-line p-4">
        <h2 className="font-semibold">Créer notre foyer</h2>
        <Field label="Nom du foyer">
          <input name="name" defaultValue="Notre foyer" className={inputCls} />
        </Field>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="demo" defaultChecked className="mt-1 h-4 w-4 accent-lagoon-600" />
          <span>
            <strong>Explorer d'abord avec des données de démo</strong> (recommandé). Vous pourrez tout effacer et commencer pour de vrai depuis les Réglages.
          </span>
        </label>
        {cState?.error && <Notice tone="serious">{cState.error}</Notice>}
        <button className={btn.primary + " w-full"} disabled={cPending}>
          Créer le foyer
        </button>
      </form>
      <form action={join} className="space-y-3 rounded-xl border border-line p-4">
        <h2 className="font-semibold">Rejoindre le foyer de mon/ma partenaire</h2>
        <Field label="Code d'invitation" hint="Visible dans Réglages → Foyer, sur le compte de votre partenaire.">
          <input name="code" required className={inputCls + " uppercase tracking-widest"} autoComplete="off" />
        </Field>
        {jState?.error && <Notice tone="serious">{jState.error}</Notice>}
        <button className={btn.secondary + " w-full"} disabled={jPending}>
          Rejoindre
        </button>
      </form>
    </div>
  );
}
