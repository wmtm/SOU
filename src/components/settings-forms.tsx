"use client";
import { useActionState } from "react";
import { saveSettings } from "@/app/actions/settings";
import { startForReal } from "@/app/actions/household";
import { btn, Field, inputCls, Notice } from "@/components/ui";

export function SettingsForm({ d }: { d: { name: string; monthly: string; fee: string; drift: number; stale: number; hosting: string } }) {
  const [state, action, pending] = useActionState(saveSettings, undefined);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <Field label="Nom du foyer">
        <input name="name" defaultValue={d.name} className={inputCls} />
      </Field>
      <Field label="Versement mensuel (Rs)">
        <input name="monthly" inputMode="decimal" defaultValue={d.monthly} className={inputCls} />
      </Field>
      <Field label="Alerte frais au-delà de (% d'un achat)">
        <input name="feeAlertPct" inputMode="decimal" defaultValue={d.fee} className={inputCls} />
      </Field>
      <Field label="Suggérer un rééquilibrage au-delà de (points d'écart)">
        <input name="driftAlertPts" type="number" min={1} max={50} defaultValue={d.drift} className={inputCls} />
      </Field>
      <Field label="Signaler un cours ancien après (jours)">
        <input name="stalePriceDays" type="number" min={1} max={365} defaultValue={d.stale} className={inputCls} />
      </Field>
      <Field label="Coût de l'hébergement de S.O.U. (USD / mois)" hint="Facture Render (+ Neon) : comptée dans la page Frais.">
        <input name="hostingCostUsd" inputMode="decimal" defaultValue={d.hosting} placeholder="Ex. 7" className={inputCls} />
      </Field>
      <div className="flex items-end">
        <button className={btn.primary + " w-full"} disabled={pending}>Enregistrer</button>
      </div>
      {state?.error && <div className="sm:col-span-2"><Notice tone="serious">{state.error}</Notice></div>}
      {state?.ok && <div className="sm:col-span-2"><Notice tone="success">{state.ok}</Notice></div>}
    </form>
  );
}

export function StartForRealForm() {
  const [state, action, pending] = useActionState(startForReal, undefined);
  return (
    <form action={action} className="space-y-2">
      <Field label="Pour confirmer, tapez OPULENTS">
        <input name="confirm" autoComplete="off" className={inputCls} />
      </Field>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      <button className={btn.coin} disabled={pending}>Effacer la démo et commencer pour de vrai</button>
    </form>
  );
}
