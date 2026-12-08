"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { btn, Field, inputCls, Notice } from "@/components/ui";

export default function SignUpPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password"));
    if (password !== String(fd.get("password2"))) {
      setError("Les deux mots de passe ne sont pas identiques.");
      return;
    }
    setPending(true);
    setError(null);
    const res = await authClient.signUp.email({
      name: String(fd.get("name")).trim(),
      email: String(fd.get("email")).trim(),
      password,
    });
    setPending(false);
    if (res.error) {
      setError(
        res.error.status === 403
          ? "Cette adresse e-mail n'est pas autorisée à créer un compte sur cette instance."
          : res.error.message?.includes("exist")
            ? "Un compte existe déjà avec cet e-mail."
            : "Impossible de créer le compte. Vérifiez les champs (mot de passe : 10 caractères minimum).",
      );
      return;
    }
    router.push("/foyer");
    router.refresh();
  }

  return (
    <>
      <h1 className="mb-4 text-xl font-bold">Créer votre compte</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Prénom" hint="Il apparaîtra dans le journal (« Aïsha a coché l'étape 3 »).">
          <input name="name" required autoComplete="given-name" className={inputCls} />
        </Field>
        <Field label="E-mail">
          <input name="email" type="email" required autoComplete="email" className={inputCls} />
        </Field>
        <Field label="Mot de passe" hint="10 caractères minimum. Un gestionnaire de mots de passe, c'est encore mieux.">
          <input name="password" type="password" required minLength={10} autoComplete="new-password" className={inputCls} />
        </Field>
        <Field label="Confirmer le mot de passe">
          <input name="password2" type="password" required minLength={10} autoComplete="new-password" className={inputCls} />
        </Field>
        {error && <Notice tone="serious">{error}</Notice>}
        <button type="submit" disabled={pending} className={btn.primary + " w-full"}>
          {pending ? "Création…" : "Créer mon compte"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        Déjà un compte ?{" "}
        <Link href="/connexion" className="font-semibold text-lagoon-700 underline">
          Se connecter
        </Link>
      </p>
    </>
  );
}
