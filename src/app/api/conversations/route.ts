import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError, requireUser } from "@/lib/api";
import { LEVELS, getLanguage, getScenario, isValidLanguage } from "@/lib/languages";
import { aiConfigured, demoOpening, tutorReply } from "@/lib/tutor";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const conversations = await prisma.conversation.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { messages: true } } },
  });
  return NextResponse.json({ conversations });
}

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = await req.json().catch(() => ({}));
  const profile = user.profile;
  const scenario = getScenario(String(body.scenario ?? "livre")).code;
  const nativeLanguage = isValidLanguage(body.nativeLanguage)
    ? body.nativeLanguage
    : profile?.nativeLanguage ?? "pt";
  const targetLanguage = isValidLanguage(body.targetLanguage)
    ? body.targetLanguage
    : profile?.targetLanguage ?? "en";
  const level = LEVELS.includes(body.level) ? body.level : profile?.level ?? "A1";
  if (nativeLanguage === targetLanguage)
    return jsonError("A língua alvo precisa ser diferente da sua língua.");

  const title = `${getScenario(scenario).label} · ${getLanguage(targetLanguage).name} ${level}`;

  const opening = aiConfigured()
    ? await tutorReply({
        nativeLanguage,
        targetLanguage,
        level,
        scenario,
        history: [],
        userText:
          "[O aluno acabou de entrar na conversa. Cumprimente, apresente o cenário em uma frase e faça a primeira pergunta. correction deve ser null.]",
      })
    : demoOpening(targetLanguage, scenario, nativeLanguage);

  const conversation = await prisma.conversation.create({
    data: {
      userId: user.id,
      title,
      scenario,
      nativeLanguage,
      targetLanguage,
      level,
      messages: {
        create: {
          role: "assistant",
          content: opening.reply,
          translation: opening.translation,
        },
      },
    },
    include: { messages: true },
  });

  return NextResponse.json(
    { conversation, vocabulary: opening.vocabulary, mode: opening.mode },
    { status: 201 },
  );
}
