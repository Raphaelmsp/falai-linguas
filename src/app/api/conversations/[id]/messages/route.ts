import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { dailyLimit, jsonError, requireUser } from "@/lib/api";
import { tutorReply } from "@/lib/tutor";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await params;

  const conversation = await prisma.conversation.findFirst({
    where: { id, userId: user.id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!conversation) return jsonError("Conversa não encontrada.", 404);

  const body = await req.json().catch(() => null);
  const text = String(body?.text ?? "").trim();
  if (!text) return jsonError("Escreva ou fale alguma coisa para enviar.");
  if (text.length > 2000) return jsonError("Mensagem longa demais (máximo de 2000 caracteres).");

  // Limite diário do plano gratuito, aplicado no servidor.
  const limit = dailyLimit();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const sentToday = await prisma.message.count({
    where: {
      role: "user",
      createdAt: { gte: startOfDay },
      conversation: { userId: user.id },
    },
  });
  if (sentToday >= limit) {
    return jsonError(
      `Você atingiu o limite de ${limit} mensagens de hoje no plano gratuito. Volte amanhã para continuar conversando!`,
      429,
    );
  }

  const result = await tutorReply({
    nativeLanguage: conversation.nativeLanguage,
    targetLanguage: conversation.targetLanguage,
    level: conversation.level,
    scenario: conversation.scenario,
    history: conversation.messages.map((m) => ({ role: m.role, content: m.content })),
    userText: text,
  });

  const [userMessage, assistantMessage] = await prisma.$transaction([
    prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "user",
        content: text,
        correction: result.correction,
      },
    }),
    prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: result.reply,
        translation: result.translation,
      },
    }),
    prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    }),
  ]);

  return NextResponse.json({
    userMessage,
    assistantMessage,
    vocabulary: result.vocabulary,
    mode: result.mode,
    remainingToday: Math.max(0, limit - sentToday - 1),
  });
}
