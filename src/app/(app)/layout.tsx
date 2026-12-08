import Link from "next/link";
import { requireHousehold } from "@/lib/session";
import { Logo } from "@/components/logo";
import { SideNav, BottomNav } from "@/components/nav";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { SignOutButton } from "@/components/sign-out";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, household, members, isDemo } = await requireHousehold();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <ServiceWorkerRegister />
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white/70 p-4 lg:flex">
        <Link href="/" className="mb-6 block px-2">
          <Logo />
        </Link>
        <SideNav />
        <div className="mt-auto space-y-2 px-2 text-xs text-muted">
          <div>
            {household.name} · {members.map((m) => m.name).join(" & ")}
          </div>
          <div>Connecté·e : {user.name}</div>
          <SignOutButton />
        </div>
      </aside>
      <div className="min-w-0 overflow-x-clip">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/95 px-4 py-2 backdrop-blur lg:hidden">
          <Link href="/">
            <Logo compact />
          </Link>
          <span className="text-xs text-muted">{user.name}</span>
        </header>
        {isDemo && (
          <div className="border-b border-coin-300 bg-coin-100 px-4 py-2 text-center text-sm text-coin-700">
            <strong>Mode démo</strong> — tous les chiffres sont fictifs.{" "}
            <Link href="/reglages#demo" className="font-semibold underline">
              Réinitialiser ou commencer pour de vrai
            </Link>
          </div>
        )}
        <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
