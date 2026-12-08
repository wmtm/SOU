import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-xl font-bold">Bon retour parmi les futurs opulents 👋</h1>
      <LoginForm />
      <p className="mt-4 text-center text-sm text-muted">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="font-semibold text-lagoon-700 underline">
          Créer un compte
        </Link>
      </p>
    </>
  );
}
