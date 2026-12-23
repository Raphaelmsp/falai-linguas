"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    }).catch(() => null);
    setBusy(false);
    if (!res) return setError("Não consegui falar com o servidor. Tente de novo.");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || "Não foi possível entrar.");
    router.push("/app");
    router.refresh();
  }

  return (
    <div style={{ maxWidth: 440, margin: "32px auto 0" }}>
      <h1>Entrar</h1>
      <p className="muted">Suas conversas e seu vocabulário estão te esperando.</p>
      <div className="card">
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="password">Senha</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          <button className="btn" type="submit" disabled={busy} style={{ width: "100%" }}>
            {busy ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </div>
      <p className="muted">
        Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
      </p>
    </div>
  );
}
