import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getLanguage, getScenario, LEVEL_LABELS } from "@/lib/languages";
import { aiConfigured } from "@/lib/tutor";
import NewConversation from "./NewConversation";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const profile = user.profile;
  const target = getLanguage(profile?.targetLanguage ?? "en");

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const [conversations, sentMessages, savedWords, dueReviews, recent] = await Promise.all([
    prisma.conversation.count({ where: { userId: user.id } }),
    prisma.message.count({ where: { role: "user", conversation: { userId: user.id } } }),
    prisma.vocabularyItem.count({ where: { userId: user.id } }),
    prisma.vocabularyItem.count({ where: { userId: user.id, nextReviewAt: { lte: endOfToday } } }),
    prisma.conversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { _count: { select: { messages: true } } },
    }),
  ]);

  return (
    <>
      <h1 style={{ marginBottom: 4 }}>Olá, {user.name.split(" ")[0]}! 👋</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        Você está aprendendo <strong>{target.flag} {target.name}</strong> ·{" "}
        {LEVEL_LABELS[profile?.level ?? "A1"]}{" "}
        {!aiConfigured() && <span className="badge badge-demo">modo demonstração</span>}
      </p>

      <div className="stats">
        <div className="stat"><div className="num">{conversations}</div><div className="lbl">conversas</div></div>
        <div className="stat"><div className="num">{sentMessages}</div><div className="lbl">mensagens enviadas</div></div>
        <div className="stat"><div className="num">{savedWords}</div><div className="lbl">palavras salvas</div></div>
        <div className="stat">
          <div className="num">{dueReviews}</div>
          <div className="lbl">revisões para hoje {dueReviews > 0 && <>· <Link href="/app/vocabulario">revisar agora</Link></>}</div>
        </div>
      </div>

      <h2>Nova conversa</h2>
      <p className="muted">Escolha um cenário e comece a falar em {target.name}.</p>
      <NewConversation />

      {recent.length > 0 && (
        <>
          <h2 style={{ marginTop: 32 }}>Continue de onde parou</h2>
          <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
            <ul className="conv-list">
              {recent.map((c) => (
                <li key={c.id}>
                  <Link href={`/app/conversas/${c.id}`}>
                    <span>
                      <strong>{c.title}</strong>{" "}
                      <span className="muted small">
                        · {c._count.messages} mensagens ·{" "}
                        {c.updatedAt.toLocaleDateString("pt-BR")}
                      </span>
                    </span>
                    <span className="badge">{getScenario(c.scenario).label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </>
  );
}
