"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GOALS, LANGUAGES, LEVELS, LEVEL_LABELS } from "@/lib/languages";

export default function CadastroPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
        nativeLanguage: form.get("nativeLanguage"),
        targetLanguage: form.get("targetLanguage"),
        level: form.get("level"),
        goal: form.get("goal"),
      }),
    }).catch(() => null);
    setBusy(false);
    if (!res) return setError("Não consegui falar com o servidor. Tente de novo.");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || "Não foi possível criar a conta.");
    router.push("/app");
    router.refresh();
  }

  return (
    <div style={{ maxWidth: 560, margin: "32px auto 0" }}>
      <h1>Criar conta</h1>
      <p className="muted">Leva menos de um minuto. Você já sai conversando.</p>
      <div className="card">
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="name">Seu nome</label>
            <input id="name" name="name" required autoComplete="name" placeholder="Como o tutor deve te chamar?" />
          </div>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="password">Senha</label>
            <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
            <span className="small muted">Mínimo de 8 caracteres.</span>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="nativeLanguage">Sua língua</label>
              <select id="nativeLanguage" name="nativeLanguage" defaultValue="pt">
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.flag} {l.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="targetLanguage">Quero aprender</label>
              <select id="targetLanguage" name="targetLanguage" defaultValue="en">
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.flag} {l.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="level">Seu nível hoje</label>
              <select id="level" name="level" defaultValue="A1">
                {LEVELS.map((lv) => (
                  <option key={lv} value={lv}>{LEVEL_LABELS[lv]}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="goal">Objetivo</label>
              <select id="goal" name="goal" defaultValue="conversacao">
                {GOALS.map((g) => (
                  <option key={g.code} value={g.code}>{g.label}</option>
                ))}
              </select>
            </div>
          </div>
          <button className="btn" type="submit" disabled={busy} style={{ width: "100%" }}>
            {busy ? "Criando…" : "Criar conta e conversar"}
          </button>
        </form>
      </div>
      <p className="muted">
        Já tem conta? <Link href="/login">Entrar</Link>
      </p>
    </div>
  );
}
