import { Logo } from "@/components/logo";
import { Disclaimer } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6 text-center">
        <div className="inline-block scale-125">
          <Logo />
        </div>
        <p className="mt-4 text-sm text-muted">Sou après sou, on y arrive.</p>
      </div>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">{children}</div>
      <div className="mt-6">
        <Disclaimer />
      </div>
    </main>
  );
}
