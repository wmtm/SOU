"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { authClient } from "@/lib/auth-client";
import { logSecurity } from "@/app/actions/settings";
import { btn, Field, inputCls, Notice } from "@/components/ui";

export function TwoFactorSetup({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "scan" | "done">("idle");
  const [qr, setQr] = useState<string | null>(null);
  const [uri, setUri] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function start(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const password = String(new FormData(e.currentTarget).get("password"));
    const res = await authClient.twoFactor.enable({ password, method: "totp" });
    if (res.error || !res.data || res.data.method !== "totp") return setError("Mot de passe incorrect.");
    setUri(res.data.totpURI);
    setCodes(res.data.backupCodes);
    setQr(await QRCode.toDataURL(res.data.totpURI, { margin: 1, width: 220 }));
    setStep("scan");
  }
  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const code = String(new FormData(e.currentTarget).get("code")).trim();
    const res = await authClient.twoFactor.verifyTotp({ code });
    if (res.error) return setError("Code incorrect. Vérifiez l'heure de votre téléphone et réessayez.");
    await logSecurity("2fa_on");
    setStep("done");
    router.refresh();
  }
  async function disable(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const password = String(new FormData(e.currentTarget).get("password"));
    const res = await authClient.twoFactor.disable({ password });
    if (res.error) return setError("Mot de passe incorrect.");
    await logSecurity("2fa_off");
    router.refresh();
  }

  if (enabled && step !== "done")
    return (
      <form onSubmit={disable} className="space-y-2">
        <p className="text-sm">✅ La double authentification est <strong>activée</strong> sur votre compte.</p>
        <details>
          <summary className="cursor-pointer text-sm text-loss">Désactiver</summary>
          <div className="mt-2 space-y-2">
            <input name="password" type="password" required placeholder="Mot de passe" className={inputCls} autoComplete="current-password" />
            <button className={btn.danger}>Désactiver la double authentification</button>
          </div>
        </details>
        {error && <Notice tone="serious">{error}</Notice>}
      </form>
    );

  if (step === "scan")
    return (
      <div className="space-y-3">
        <p className="text-sm">1. Scannez ce QR code avec une application d'authentification (Google Authenticator, Microsoft Authenticator, 1Password…).</p>
        {qr && <img src={qr} alt="QR code à scanner" width={220} height={220} className="rounded-xl border border-line" />}
        <details className="text-xs text-muted">
          <summary className="cursor-pointer">Impossible de scanner ? Lien manuel</summary>
          <code className="break-all">{uri}</code>
        </details>
        <p className="text-sm">2. Notez ces codes de secours dans un endroit sûr (hors de ce téléphone). Chacun ne sert qu'une fois.</p>
        <ul className="grid grid-cols-2 gap-1 rounded-xl bg-paper p-3 font-mono text-sm">
          {codes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <form onSubmit={verify} className="space-y-2">
          <Field label="3. Saisissez le code à 6 chiffres affiché par l'application">
            <input name="code" inputMode="numeric" autoComplete="one-time-code" required className={inputCls} />
          </Field>
          <button className={btn.primary}>Activer</button>
        </form>
        {error && <Notice tone="serious">{error}</Notice>}
      </div>
    );

  if (step === "done") return <Notice tone="success">Double authentification activée. 🔐</Notice>;

  return (
    <form onSubmit={start} className="space-y-2">
      <p className="text-sm text-muted">Optionnel mais recommandé : en plus du mot de passe, un code à 6 chiffres sur votre téléphone.</p>
      <input name="password" type="password" required placeholder="Confirmez votre mot de passe" className={inputCls} autoComplete="current-password" />
      <button className={btn.secondary}>Activer la double authentification</button>
      {error && <Notice tone="serious">{error}</Notice>}
    </form>
  );
}

export function ChangePassword() {
  const [msg, setMsg] = useState<{ tone: "success" | "serious"; text: string } | null>(null);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await authClient.changePassword({
      currentPassword: String(fd.get("current")),
      newPassword: String(fd.get("next")),
      revokeOtherSessions: true,
    });
    if (res.error) return setMsg({ tone: "serious", text: "Impossible : vérifiez le mot de passe actuel (nouveau : 10 caractères minimum)." });
    await logSecurity("password");
    setMsg({ tone: "success", text: "Mot de passe changé. Les autres appareils ont été déconnectés." });
    e.currentTarget.reset();
  }
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <input name="current" type="password" required placeholder="Mot de passe actuel" className={inputCls} autoComplete="current-password" />
      <input name="next" type="password" required minLength={10} placeholder="Nouveau mot de passe" className={inputCls} autoComplete="new-password" />
      <button className={btn.secondary}>Changer le mot de passe</button>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    </form>
  );
}
