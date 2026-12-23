import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LANGUAGES } from "@/lib/languages";
import { aiConfigured } from "@/lib/tutor";

export default async function HomePage() {
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect("/app");
  const demo = !aiConfigured();
  return (
    <>
      <section className="hero">
        <h1>Aprenda uma língua do jeito que ela vive: conversando.</h1>
        <p className="lead">
          Escolha a língua, o nível e um cenário — viagem, restaurante, entrevista de emprego — e
          converse por <strong>texto ou voz</strong>. O tutor responde na língua que você está
          aprendendo, corrige seus erros com gentileza e guarda as palavras novas para você revisar.
        </p>
        <div className="lang-row">
          {LANGUAGES.map((l) => (
            <span key={l.code} className="lang-chip">
              {l.flag} {l.name}
            </span>
          ))}
        </div>
        <div className="hero-actions">
          <Link href="/cadastro" className="btn">
            Começar a conversar
          </Link>
          <Link href="/login" className="btn btn-ghost">
            Já tenho conta
          </Link>
        </div>
        {demo && (
          <p className="notice" style={{ marginTop: 18 }}>
            <strong>Modo demonstração:</strong> neste servidor a IA real ainda não foi ligada, então
            o tutor usa respostas roteirizadas para você conhecer o app. A conversa, a voz, a
            correção e o vocabulário funcionam de verdade.
          </p>
        )}
      </section>

      <section className="features">
        <div className="card">
          <h3>🎙️ Fale e ouça</h3>
          <p className="muted">
            Toque no microfone e fale na língua que está aprendendo; ouça cada resposta do tutor na
            pronúncia da língua alvo. A voz usa os recursos do seu navegador.
          </p>
        </div>
        <div className="card">
          <h3>✏️ Correção sem travar</h3>
          <p className="muted">
            Errou? A correção aparece junto da sua mensagem, com a explicação na sua língua — e a
            conversa continua, sem aula chata no meio.
          </p>
        </div>
        <div className="card">
          <h3>🃏 Vocabulário que fica</h3>
          <p className="muted">
            Salve palavras e expressões da conversa e revise em flashcards com revisão espaçada:
            o que você já sabe volta depois, o que errou volta amanhã.
          </p>
        </div>
      </section>
    </>
  );
}
