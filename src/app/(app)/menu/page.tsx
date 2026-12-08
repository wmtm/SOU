import Link from "next/link";
import { NAV } from "@/components/nav-items";
import { PageHeader, Disclaimer } from "@/components/ui";
import { SignOutButton } from "@/components/sign-out";

export const metadata = { title: "Menu" };

export default function Page() {
  return (
    <>
      <PageHeader title="Menu" />
      <ul className="grid gap-2 sm:grid-cols-2">
        {NAV.map((n) => (
          <li key={n.href}>
            <Link href={n.href} className="flex min-h-[52px] items-center gap-3 rounded-xl border border-line bg-white px-4 font-medium hover:bg-lagoon-50">
              <span aria-hidden="true">{n.icon}</span>
              {n.label}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/a-propos" className="flex min-h-[52px] items-center gap-3 rounded-xl border border-line bg-white px-4 font-medium hover:bg-lagoon-50">
            <span aria-hidden="true">🪙</span>À propos, sources & logo
          </Link>
        </li>
      </ul>
      <div className="mt-6 space-y-4">
        <SignOutButton className="font-semibold text-lagoon-700 underline" />
        <Disclaimer />
      </div>
    </>
  );
}
