import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "./LogoutButton";
import "./globals.css";

export const metadata: Metadata = {
  title: "Falaí Línguas — aprenda conversando",
  description:
    "Aprenda qualquer língua conversando por texto e voz, com correção gentil, tradução sob demanda e revisão de vocabulário.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser().catch(() => null);
  return (
    <html lang="pt-BR">
      <body>
        <header className="topbar">
          <div className="topbar-inner">
            <Link href={user ? "/app" : "/"} className="brand">
              Falaí <span>Línguas</span>
            </Link>
            <nav className="nav">
              {user ? (
                <>
                  <Link href="/app">Início</Link>
                  <Link href="/app/conversas">Conversas</Link>
                  <Link href="/app/vocabulario">Vocabulário</Link>
                  <Link href="/app/perfil">Perfil</Link>
                  <LogoutButton />
                </>
              ) : (
                <>
                  <Link href="/login">Entrar</Link>
                  <Link href="/cadastro" className="btn btn-small">
                    Criar conta
                  </Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
      </body>
    </html>
  );
}
