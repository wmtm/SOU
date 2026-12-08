"use client";
import { useActionState } from "react";
import { addAccount, addInstrument } from "@/app/actions/portfolio";
import { btn, Field, inputCls, Notice } from "@/components/ui";
import { KINDS, CURRENCIES } from "@/content/labels";
import { ROUTE_LABELS, type Route } from "@/content/parcours";

const routes = Object.keys(ROUTE_LABELS) as Route[];

export function AccountForm() {
  const [state, action, pending] = useActionState(addAccount, undefined);
  return (
    <form action={action} className="space-y-3">
      <Field label="Nom du compte">
        <input name="name" required placeholder="Ex. Compte courtier + CDS" className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Parcours">
          <select name="route" className={inputCls}>
            {routes.map((r) => (
              <option key={r} value={r}>{ROUTE_LABELS[r]}</option>
            ))}
          </select>
        </Field>
        <Field label="Devise">
          <select name="currency" className={inputCls}>
            {CURRENCIES.map((c) => (<option key={c}>{c}</option>))}
          </select>
        </Field>
      </div>
      <Field label="Établissement">
        <input name="provider" className={inputCls} />
      </Field>
      <Field label="N° de compte / référence" hint="Jamais de mot de passe ni de code d'accès.">
        <input name="reference" className={inputCls} />
      </Field>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <button className={btn.primary} disabled={pending}>Ajouter le compte</button>
    </form>
  );
}

export function InstrumentForm() {
  const [state, action, pending] = useActionState(addInstrument, undefined);
  return (
    <form action={action} className="space-y-3">
      <Field label="Nom">
        <input name="name" required placeholder="Ex. ETF Monde, Obligation d'épargne 2026…" className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Symbole (optionnel)">
          <input name="symbol" className={inputCls + " uppercase"} />
        </Field>
        <Field label="Type">
          <select name="kind" className={inputCls}>
            {KINDS.map((k) => (<option key={k.key} value={k.key}>{k.label}</option>))}
          </select>
        </Field>
        <Field label="Parcours">
          <select name="route" className={inputCls}>
            {routes.map((r) => (<option key={r} value={r}>{ROUTE_LABELS[r]}</option>))}
          </select>
        </Field>
        <Field label="Devise de cotation">
          <select name="currency" className={inputCls}>
            {CURRENCIES.map((c) => (<option key={c}>{c}</option>))}
          </select>
        </Field>
        <Field label="Risque (1 à 5)" hint="1 = titre d'État ; 5 = action seule très volatile.">
          <input name="riskLevel" type="number" min={1} max={5} defaultValue={3} className={inputCls} />
        </Field>
        <Field label="Pays (code)">
          <input name="country" maxLength={2} placeholder="MU" className={inputCls + " uppercase"} />
        </Field>
        <Field label="Échéance (obligations)">
          <input name="maturityDate" type="date" className={inputCls} />
        </Field>
        <Field label="Taux du coupon (% / an)">
          <input name="couponRate" inputMode="decimal" className={inputCls} />
        </Field>
      </div>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <button className={btn.primary} disabled={pending}>Ajouter le placement</button>
    </form>
  );
}
