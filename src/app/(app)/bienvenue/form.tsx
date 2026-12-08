"use client";
import { useActionState, useState } from "react";
import { saveOnboarding } from "@/app/actions/onboarding";
import { RISK_QUESTIONS, MIX_LABELS } from "@/content/onboarding";
import { btn, Card, Field, inputCls, Notice } from "@/components/ui";
import type { TargetMix } from "@/db/schema";

type Defaults = { monthly: string; goal: string; years: number; emergency: string; emergencyMonths?: number; mix?: TargetMix };

export function OnboardingForm({ defaults }: { defaults: Defaults }) {
  const [state, action, pending] = useActionState(saveOnboarding, undefined);
  const [emergency, setEmergency] = useState(defaults.emergency);
  const [custom, setCustom] = useState(false);
  return (
    <form action={action} className="space-y-4">
      <Card title="1. Votre rapport au risque">
        <p className="mb-4 text-sm text-muted">Il n'y a pas de bonne réponse : répondez pour vous deux, honnêtement.</p>
        <div className="space-y-5">
          {RISK_QUESTIONS.map((q) => (
            <fieldset key={q.id}>
              <legend className="mb-2 font-medium">{q.q}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.choices.map((c) => (
                  <label key={c.label} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm has-[:checked]:border-lagoon-500 has-[:checked]:bg-lagoon-50">
                    <input type="radio" name={`q_${q.id}`} value={c.score} required className="accent-lagoon-600" />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </Card>

      <Card title="2. Le filet de sécurité">
        <fieldset>
          <legend className="mb-2 font-medium">Avez-vous un fonds d'urgence (3 à 6 mois de dépenses de côté) ?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              ["oui", "Oui, c'est fait"],
              ["en_cours", "On y travaille"],
              ["non", "Pas encore"],
            ].map(([v, l]) => (
              <label key={v} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm has-[:checked]:border-lagoon-500 has-[:checked]:bg-lagoon-50">
                <input type="radio" name="emergency" value={v} required defaultChecked={defaults.emergency === v} onChange={() => setEmergency(v)} className="accent-lagoon-600" />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
        {emergency && emergency !== "non" && (
          <div className="mt-3 max-w-xs">
            <Field label="Combien de mois de dépenses environ ?">
              <input name="emergencyMonths" type="number" min={0} max={36} defaultValue={defaults.emergencyMonths} className={inputCls} />
            </Field>
          </div>
        )}
        <p className="mt-3 text-sm text-muted">
          Pourquoi c'est important : investir, c'est accepter que la valeur baisse temporairement. Le fonds d'urgence vous évite de devoir vendre au mauvais moment
          si un imprévu arrive.
        </p>
      </Card>

      <Card title="3. Votre objectif">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Versement mensuel (MUR)" hint="Pour vous deux, ensemble.">
            <input name="monthly" inputMode="decimal" required defaultValue={defaults.monthly} className={inputCls} />
          </Field>
          <Field label="Revenu passif visé (MUR / mois)" hint="Ex. 1 000 = un abonnement internet.">
            <input name="goal" inputMode="decimal" defaultValue={defaults.goal} className={inputCls} />
          </Field>
          <Field label="D'ici combien d'années ?">
            <input name="years" type="number" min={1} max={60} defaultValue={defaults.years} className={inputCls} />
          </Field>
        </div>
      </Card>

      <Card title="4. Répartition cible (optionnel)">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="customMix" checked={custom} onChange={(e) => setCustom(e.target.checked)} className="h-4 w-4 accent-lagoon-600" />
          Je veux choisir ma répartition moi-même (sinon, S.O.U. propose un mélange selon votre profil).
        </label>
        {custom && (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(Object.keys(MIX_LABELS) as (keyof TargetMix)[]).map((k) => (
              <Field key={k} label={`${MIX_LABELS[k]} (%)`}>
                <input name={`mix_${k}`} type="number" min={0} max={100} defaultValue={defaults.mix?.[k] ?? 25} className={inputCls} />
              </Field>
            ))}
          </div>
        )}
      </Card>

      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      <button className={btn.primary} disabled={pending}>
        {pending ? "Enregistrement…" : "Voir notre profil"}
      </button>
    </form>
  );
}
