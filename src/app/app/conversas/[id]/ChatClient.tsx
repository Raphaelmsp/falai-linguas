"use client";

import { useEffect, useRef, useState } from "react";

type Message = {
  id: string;
  role: string;
  content: string;
  correction: string | null;
  translation: string | null;
  vocabulary?: { term: string; translation: string }[];
};

// Tipos mínimos da Web Speech API (não estão na lib padrão do TS).
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as
    | (new () => SpeechRecognitionLike)
    | null;
}

export default function ChatClient({
  conversationId,
  targetSpeech,
  targetLanguage,
  initialMessages,
}: {
  conversationId: string;
  targetSpeech: string;
  targetLanguage: string;
  initialMessages: Message[];
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [showTranslation, setShowTranslation] = useState<Record<string, boolean>>({});
  const [savedTerms, setSavedTerms] = useState<Record<string, boolean>>({});
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [micSupported, setMicSupported] = useState<boolean | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMicSupported(getRecognitionCtor() !== null);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  function speak(content: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = targetSpeech;
    utterance.rate = 0.95;
    const voice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith(targetSpeech.slice(0, 2).toLowerCase()));
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }

  function toggleMic() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = targetSpeech;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setText(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setError("Não consegui ouvir. Confira a permissão do microfone ou escreva a mensagem.");
    };
    recognitionRef.current = recognition;
    setError("");
    setListening(true);
    recognition.start();
  }

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const content = text.trim();
    if (!content || busy) return;
    setBusy(true);
    setError("");
    const optimisticId = `tmp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: optimisticId, role: "user", content, correction: null, translation: null },
    ]);
    setText("");

    const res = await fetch(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: content }),
    }).catch(() => null);
    setBusy(false);

    if (!res) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setText(content);
      return setError("Não consegui falar com o servidor. Sua mensagem não foi enviada.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setText(content);
      return setError(data.error || "Não foi possível enviar a mensagem.");
    }
    setMessages((prev) => [
      ...prev.filter((m) => m.id !== optimisticId),
      data.userMessage,
      { ...data.assistantMessage, vocabulary: data.vocabulary },
    ]);
    if (typeof data.remainingToday === "number") setRemaining(data.remainingToday);
    if (autoSpeak) speak(data.assistantMessage.content);
  }

  async function saveVocab(term: string, translation: string) {
    const res = await fetch("/api/vocabulary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ term, translation, language: targetLanguage }),
    }).catch(() => null);
    if (res?.ok) setSavedTerms((prev) => ({ ...prev, [term]: true }));
  }

  return (
    <>
      <div className="messages">
        {messages.map((m) => (
          <div key={m.id} className={`msg ${m.role === "user" ? "msg-user" : "msg-assistant"}`}>
            <div className="bubble">{m.content}</div>
            {m.role === "user" && m.correction && <div className="correction">✏️ {m.correction}</div>}
            {m.role === "assistant" && (
              <>
                {showTranslation[m.id] && m.translation && (
                  <div className="translation">{m.translation}</div>
                )}
                <div className="msg-actions">
                  <button type="button" className="chip-btn" onClick={() => speak(m.content)}>
                    🔊 Ouvir
                  </button>
                  {m.translation && (
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() =>
                        setShowTranslation((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
                      }
                    >
                      {showTranslation[m.id] ? "Ocultar tradução" : "Ver tradução"}
                    </button>
                  )}
                </div>
                {m.vocabulary && m.vocabulary.length > 0 && (
                  <div className="vocab-suggest">
                    <span className="lbl">Salvar para revisar:</span>
                    {m.vocabulary.map((v) => (
                      <button
                        key={v.term}
                        type="button"
                        className="chip-btn"
                        disabled={savedTerms[v.term]}
                        onClick={() => saveVocab(v.term, v.translation)}
                        title={v.translation}
                      >
                        {savedTerms[v.term] ? `✓ ${v.term}` : `+ ${v.term} · ${v.translation}`}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        ))}
        {busy && (
          <div className="msg msg-assistant">
            <div className="bubble muted">O tutor está respondendo…</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="composer">
        {error && <div className="error-box">{error}</div>}
        {micSupported === false && (
          <div className="notice">
            🎙️ Este navegador não suporta reconhecimento de voz, então o microfone fica
            desativado aqui. Você pode escrever normalmente — ou abrir no Chrome/Edge para falar.
            O botão 🔊 para ouvir o tutor continua funcionando.
          </div>
        )}
        <form onSubmit={send}>
          <div className="composer-row">
            <button
              type="button"
              className={`mic-btn ${listening ? "listening" : ""}`}
              onClick={toggleMic}
              disabled={micSupported === false}
              title={micSupported === false ? "Voz não suportada neste navegador" : "Falar"}
              aria-label="Falar pelo microfone"
            >
              🎙️
            </button>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={listening ? "Ouvindo… fale agora" : "Escreva ou toque no microfone e fale…"}
              rows={1}
            />
            <button type="submit" className="btn" disabled={busy || !text.trim()}>
              Enviar
            </button>
          </div>
        </form>
        <div className="composer-tools">
          <label>
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
            />
            Ouvir as respostas automaticamente
          </label>
          {remaining !== null && <span>Restam {remaining} mensagens hoje no plano gratuito.</span>}
        </div>
      </div>
    </>
  );
}
