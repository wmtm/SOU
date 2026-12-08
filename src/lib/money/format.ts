import Decimal from "decimal.js";

/** French number formatting with a narrow no-break space as thousands separator. */
export function fmtNumber(v: Decimal.Value | null | undefined, decimals = 2): string {
  if (v == null) return "—";
  const d = new Decimal(v);
  if (!d.isFinite()) return "—";
  const fixed = d.toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP).toFixed(decimals);
  const neg = fixed.startsWith("-");
  const [int, frac] = (neg ? fixed.slice(1) : fixed).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const out = frac ? `${grouped},${frac}` : grouped;
  return (neg && out.replace(/[0, ]/g, "") !== "" ? "−" : "") + out;
}

export function fmtMoney(v: Decimal.Value | null | undefined, currency = "MUR", decimals?: number): string {
  if (v == null) return "—";
  const dec = decimals ?? (currency === "MUR" ? 0 : 2);
  const sym = currency === "MUR" ? "Rs" : currency === "USD" ? "US$" : currency === "EUR" ? "€" : currency;
  return currency === "EUR" ? `${fmtNumber(v, dec)} €` : `${sym} ${fmtNumber(v, dec)}`;
}

export function fmtSigned(v: Decimal.Value | null | undefined, currency = "MUR", decimals?: number) {
  if (v == null) return "—";
  const d = new Decimal(v);
  return (d.gt(0) ? "+" : "") + fmtMoney(d, currency, decimals);
}

export function fmtPct(v: Decimal.Value | null | undefined, decimals = 1, signed = false): string {
  if (v == null) return "—";
  const d = new Decimal(v);
  return (signed && d.gt(0) ? "+" : "") + `${fmtNumber(d, decimals)} %`;
}

export function fmtDate(iso: string | Date | null | undefined, withTime = false): string {
  if (!iso) return "—";
  const d = typeof iso === "string" ? new Date(iso.length === 10 ? iso + "T00:00:00" : iso) : iso;
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Indian/Mauritius",
  });
}

/** Parses user input like "2 000,50" or "2000.5" into a decimal string; null if invalid. */
export function parseAmount(input: string | null | undefined): string | null {
  if (input == null) return null;
  const s = String(input).trim().replace(/[\s  ]/g, "").replace(/^Rs/i, "");
  if (s === "") return null;
  // If both separators exist, the last one is the decimal separator.
  let norm = s;
  if (s.includes(",") && s.includes(".")) {
    norm = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else norm = s.replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(norm)) return null;
  return new Decimal(norm).toString();
}
