"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";
import { NAV } from "@/components/nav-items";



const MOBILE = [
  { href: "/", label: "Accueil", icon: "🏠" },
  { href: "/demarches", label: "Démarches", icon: "📋" },
  { href: "/portefeuille", label: "Portefeuille", icon: "💼" },
  { href: "/apprendre", label: "Apprendre", icon: "🎓" },
  { href: "/menu", label: "Plus", icon: "☰" },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

export function SideNav() {
  const path = usePathname();
  return (
    <nav aria-label="Navigation principale" className="space-y-1">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          aria-current={isActive(path, n.href) ? "page" : undefined}
          className={cx(
            "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium",
            isActive(path, n.href) ? "bg-lagoon-600 text-white" : "text-ink hover:bg-lagoon-50",
          )}
        >
          <span aria-hidden="true">{n.icon}</span>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="grid grid-cols-5">
        {MOBILE.map((n) => (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={isActive(path, n.href) ? "page" : undefined}
              className={cx("flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium", isActive(path, n.href) ? "text-lagoon-700" : "text-muted")}
            >
              <span aria-hidden="true" className="text-lg">
                {n.icon}
              </span>
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
