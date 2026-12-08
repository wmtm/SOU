import { requireHousehold } from "@/lib/session";
import { loadInstruments, loadLatestPrices, loadLatestFx, daysSince } from "@/lib/data";
import { PageHeader, Card, Badge, Notice, EmptyState, ButtonLink, FactRef, Term } from "@/components/ui";
import { PriceForm, FxForm } from "@/components/price-forms";
import { fmtMoney, fmtDate, fmtNumber } from "@/lib/money/format";
import { ROUTE_SHORT, type Route } from "@/content/parcours";

export const metadata = { title: "Cours & change" };

export default async function Page() {
  const { household: h } = await requireHousehold();
  const [instruments, prices, fx] = await Promise.all([loadInstruments(h.id), loadLatestPrices(h.id), loadLatestFx(h.id)]);
  const staleCount = instruments.filter((i) => !prices[i.id] || daysSince(prices[i.id].date) > h.stalePriceDays).length;
  return (
    <>
      <PageHeader
        title="Cours & change"
        subtitle={`Dernier prix connu de chaque placement, et taux de change. Un cours de plus de ${h.stalePriceDays} jours est signalé.`}
      />
      <div className="mb-4">
        <Notice tone="info" title="Saisie manuelle pour l'instant">
          Les cours automatiques (actions/ETF internationaux et taux de change) arrivent en phase 2. Pour la Bourse de Maurice, les fonds locaux (<Term slug="vl">VL</Term>) et les
          obligations, la saisie reste manuelle : recopiez le cours depuis votre relevé, le site de la SEM ou la fiche du fonds.
        </Notice>
      </div>
      {staleCount > 0 && (
        <div className="mb-4">
          <Notice tone="warn">{staleCount} cours à mettre à jour (plus de {h.stalePriceDays} jours ou jamais saisis).</Notice>
        </div>
      )}
      <Card title="Placements" className="mb-4">
        {instruments.length === 0 ? (
          <EmptyState title="Aucun placement" action={<ButtonLink href="/portefeuille/comptes">Ajouter un placement</ButtonLink>} />
        ) : (
          <ul className="divide-y divide-line">
            {instruments.map((i) => {
              const pr = prices[i.id];
              const age = pr ? daysSince(pr.date) : null;
              const stale = age == null || age > h.stalePriceDays;
              return (
                <li key={i.id} className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <div className="font-medium">
                      {i.name} {i.symbol && <span className="text-muted">({i.symbol})</span>}
                    </div>
                    <div className="text-sm">
                      <span className="num font-semibold">{pr ? fmtMoney(pr.value, i.currency, 2) : "—"}</span>{" "}
                      <span className="text-muted">
                        · {ROUTE_SHORT[i.route as Route]} · dernière mise à jour : {pr ? fmtDate(pr.date) : "jamais"} ({pr?.source ?? "—"})
                      </span>{" "}
                      {stale && <Badge tone="amber">⏰ {age == null ? "à saisir" : `${age} jours`}</Badge>}
                    </div>
                  </div>
                  <PriceForm instrumentId={i.id} currency={i.currency} />
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Card title="Taux de change (roupies pour 1 unité)">
        <ul className="mb-4 grid gap-2 sm:grid-cols-3">
          {Object.entries(fx).map(([c, v]) => (
            <li key={c} className="rounded-xl bg-paper p-3">
              <div className="text-xs text-muted">1 {c} =</div>
              <div className="num text-xl font-bold">Rs {fmtNumber(v.rate, 4)}</div>
              <div className="text-xs text-muted">
                {fmtDate(v.date)} · {v.source} {daysSince(v.date) > h.stalePriceDays && <Badge tone="amber">ancien</Badge>}
              </div>
            </li>
          ))}
          {Object.keys(fx).length === 0 && <li className="text-sm text-muted">Aucun taux saisi.</li>}
        </ul>
        <FxForm />
        <p className="mt-3 text-xs text-muted">
          Astuce : pour la valeur du portefeuille, utilisez un taux indicatif (ex. Banque de Maurice). Pour une conversion réelle, enregistrez le taux réellement obtenu dans la
          transaction « Conversion de devises ».
        </p>
        <FactRef id="fx-spread" />
      </Card>
    </>
  );
}
