"use client";
import { useActionState, useEffect, useRef } from "react";
import { saveNews, saveInfoUrl } from "@/app/actions/news";
import { btn, Field, inputCls, Notice } from "@/components/ui";
import { NEWS_CATEGORIES } from "@/content/news";

export function NewsForm({ instruments, defaultInstrument }: { instruments: { id: string; name: string }[]; defaultInstrument?: string }) {
  const [state, action, pending] = useActionState(saveNews, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form ref={ref} action={action} className="space-y-3">
      <Field label="Titre">
        <input name="title" required maxLength={300} placeholder="Ex. Résultats semestriels : chiffre d'affaires en hausse" className={inputCls} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Placement concerné">
          <select name="instrumentId" defaultValue={defaultInstrument ?? ""} className={inputCls}>
            <option value="">— général / marché —</option>
            {instruments.map((i) => (
              <option key={i.id} value={i.id}>{i.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Catégorie">
          <select name="category" defaultValue="perspectives" className={inputCls}>
            {NEWS_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.icon} {c.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Lien">
          <input name="url" type="url" placeholder="https://…" className={inputCls} />
        </Field>
        <Field label="Source">
          <input name="source" placeholder="Communiqué officiel, journal…" className={inputCls} />
        </Field>
        <Field label="Date de publication">
          <input name="publishedOn" type="date" max={today} defaultValue={today} className={inputCls} />
        </Field>
      </div>
      <Field label="Ce qu'on en retient" hint="En vos mots, en 2–3 phrases. Distinguez les faits (chiffres publiés) des prévisions.">
        <textarea name="summary" rows={3} maxLength={2000} className={inputCls} />
      </Field>
      <label className="flex min-h-[44px] items-center gap-2 text-sm">
        <input type="checkbox" name="pinned" className="h-4 w-4 accent-lagoon-600" />
        Mettre « à la une »
      </label>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <button className={btn.primary} disabled={pending}>Enregistrer</button>
    </form>
  );
}

export function InfoUrlForm({ instrumentId, value }: { instrumentId: string; value: string | null }) {
  const [state, action, pending] = useActionState(saveInfoUrl, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="instrumentId" value={instrumentId} />
      <Field label="Page officielle à suivre" hint="Relations investisseurs, fiche du fonds, page de l'émetteur.">
        <input name="infoUrl" type="url" defaultValue={value ?? ""} placeholder="https://…" className={inputCls} />
      </Field>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <button className={btn.secondary} disabled={pending}>Enregistrer le lien</button>
    </form>
  );
}
