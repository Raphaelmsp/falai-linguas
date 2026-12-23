"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SCENARIOS } from "@/lib/languages";

export default function NewConversation() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function start(scenario: string) {
    setBusy(scenario);
    setError("");
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario }),
    }).catch(() => null);
    setBusy(null);
    if (!res) return setError("Não consegui falar com o servidor. Tente de novo.");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || "Não foi possível criar a conversa.");
    router.push(`/app/conversas/${data.conversation.id}`);
    router.refresh();
  }

  return (
    <>
      {error && <div className="error-box">{error}</div>}
      <div className="scenario-grid">
        {SCENARIOS.map((s) => (
          <button
            key={s.code}
            type="button"
            className="scenario"
            onClick={() => start(s.code)}
            disabled={busy !== null}
          >
            <strong>{busy === s.code ? "Abrindo…" : s.label}</strong>
            <span>{s.hint}</span>
          </button>
        ))}
      </div>
    </>
  );
}
