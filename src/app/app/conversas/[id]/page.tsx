import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getLanguage, getScenario } from "@/lib/languages";
import { aiConfigured } from "@/lib/tutor";
import ChatClient from "./ChatClient";

export const dynamic = "force-dynamic";

export default async function ConversaPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const conversation = await prisma.conversation.findFirst({
    where: { id, userId: user.id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!conversation) notFound();

  const target = getLanguage(conversation.targetLanguage);
  return (
    <>
      <div className="chat-head">
        <h1>{conversation.title}</h1>
        <span className="badge">{getScenario(conversation.scenario).label}</span>
        {!aiConfigured() && <span className="badge badge-demo">modo demonstração</span>}
      </div>
      <p className="muted small" style={{ marginTop: 0 }}>
        Fale ou escreva em {target.name}. Toque em 🔊 para ouvir o tutor.
        {!aiConfigured() &&
          " Neste servidor a IA real ainda não foi ligada: as respostas são roteirizadas (demonstração), mas voz, correção e vocabulário funcionam."}
      </p>
      <ChatClient
        conversationId={conversation.id}
        targetSpeech={target.speech}
        targetLanguage={conversation.targetLanguage}
        initialMessages={conversation.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          correction: m.correction,
          translation: m.translation,
        }))}
      />
    </>
  );
}
