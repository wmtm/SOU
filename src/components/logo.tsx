/**
 * S.O.U. wordmark: the "O" is a small coin (the sou).
 * Three proposals live on /a-propos: "piece" (default), "pile" (coin stack), "pousse" (coin + sprout).
 */
export function Coin({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="15" fill="#efd27a" stroke="#8a6609" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="11" fill="none" stroke="#c99a1b" strokeWidth="1.2" strokeDasharray="1.6 1.6" />
      {/* Historic sous had a hole in the middle on some issues: a nod, not a replica. */}
      <circle cx="16" cy="16" r="3.2" fill="#fbfaf6" stroke="#8a6609" strokeWidth="1.2" />
    </svg>
  );
}

export function Logo({ variant = "piece", compact = false }: { variant?: "piece" | "pile" | "pousse"; compact?: boolean }) {
  return (
    <span className="inline-flex flex-col leading-none" aria-label="S.O.U. – Soyons Opulents… Un peu">
      <span className="inline-flex items-center font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-lagoon-900">
        S.
        {variant === "piece" && <Coin size={22} className="mx-[1px] translate-y-[1px]" />}
        {variant === "pile" && <CoinStack />}
        {variant === "pousse" && <Sprout />}
        .U.
      </span>
      {!compact && (
        <span className="mt-1 text-[11px] text-muted">
          Soyons Opulents… <em className="text-coin-700">un peu</em>
        </span>
      )}
    </span>
  );
}

function CoinStack() {
  return (
    <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true" className="mx-[1px]">
      {[18, 13, 8].map((y, i) => (
        <g key={y}>
          <ellipse cx="11" cy={y + 2} rx="9" ry="3.2" fill="#c99a1b" />
          <ellipse cx="11" cy={y} rx="9" ry="3.2" fill={i === 2 ? "#efd27a" : "#e3c25d"} stroke="#8a6609" strokeWidth="0.8" />
        </g>
      ))}
    </svg>
  );
}

function Sprout() {
  return (
    <svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true" className="mx-[1px]">
      <path d="M12 11 C12 6 9 3 4 3 C4 8 7 11 12 11 Z" fill="#14857c" />
      <path d="M12 11 C12 7 15 4.5 20 4.5 C20 9 16.5 11 12 11 Z" fill="#0f6f68" />
      <line x1="12" y1="11" x2="12" y2="14" stroke="#0b5752" strokeWidth="1.4" />
      <circle cx="12" cy="19" r="6.5" fill="#efd27a" stroke="#8a6609" strokeWidth="1.2" />
      <circle cx="12" cy="19" r="1.8" fill="#fbfaf6" stroke="#8a6609" strokeWidth="0.9" />
    </svg>
  );
}
