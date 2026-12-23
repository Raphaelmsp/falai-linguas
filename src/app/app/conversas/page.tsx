import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getLanguage, getScenario } from "@/lib/languages";
import NewConversation from "../NewConversation";

export const dynamic = "force-dynamic";

export default async function ConversasPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const conversations = await prisma.conversation.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { messages: true } } },
  });

  return (
    <>
      <h1>Conversas</h1>
      <h2 style={{ fontSize: 20 }}>Nova conversa</h2>
      <NewConversation />
      <h2 style={{ fontSize: 20, marginTop: 32 }}>Histórico</h2>
      {conversations.length === 0 ? (
        <p className="muted">Nenhuma conversa ainda. Escolha um cenário acima e comece.</p>
      ) : (
        <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
          <ul className="conv-list">
            {conversations.map((c) => (
              <li key={c.id}>
                <Link href={`/app/conversas/${c.id}`}>
                  <span>
                    <strong>{c.title}</strong>{" "}
                    <span className="muted small">
                      · {getLanguage(c.targetLanguage).flag} nível {c.level} ·{" "}
                      {c._count.messages} mensagens · {c.updatedAt.toLocaleDateString("pt-BR")}
                    </span>
                  </span>
                  <span className="badge">{getScenario(c.scenario).label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
