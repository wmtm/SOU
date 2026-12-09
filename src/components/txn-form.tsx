"use client";
import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { saveTxn } from "@/app/actions/portfolio";
import { TXN_TYPES, CURRENCIES } from "@/content/labels";
import { btn, Field, inputCls, Notice } from "@/components/ui";
import { parseAmount, fmtPct } from "@/lib/money/format";

type Opt = { id: string; name: string; currency: string; route: string };
type Values = Record<string, string | boolean | null | undefined>;
export type CharterGate = {
  version: number;
  needs: string[];
  maxDropPct: number;
  decisions: { id: string; kind: string; summary: string; instrumentId: string | null; ready: boolean; wait: string }[];
};

export function TxnForm({
  instruments,
  accounts,
  fx,
  feeAlertPct,
  initial,
  charter,
  presetDecision,
}: {
  instruments: Opt[];
  accounts: Opt[];
  fx: Record<string, string>;
  feeAlertPct: number;
  initial?: Values;
  charter?: CharterGate | null;
  presetDecision?: string;
}) {
  const [state, action, pending] = useActionState(saveTxn, undefined);
  const v = (k: string) => (state?.fields?.[k] ?? (initial?.[k] as string | undefined) ?? "") as string;
  const [type, setType] = useState(v("type") || "achat");
  const [currency, setCurrency] = useState(v("currency") || "MUR");
  const [fxRate, setFxRate] = useState(v("fxRate") || (currency === "MUR" ? "1" : fx[currency] ?? ""));
  const [qty, setQty] = useState(v("quantity"));
  const [price, setPrice] = useState(v("price"));
  const [fees, setFees] = useState(v("fees"));
  const today = new Date().toISOString().slice(0, 10);
  const [decisionId, setDecisionId] = useState(v("decisionId") || presetDecision || "");
  const [outside, setOutside] = useState(state?.fields?.horsCharte === "on");
  const gated = !initial?.id && charter != null && charter.needs.includes(type);
  const usable = charter?.decisions.filter((d) => d.kind === type) ?? [];

  const isTrade = ["achat", "vente", "echeance"].includes(type);
  const hasInstrument = !["depot", "retrait", "change"].includes(type);
  const feePct = useMemo(() => {
    const q = Number(parseAmount(qty) ?? 0);
    const p = Number(parseAmount(price) ?? 0);
    const f = Number(parseAmount(fees) ?? 0);
    return q * p > 0 && f > 0 ? (f / (q * p)) * 100 : null;
  }, [qty, price, fees]);
  const help = TXN_TYPES.find((t) => t.key === type)?.help;

  function onCurrency(c: string) {
    setCurrency(c);
    setFxRate(c === "MUR" ? "1" : fx[c] ?? "");
  }

  return (
    <form action={action} className="space-y-4">
      {initial?.id && <input type="hidden" name="id" value={String(initial.id)} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type" hint={help}>
          <select name="type" value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
            {TXN_TYPES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input type="date" name="date" required max={today} defaultValue={v("date") || today} className={inputCls} />
        </Field>
        <Field label="Compte" hint={<Link href="/portefeuille/comptes" className="underline">Gérer les comptes</Link>}>
          <select name="accountId" defaultValue={v("accountId")} className={inputCls}>
            <option value="">— Aucun / directement depuis la banque —</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.currency})
              </option>
            ))}
          </select>
        </Field>
        {hasInstrument && (
          <Field label={isTrade ? "Placement" : "Placement (optionnel)"} hint={<Link href="/portefeuille/comptes" className="underline">Ajouter un placement</Link>}>
            <select
              name="instrumentId"
              defaultValue={v("instrumentId")}
              required={isTrade}
              onChange={(e) => {
                const i = instruments.find((x) => x.id === e.target.value);
                if (i) onCurrency(i.currency);
              }}
              className={inputCls}
            >
              <option value="">—</option>
              {instruments.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.currency})
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Devise">
          <select name="currency" value={currency} onChange={(e) => onCurrency(e.target.value)} className={inputCls}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        {currency !== "MUR" && (
          <Field label={`Taux de change (Rs pour 1 ${currency})`} hint="Le taux du jour de l'opération : il est enregistré avec la transaction.">
            <input name="fxRate" inputMode="decimal" required value={fxRate} onChange={(e) => setFxRate(e.target.value)} className={inputCls} />
          </Field>
        )}
        {isTrade ? (
          <>
            <Field label={type === "echeance" ? "Quantité remboursée (nominal)" : "Quantité (nombre de parts / actions)"}>
              <input name="quantity" inputMode="decimal" required value={qty} onChange={(e) => setQty(e.target.value)} className={inputCls} />
            </Field>
            <Field label={`Prix unitaire (${currency})`} hint={type === "echeance" ? "Pour une obligation remboursée au pair : 1 par roupie de nominal." : undefined}>
              <input name="price" inputMode="decimal" required value={price} onChange={(e) => setPrice(e.target.value)} className={inputCls} />
            </Field>
          </>
        ) : (
          <Field label={type === "dividende" || type === "interet" ? `Montant BRUT (${currency})` : type === "change" ? `Montant converti (${currency})` : `Montant (${currency})`}>
            <input name="amount" inputMode="decimal" required defaultValue={v("amount")} className={inputCls} />
          </Field>
        )}
        {type === "change" && (
          <>
            <Field label="Montant obtenu">
              <input name="counterAmount" inputMode="decimal" required defaultValue={v("counterAmount")} className={inputCls} />
            </Field>
            <Field label="Devise obtenue">
              <select name="counterCurrency" defaultValue={v("counterCurrency") || "USD"} className={inputCls}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </>
        )}
        {type !== "frais" && type !== "impot" && (
          <Field label={`Frais (${currency})`} hint="Courtage, commission, frais d'entrée… 0 si aucun.">
            <input name="fees" inputMode="decimal" value={fees} onChange={(e) => setFees(e.target.value)} className={inputCls} />
          </Field>
        )}
        {(type === "dividende" || type === "interet" || type === "vente") && (
          <Field label={`Impôt retenu à la source (${currency})`} hint="Ex. retenue américaine sur un dividende d'ETF.">
            <input name="tax" inputMode="decimal" defaultValue={v("tax")} className={inputCls} />
          </Field>
        )}
        {(type === "dividende" || type === "interet") && (
          <Field label="Pays d'origine du revenu (code à 2 lettres)" hint="MU, US, IE… utile pour le récapitulatif fiscal.">
            <input name="country" maxLength={2} defaultValue={v("country")} className={inputCls + " uppercase"} />
          </Field>
        )}
      </div>
      {["achat", "dividende", "interet", "frais"].includes(type) && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="externalFunding" defaultChecked={Boolean(initial?.externalFunding) || state?.fields?.externalFunding === "on"} className="mt-1 h-4 w-4 accent-lagoon-600" />
          <span>
            {type === "achat" || type === "frais"
              ? "Payé directement depuis notre compte bancaire (compte comme un nouvel apport, ex. plan d'épargne d'un fonds)."
              : "Versé directement sur notre compte bancaire (sort du portefeuille)."}
          </span>
        </label>
      )}
      <Field label="Note (optionnel)">
        <input name="note" defaultValue={v("note")} className={inputCls} placeholder="Ex. N° d'avis d'opéré" />
      </Field>
      {feePct != null && type === "achat" && (
        <Notice tone={feePct > feeAlertPct ? "warn" : "success"}>
          Frais : <strong>{fmtPct(feePct, 2)}</strong> du montant acheté.{" "}
          {feePct > feeAlertPct
            ? `C'est au-dessus de votre seuil de ${feeAlertPct} %. Regrouper vos achats (trimestre, semestre) réduirait ce poids — voir le calculateur de frais.`
            : "C'est sous votre seuil d'alerte. 👍"}
        </Notice>
      )}
      {gated && charter && (
        <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <p className="font-semibold">📜 Votre charte (version {charter.version}) demande vos deux accords pour cette opération.</p>
          <p>
            Vous avez écrit accepter une baisse jusqu'à <strong>{charter.maxDropPct} %</strong> sans vendre.{" "}
            <Link href="/charte" className="underline">Relire la charte</Link>
          </p>
          {usable.length > 0 ? (
            <Field label="Décision approuvée correspondante">
              <select name="decisionId" value={decisionId} onChange={(e) => setDecisionId(e.target.value)} className={inputCls}>
                <option value="">— Choisir —</option>
                {usable.map((d) => (
                  <option key={d.id} value={d.id} disabled={!d.ready}>
                    {d.summary} {d.ready ? "" : `(pause : ${d.wait})`}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <p>
              Aucune décision approuvée pour l'instant.{" "}
              <Link href={`/charte/decisions/nouvelle?type=${type}`} className="font-semibold underline">Proposer la décision à l'autre</Link> : une pause de 24 h s'applique.
            </p>
          )}
          {!decisionId && (
            <div className="space-y-2">
              <label className="flex items-start gap-2">
                <input type="checkbox" name="horsCharte" checked={outside} onChange={(e) => setOutside(e.target.checked)} className="mt-1 h-4 w-4 accent-lagoon-600" />
                <span>Enregistrer hors charte (par exemple : l'opération est déjà faite chez le courtier). Ce sera signalé dans le journal.</span>
              </label>
              {outside && (
                <Field label="Pourquoi sans accord préalable ?">
                  <input name="horsCharteReason" defaultValue={v("horsCharteReason")} className={inputCls} />
                </Field>
              )}
            </div>
          )}
        </div>
      )}
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      <div className="flex gap-2">
        <button className={btn.primary} disabled={pending}>
          {pending ? "Enregistrement…" : initial?.id ? "Enregistrer les modifications" : "Ajouter la transaction"}
        </button>
        <Link href="/portefeuille/transactions" className={btn.ghost}>
          Annuler
        </Link>
      </div>
    </form>
  );
}
