"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { btn, Field, inputCls, Notice } from "@/components/ui";

export default function TwoFactorPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [useBackup, setUseBackup] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const code = String(new FormData(e.currentTarget).get("code")).trim();
    const res = useBackup
      ? await authClient.twoFactor.verifyBackupCode({ code })
      : await authClient.twoFactor.verifyTotp({ code, trustDevice: true });
    setPending(false);
    if (res.error) {
      setError("Code incorrect ou expiré. Réessayez.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <h1 className="mb-2 text-xl font-bold">Double vérification 🔐</h1>
      <p className="mb-4 text-sm text-muted">
        {useBackup ? "Saisissez un de vos codes de secours." : "Saisissez le code à 6 chiffres affiché dans votre application d'authentification."}
      </p>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label={useBackup ? "Code de secours" : "Code"}>
          <input name="code" required inputMode={useBackup ? "text" : "numeric"} autoComplete="one-time-code" className={inputCls} />
        </Field>
        {error && <Notice tone="serious">{error}</Notice>}
        <button type="submit" disabled={pending} className={btn.primary + " w-full"}>
          Vérifier
        </button>
      </form>
      <button type="button" onClick={() => setUseBackup(!useBackup)} className={btn.ghost + " mt-2 w-full"}>
        {useBackup ? "Utiliser l'application d'authentification" : "Utiliser un code de secours"}
      </button>
    </>
  );
}
