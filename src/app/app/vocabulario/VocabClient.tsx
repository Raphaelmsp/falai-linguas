"use client";

import { useMemo, useState } from "react";
import { getLanguage } from "@/lib/languages";

type Item = {
  id: string;
  term: string;
  translation: string;
  language: string;
  example: string | null;
  nextReviewAt: string;
  reviewCount: number;
};

export default function VocabClient({ initialItems }: { initialItems: Item[] }) {
  const [items, setItems] = useState<Item[]>(initialItems);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [doneCount, setDoneCount] = useState(0);

  const due = useMemo(() => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return items.filter((i) => new Date(i.nextReviewAt) <= end);
  }, [items]);
  const current = due[0];

  async function review(known: boolean) {
    if (!current || busy) return;
    setBusy(true);
    const res = await fetch(`/api/vocabulary/${current.id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ known }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return;
    const data = await res.json();
    setItems((prev) =>
      prev.map((i) =>
        i.id === current.id
          ? { ...i, nextReviewAt: data.item.nextReviewAt, reviewCount: data.item.reviewCount }
          : i,
      ),
    );
    setRevealed(false);
    setDoneCount((n) => n + 1);
  }

  if (items.length === 0) {
    return (
      <div className="card">
        <p style={{ margin: 0 }}>
          Nenhuma palavra salva ainda. Durante uma conversa, toque em{" "}
          <strong>+ palavra</strong> abaixo da resposta do tutor para guardar aqui.
        </p>
      </div>
    );
  }

  return (
    <>
      <h2 style={{ fontSize: 20 }}>
        Revisão de hoje {due.length > 0 ? `(${due.length} restante${due.length > 1 ? "s" : ""})` : ""}
      </h2>
      {current ? (
        <div className="flashcard">
          <div className="muted small">
            {getLanguage(current.language).flag} {getLanguage(current.language).name} · como se diz
            isto na sua língua?
          </div>
          <div className="term">{current.term}</div>
          {current.example && <div className="muted">{current.example}</div>}
          {revealed ? (
            <>
              <div className="answer">{current.translation}</div>
              <div className="flash-actions">
                <button type="button" className="btn" disabled={busy} onClick={() => review(true)}>
                  ✓ Sei (volta em 3 dias)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => review(false)}
                >
                  ↻ Revisar (volta amanhã)
                </button>
              </div>
            </>
          ) : (
            <div className="flash-actions">
              <button type="button" className="btn" onClick={() => setRevealed(true)}>
                Revelar tradução
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="card">
          <p style={{ margin: 0 }}>
            ✅ Revisão de hoje concluída{doneCount > 0 ? ` (${doneCount} palavra${doneCount > 1 ? "s" : ""})` : ""}.
            Volte amanhã ou salve palavras novas numa conversa.
          </p>
        </div>
      )}

      <h2 style={{ fontSize: 20, marginTop: 28 }}>Todas as palavras ({items.length})</h2>
      <div className="card" style={{ overflowX: "auto" }}>
        <table className="vocab-table">
          <thead>
            <tr>
              <th>Termo</th>
              <th>Tradução</th>
              <th>Língua</th>
              <th>Próxima revisão</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td><strong>{i.term}</strong></td>
                <td>{i.translation}</td>
                <td>{getLanguage(i.language).flag} {getLanguage(i.language).name}</td>
                <td>{new Date(i.nextReviewAt).toLocaleDateString("pt-BR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
