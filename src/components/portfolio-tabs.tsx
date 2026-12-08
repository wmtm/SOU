"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const TABS = [
  { href: "/portefeuille", label: "Vue d'ensemble" },
  { href: "/portefeuille/transactions", label: "Transactions" },
  { href: "/portefeuille/revenus", label: "Revenus" },
  { href: "/portefeuille/repartition", label: "Répartition" },
  { href: "/portefeuille/frais", label: "Frais" },
  { href: "/portefeuille/comptes", label: "Comptes & placements" },
];

export function PortfolioTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Sections du portefeuille" className="-mx-4 mb-5 relative overflow-x-auto px-4">
      <ul className="flex gap-1 whitespace-nowrap border-b border-line">
        {TABS.map((t) => {
          const active = t.href === "/portefeuille" ? path === t.href : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cx("inline-block border-b-2 px-3 py-2 text-sm font-medium", active ? "border-lagoon-600 text-lagoon-700" : "border-transparent text-muted hover:text-ink")}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
