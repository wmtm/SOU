"use client";
import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { validatePlan, saveMinimums } from "@/app/actions/plan";
import { keepValues } from "@/components/keep-values";
import { btn, Field, inputCls, Notice, Badge } from "@/components/ui";
import { parseAmount, fmtMoney } from "@/lib/money/format";
import { planRow, splitContribution, PLAN_KEYS, type PlanKey, type Mix } from "@/lib/money/plan";

const LABEL: Record<PlanKey, string> = { gov: "Titres d'État", funds: "Fonds", local: "Actions locales (SEM)", global: "International" };

type Min = { value: string | null; source: "vous" | "frais" | "aucun"; explain: string; toVerify: boolean };

export function PlanForm({
  month,
  defaultAmount,
  defaultPots,
  current,
  target,
  minimums,
  validated,
  defaultNote,
}: {
  month: string;
  defaultAmount: string;
  defaultPots: Record<PlanKey, string>;
  current: Record<PlanKey, string>;
  target: Mix;
  minimums: Record<PlanKey, Min>;
  validated: boolean;
  defaultNote: string;
}) {
  const [state, action, pending] = useActionState(validatePlan, undefined);
  const [amount, setAmount] = useState(defaultAmount);
  const [pots, setPots] = useState(defaultPots);
  const rows = useMemo(() => {
    const a = parseAmount(amount) ?? "0";
    const shares = splitContribution(Number(a) >= 0 ? a : "0", target, current);
    return PLAN_KEYS.map((k) => planRow(k, shares[k], parseAmount(pots[k]) ?? "0", minimums[k].value));
  }, [amount, pots, target, current, minimums]);
  const toBuy = rows.filter((r) => r.action === "acheter");
  const setAside = rows.filter((r) => r.action === "mettre_de_cote");

  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-4">
      <input type="hidden" name="month" value={month} />
      <Field label="Notre versement ce mois (Rs)" hint="Votre montant habituel. Mettez 0 si vous sautez ce mois : cela arrive, et ce n'est pas grave.">
        <input name="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls + " sm:max-w-xs"} />
      </Field>

      <ul className="divide-y divide-line rounded-2xl border border-line">
        {rows.map((r) => (
          <li key={r.key} className="space-y-2 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="font-medium">
                {LABEL[r.key]} <span className="text-sm font-normal text-muted">· cible {target[r.key]} %</span>
              </span>
              <span className="text-sm">
                {r.action === "acheter" && (
                  <>
                    <Badge tone="green">Acheter</Badge> <strong className="num">{fmtMoney(r.amount, "MUR", 0)}</strong>
                  </>
                )}
                {r.action === "mettre_de_cote" && (
                  <>
                    <Badge tone="amber">Mettre de côté</Badge> total <span className="num">{fmtMoney(r.amount, "MUR", 0)}</span>
                  </>
                )}
                {r.action === "rien" && <span className="text-muted">Rien ce mois</span>}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div>
                <div className="text-xs text-muted">Part ce mois</div>
                <div className="num">{fmtMoney(r.share, "MUR", 0)}</div>
              </div>
              <div>
                <div className="text-xs text-muted">Minimum d'achat</div>
                <div className="num">
                  {r.minimum ? fmtMoney(r.minimum, "MUR", 0) : "aucun"}{" "}
                  {minimums[r.key].toVerify && minimums[r.key].source !== "vous" && <Badge tone="amber">à vérifier</Badge>}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs text-muted" htmlFor={`pot_${r.key}`}>Déjà de côté (Rs)</label>
                <input
                  id={`pot_${r.key}`}
                  name={`pot_${r.key}`}
                  inputMode="decimal"
                  value={pots[r.key]}
                  onChange={(e) => setPots({ ...pots, [r.key]: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            {r.action === "mettre_de_cote" && r.monthsToGo != null && <p className="text-xs text-muted">Encore environ {r.monthsToGo} mois à ce rythme avant un achat.</p>}
          </li>
        ))}
      </ul>

      <div className="rounded-2xl bg-lagoon-50 p-4 text-sm text-lagoon-900">
        {toBuy.length > 0 ? (
          <p>
            <strong>À acheter ce mois</strong>, vous-mêmes chez vos intermédiaires :{" "}
            {toBuy.map((r) => `${LABEL[r.key]} ${fmtMoney(r.amount, "MUR", 0)}`).join(" · ")}.
          </p>
        ) : (
          <p><strong>Rien à acheter ce mois.</strong> L'argent reste de côté, sur votre compte, jusqu'à atteindre un montant où les frais pèsent moins.</p>
        )}
        {setAside.length > 0 && (
          <p className="mt-1">
            Mis de côté : {setAside.map((r) => `${LABEL[r.key]} ${fmtMoney(r.amount, "MUR", 0)}`).join(" · ")}. Gardez-le bien à part (même compte, même nom) pour ne pas le dépenser.
          </p>
        )}
        <p className="mt-1 text-xs">
          Le partage remplit d'abord les routes en dessous de votre répartition cible, sans rien vendre. Les minimums évitent qu'un petit achat soit mangé par des frais fixes.
        </p>
      </div>

      <Field label="Note (optionnel)">
        <input name="note" defaultValue={defaultNote} className={inputCls} placeholder="Ex. bonus de fin d'année, mois sauté pour les vacances…" />
      </Field>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn.primary} disabled={pending}>{pending ? "Enregistrement…" : validated ? "Mettre à jour le plan" : "Valider le plan du mois"}</button>
        <Link href="/intermediaires" className={btn.ghost}>Nos intermédiaires</Link>
      </div>
    </form>
  );
}

export function MinimumsForm({ minimums }: { minimums: Record<PlanKey, Min & { computed: string | null }> }) {
  const [state, action, pending] = useActionState(saveMinimums, undefined);
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {PLAN_KEYS.map((k) => (
          <Field key={k} label={`${LABEL[k]} (Rs)`} hint={minimums[k].explain}>
            <input
              name={`min_${k}`}
              inputMode="decimal"
              defaultValue={minimums[k].source === "vous" ? (minimums[k].value ?? "") : ""}
              placeholder={minimums[k].computed ? `Calculé : ${minimums[k].computed}` : "Aucun"}
              className={inputCls}
            />
          </Field>
        ))}
      </div>
      <p className="text-xs text-muted">Laissez vide pour utiliser le minimum calculé à partir des frais (quand le barème est connu). Mettez 0 pour acheter chaque mois quoi qu'il arrive.</p>
      {state?.error && <Notice tone="serious">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <button className={btn.secondary} disabled={pending}>Enregistrer nos minimums</button>
    </form>
  );
}
