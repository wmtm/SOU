"use client";
import { useActionState, useState, startTransition, type FormEvent } from "react";

/** Submit without React's automatic form reset, so nothing typed is lost when the server refuses. */
function keepValues(action: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(fd));
  };
}
import { saveCharter, proposeDecision, decide } from "@/app/actions/charter";
import { btn, Field, inputCls, Notice } from "@/components/ui";
import { BEFORE_SELLING, COOLING_CHOICES, DECISION_KINDS } from "@/lib/charter";

const MIX_FIELDS = [
  { key: "gov", label: "Titres d'État" },
  { key: "funds", label: "Fonds" },
  { key: "local", label: "Actions locales" },
  { key: "global", label: "International" },
] as const;

type CharterValues = {
  why?: string;
  horizonYears?: number;
  maxDropPct?: number;
  emergencyRule?: string | null;
  rules?: string[] | null;
  needsBoth?: string[] | null;
  coolingHours?: number;
};

export function CharterForm({ initial, submitLabel }: { initial?: CharterValues; submitLabel: string }) {
  const [state, action, pending] = useActionState(saveCharter, undefined);
  const f = state?.fields;
  const v = initial ?? {};
  const [cooling, setCooling] = useState(String(v.coolingHours ?? 24));
  const needs = f ? (f.needsBoth ?? "").split(",") : (v.needsBoth ?? DECISION_KINDS.map((k) => k.key));
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-4">
      <Field label="Pourquoi investissons-nous ?" hint="En vos mots, une ou deux phrases. Ex. « Avoir un petit revenu régulier dans 15 ans, sans toucher à notre épargne de sécurité. »">
        <textarea name="why" rows={3} required defaultValue={f?.why ?? v.why ?? ""} className={inputCls} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Notre horizon (années)" hint="Combien de temps cet argent peut rester placé.">
          <input name="horizonYears" type="number" min={1} max={60} required defaultValue={f?.horizonYears ?? v.horizonYears ?? 10} className={inputCls} />
        </Field>
        <Field label="Baisse acceptée sans vendre (%)" hint="Si le portefeuille perd ce pourcentage, nous ne vendons pas dans la panique.">
          <input name="maxDropPct" type="number" min={5} max={80} required defaultValue={f?.maxDropPct ?? v.maxDropPct ?? 20} className={inputCls} />
        </Field>
      </div>
      <Field label="Notre règle en cas d'urgence (optionnel)" hint="Ex. « On puise d'abord dans le fonds d'urgence, jamais dans le portefeuille. »">
        <textarea name="emergencyRule" rows={2} defaultValue={f?.emergencyRule ?? v.emergencyRule ?? ""} className={inputCls} />
      </Field>
      <Field label="Nos autres règles (une par ligne, optionnel)" hint="Ex. « Pas plus de 20 % sur une seule entreprise. »">
        <textarea name="rules" rows={4} defaultValue={f?.rules ?? (v.rules ?? []).join("\n")} className={inputCls} />
      </Field>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">Décisions qui demandent nos deux accords</legend>
        <div className="flex flex-wrap gap-2">
          {DECISION_KINDS.map((k) => (
            <label key={k.key} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm">
              <input type="checkbox" name="needsBoth" value={k.key} defaultChecked={needs.includes(k.key)} className="h-4 w-4 accent-lagoon-600" />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Pause avant d'agir" hint="Le temps minimum entre la proposition et l'opération, même si l'autre approuve tout de suite.">
        <select name="coolingHours" value={cooling} onChange={(e) => setCooling(e.target.value)} className={inputCls}>
          {COOLING_CHOICES.map((h) => (
            <option key={h} value={h}>{h < 168 ? `${h} heures` : "7 jours"}</option>
          ))}
        </select>
      </Field>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      <button className={btn.primary} disabled={pending}>{pending ? "Enregistrement…" : submitLabel}</button>
      <p className="text-xs text-muted">Enregistrer vaut votre signature. La nouvelle version s'applique quand l'autre membre du foyer l'a signée aussi.</p>
    </form>
  );
}

type Inst = { id: string; name: string };

export function DecisionForm({
  kind,
  instruments,
  currentMix,
  presetInstrument,
}: {
  kind: string;
  instruments: Inst[];
  currentMix: Record<string, number> | null;
  presetInstrument?: string;
}) {
  const [state, action, pending] = useActionState(proposeDecision, undefined);
  const f = state?.fields;
  const [share, setShare] = useState("tout");
  const [instrumentId, setInstrumentId] = useState(presetInstrument ?? "");
  const [mix, setMix] = useState<Record<string, number>>(currentMix ?? { gov: 25, funds: 25, local: 25, global: 25 });
  const total = Object.values(mix).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-4">
      <input type="hidden" name="kind" value={kind} />
      {kind === "vente" && (
        <>
          <Field label="Placement à vendre">
            <select name="instrumentId" required value={instrumentId} onChange={(e) => setInstrumentId(e.target.value)} className={inputCls}>
              <option value="">— Choisir —</option>
              {instruments.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>
          </Field>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-1 text-sm font-medium">Quelle part ?</legend>
            {[
              ["tout", "Tout"],
              ["partie", "Une partie"],
            ].map(([k, l]) => (
              <label key={k} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm">
                <input type="radio" name="share" value={k} checked={share === k} onChange={() => setShare(k)} className="h-4 w-4 accent-lagoon-600" />
                {l}
              </label>
            ))}
          </fieldset>
          {share === "partie" && (
            <Field label="Quantité (parts / actions)">
              <input name="quantity" inputMode="decimal" defaultValue={f?.quantity} className={inputCls} />
            </Field>
          )}
        </>
      )}
      {kind === "retrait" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Montant (Rs)">
            <input name="amount" inputMode="decimal" required defaultValue={f?.amount} className={inputCls} />
          </Field>
          <Field label="Pour quoi faire ?">
            <input name="purpose" defaultValue={f?.purpose} className={inputCls} placeholder="Ex. réparation de la voiture" />
          </Field>
        </div>
      )}
      {kind === "repartition" && (
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Nouvelle répartition cible (total 100 %)</legend>
          <div className="grid gap-3 sm:grid-cols-4">
            {MIX_FIELDS.map((f) => (
              <Field key={f.key} label={`${f.label} (%)`}>
                <input
                  name={`mix_${f.key}`}
                  type="number"
                  min={0}
                  max={100}
                  value={mix[f.key] ?? 0}
                  onChange={(e) => setMix({ ...mix, [f.key]: Number(e.target.value) })}
                  className={inputCls}
                />
              </Field>
            ))}
          </div>
          <p className={total === 100 ? "text-sm text-muted" : "text-sm font-semibold text-orange-700"}>Total : {total} %</p>
        </fieldset>
      )}
      {kind !== "repartition" && (
        <fieldset className="space-y-2 rounded-2xl border border-line bg-white p-4">
          <legend className="px-1 text-sm font-semibold">Avant de proposer, honnêtement</legend>
          {BEFORE_SELLING.map((q, i) => (
            <label key={i} className="flex items-start gap-2 text-sm">
              <input type="checkbox" name={`check_${i}`} defaultChecked={f?.[`check_${i}`] === "on"} className="mt-1 h-4 w-4 accent-lagoon-600" />
              <span>{q}</span>
            </label>
          ))}
          <p className="text-xs text-muted">Cochez chaque point une fois que vous y avez réfléchi. Il n'y a pas de mauvaise réponse : le but est de ne pas décider sur le coup de l'émotion.</p>
        </fieldset>
      )}
      <Field label="Pourquoi maintenant ?" hint="L'autre membre du foyer lira cette raison avant de répondre.">
        <textarea name="reason" rows={3} required defaultValue={f?.reason} className={inputCls} />
      </Field>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      <button className={btn.primary} disabled={pending}>{pending ? "Envoi…" : "Proposer à l'autre membre du foyer"}</button>
    </form>
  );
}

export function DecideForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(decide, undefined);
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <Field label="Un mot pour l'autre (obligatoire en cas de refus)">
        <textarea name="note" rows={2} className={inputCls} />
      </Field>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <div className="flex flex-wrap gap-2">
        <button name="verdict" value="approuvee" className={btn.primary} disabled={pending}>✅ J'approuve</button>
        <button name="verdict" value="refusee" className={btn.secondary} disabled={pending}>✋ Je refuse</button>
      </div>
    </form>
  );
}
