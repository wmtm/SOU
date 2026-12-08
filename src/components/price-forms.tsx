"use client";
import { useActionState } from "react";
import { savePrice, saveFx } from "@/app/actions/prices";
import { btn, inputCls, Notice } from "@/components/ui";

export function PriceForm({ instrumentId, currency }: { instrumentId: string; currency: string }) {
  const [state, action, pending] = useActionState(savePrice, undefined);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="instrumentId" value={instrumentId} />
      <label className="text-xs">
        <span className="sr-only">Date</span>
        <input type="date" name="date" defaultValue={today} max={today} className={inputCls + " !min-h-[40px] !py-1.5 text-sm"} />
      </label>
      <label className="text-xs">
        <span className="sr-only">Nouveau cours ({currency})</span>
        <input name="value" inputMode="decimal" required placeholder={`Cours (${currency})`} className={inputCls + " !min-h-[40px] w-32 !py-1.5 text-sm"} />
      </label>
      <button className={btn.secondary + " !min-h-[40px] !py-1.5"} disabled={pending}>
        OK
      </button>
      {state?.error && <span className="w-full"><Notice tone="serious">{state.error}</Notice></span>}
      {state?.ok && <span className="w-full text-xs text-lagoon-700">✓ {state.ok}</span>}
    </form>
  );
}

export function FxForm() {
  const [state, action, pending] = useActionState(saveFx, undefined);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-4">
      <select name="currency" className={inputCls} aria-label="Devise">
        {["USD", "EUR", "GBP", "ZAR"].map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <input type="date" name="date" defaultValue={today} max={today} className={inputCls} aria-label="Date" />
      <input name="rate" inputMode="decimal" required placeholder="Rs pour 1 unité" className={inputCls} aria-label="Taux" />
      <button className={btn.primary} disabled={pending}>Enregistrer</button>
      {state?.error && <div className="sm:col-span-4"><Notice tone="serious">{state.error}</Notice></div>}
      {state?.ok && <div className="text-sm text-lagoon-700 sm:col-span-4">✓ {state.ok}</div>}
    </form>
  );
}
