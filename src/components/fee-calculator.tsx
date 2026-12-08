"use client";
import { useMemo, useState } from "react";
import Decimal from "decimal.js";
import { feeFor, compareBatching, recommendedBatch, isFeeTooHigh, type FeeSchedule } from "@/lib/money/fees";
import { FEE_PRESETS } from "@/content/fee-presets";
import { fmtMoney, fmtPct, parseAmount } from "@/lib/money/format";
import { Field, inputCls, Notice, cx } from "@/components/ui";

const FIELD_LABELS: Record<keyof FeeSchedule, string> = {
  pct: "Commission (%)",
  pctMin: "Minimum de commission (Rs)",
  pctMax: "Maximum de commission (Rs)",
  fixed: "Frais fixes par opération (Rs)",
  pct2: "2e commission (%)",
  pct2Min: "Minimum 2e commission (Rs)",
  pct2Max: "Maximum 2e commission (Rs)",
  fxPct: "Marge de change estimée (%)",
};

export function FeeCalculator({ monthly, threshold, usdRate, factLinks }: { monthly: string; threshold: number; usdRate: number; factLinks: Record<string, { name: string; url: string; status: string }> }) {
  const [presetId, setPresetId] = useState(FEE_PRESETS[0].id);
  const preset = FEE_PRESETS.find((p) => p.id === presetId)!;
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [amount, setAmount] = useState(monthly);
  const [usd, setUsd] = useState(String(usdRate));

  const schedule = useMemo(() => {
    const base = preset.build(Number(parseAmount(usd) ?? usdRate));
    const s: FeeSchedule = { ...base };
    for (const k of preset.editable) {
      const v = overrides[`${presetId}.${k}`];
      if (v != null && v !== "") {
        const parsed = parseAmount(v);
        if (parsed != null) (s as Record<string, string>)[k] = parsed;
      }
    }
    return s;
  }, [preset, overrides, presetId, usd, usdRate]);

  const amt = parseAmount(amount) ?? "0";
  const one = feeFor(amt, schedule);
  const rows = compareBatching(parseAmount(monthly) ?? "2000", schedule);
  const rec = recommendedBatch(rows, threshold);
  const tooHigh = isFeeTooHigh(one, threshold);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Type de frais">
          <select value={presetId} onChange={(e) => setPresetId(e.target.value)} className={inputCls}>
            {FEE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Montant d'un achat (Rs)">
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
        </Field>
      </div>
      <p className="text-sm text-muted">{preset.explain}</p>
      <div className="flex flex-wrap gap-2 text-xs">
        {preset.factIds.map((id) => factLinks[id] && (
          <a key={id} href={factLinks[id].url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-paper px-2 py-1 underline ring-1 ring-line">
            {factLinks[id].name} {factLinks[id].status === "a_verifier" ? "· à vérifier" : "· confirmé"}
          </a>
        ))}
      </div>
      <details className="rounded-xl border border-line p-3">
        <summary className="cursor-pointer text-sm font-semibold">Ajuster les paramètres (avec la grille de VOTRE banque / courtier)</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {preset.id.startsWith("global") && (
            <Field label="Taux USD (Rs pour 1 USD)">
              <input inputMode="decimal" value={usd} onChange={(e) => setUsd(e.target.value)} className={inputCls} />
            </Field>
          )}
          {preset.editable.map((k) => (
            <Field key={k} label={FIELD_LABELS[k]}>
              <input
                inputMode="decimal"
                value={overrides[`${presetId}.${k}`] ?? (schedule[k] != null ? new Decimal(schedule[k]!).toDecimalPlaces(3).toString() : "")}
                onChange={(e) => setOverrides({ ...overrides, [`${presetId}.${k}`]: e.target.value })}
                className={inputCls}
              />
            </Field>
          ))}
        </div>
      </details>

      <div className={cx("rounded-2xl border p-4", tooHigh ? "border-amber-300 bg-warn-bg" : "border-emerald-200 bg-emerald-50")}>
        <div className="text-sm">Sur un achat de <strong>{fmtMoney(amt)}</strong> :</div>
        <div className="num mt-1 text-2xl font-bold">
          {fmtMoney(one.total)} de frais = {fmtPct(one.pctOfAmount, 2)}
        </div>
        <div className="mt-1 text-sm">
          Réellement investi : <strong>{fmtMoney(one.invested)}</strong>
          {one.fixedFee.gt(0) && ` · fixe ${fmtMoney(one.fixedFee)}`}
          {one.pctFee.gt(0) && ` · commission ${fmtMoney(one.pctFee)}`}
          {one.pct2Fee.gt(0) && ` · 2e commission ${fmtMoney(one.pct2Fee)}`}
          {one.fxFee.gt(0) && ` · change ${fmtMoney(one.fxFee)}`}
        </div>
        {tooHigh && (
          <p className="mt-2 text-sm font-semibold text-warn">
            ⚠︎ Au-dessus de votre seuil de {threshold} %. Mieux vaut mettre de côté et investir en une fois.
          </p>
        )}
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Mensuel ou groupé ? Le calcul pour {fmtMoney(monthly)} / mois</h3>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-left text-xs uppercase text-muted">
              <tr><th className="p-2">Rythme</th><th className="p-2 text-right">Montant investi</th><th className="p-2 text-right">Frais / fois</th><th className="p-2 text-right">Frais %</th><th className="p-2 text-right">Frais / an</th><th className="p-2 text-right">Économie / an</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.months} className={cx("border-t border-line", rec?.months === r.months && "bg-lagoon-50 font-semibold")}>
                  <td className="p-2">{r.label}{rec?.months === r.months && " ✓"}</td>
                  <td className="num p-2 text-right">{fmtMoney(r.batchAmount)}</td>
                  <td className="num p-2 text-right">{fmtMoney(r.feePerBatch)}</td>
                  <td className={cx("num p-2 text-right", r.pctOfAmount.gt(threshold) && "text-warn")}>{fmtPct(r.pctOfAmount, 2)}</td>
                  <td className="num p-2 text-right">{fmtMoney(r.feesPerYear)}</td>
                  <td className="num p-2 text-right">{r.savedPerYear.gt(0) ? fmtMoney(r.savedPerYear) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3">
          {rec ? (
            <Notice tone="info">
              Le rythme le plus fréquent qui reste sous {threshold} % de frais : <strong>{rec.label.toLowerCase()}</strong> ({fmtMoney(rec.batchAmount)} à chaque fois).
              En attendant, l'argent reste sur un compte d'épargne.
            </Notice>
          ) : (
            <Notice tone="warn">
              Même une fois par an, les frais dépassent {threshold} % avec ce budget. Pour ce parcours, envisagez une autre route (ex. plan d'épargne d'un fonds local) ou attendez d'avoir un montant plus important.
            </Notice>
          )}
        </div>
      </div>
    </div>
  );
}
