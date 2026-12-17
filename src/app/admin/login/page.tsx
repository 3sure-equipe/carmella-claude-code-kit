import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/admin");
  return (
    <main className="login">
      <div className="login-card">
        <p className="wordmark" aria-hidden="true">
          Carmella<small>Painel da loja</small>
        </p>
        <h1 className="sr-only">Entrar no painel da Carmella</h1>
        <LoginForm />
        <p className="note" style={{ textAlign: "center" }}>
          Acesso restrito à equipe. <Link href="/">Voltar ao site</Link>
        </p>
      </div>
    </main>
  );
}
