"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { GOALS, LANGUAGES, LEVELS, LEVEL_LABELS } from "@/lib/languages";

type Initial = {
  name: string;
  email: string;
  nativeLanguage: string;
  targetLanguage: string;
  level: string;
  goal: string;
};

export default function PerfilForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSaved(false);
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        nativeLanguage: form.get("nativeLanguage"),
        targetLanguage: form.get("targetLanguage"),
        level: form.get("level"),
        goal: form.get("goal"),
      }),
    }).catch(() => null);
    setBusy(false);
    if (!res) return setError("Não consegui falar com o servidor. Tente de novo.");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || "Não foi possível salvar.");
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="card" style={{ maxWidth: 560 }}>
      {error && <div className="error-box">{error}</div>}
      {saved && (
        <div className="notice" style={{ background: "var(--accent-soft)", borderColor: "var(--accent)", color: "var(--accent-dark)" }}>
          Perfil salvo. A próxima conversa já usa as novas escolhas.
        </div>
      )}
      <form onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="name">Seu nome</label>
          <input id="name" name="name" required defaultValue={initial.name} />
        </div>
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" value={initial.email} disabled />
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="nativeLanguage">Sua língua</label>
            <select id="nativeLanguage" name="nativeLanguage" defaultValue={initial.nativeLanguage}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.flag} {l.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="targetLanguage">Quero aprender</label>
            <select id="targetLanguage" name="targetLanguage" defaultValue={initial.targetLanguage}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.flag} {l.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="level">Seu nível hoje</label>
            <select id="level" name="level" defaultValue={initial.level}>
              {LEVELS.map((lv) => (
                <option key={lv} value={lv}>{LEVEL_LABELS[lv]}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="goal">Objetivo</label>
            <select id="goal" name="goal" defaultValue={initial.goal}>
              {GOALS.map((g) => (
                <option key={g.code} value={g.code}>{g.label}</option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Salvando…" : "Salvar perfil"}
        </button>
      </form>
    </div>
  );
}
