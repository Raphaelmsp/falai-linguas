import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError, requireUser } from "@/lib/api";

// Revisão espaçada básica: "sei" volta em 3 dias; "revisar" volta amanhã.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (typeof body?.known !== "boolean") return jsonError("Informe se você sabia ou não.");

  const item = await prisma.vocabularyItem.findFirst({ where: { id, userId: user.id } });
  if (!item) return jsonError("Palavra não encontrada.", 404);

  const days = body.known ? 3 : 1;
  const nextReviewAt = new Date();
  nextReviewAt.setDate(nextReviewAt.getDate() + days);
  nextReviewAt.setHours(8, 0, 0, 0);

  const updated = await prisma.vocabularyItem.update({
    where: { id: item.id },
    data: {
      nextReviewAt,
      reviewCount: { increment: 1 },
      knownCount: body.known ? { increment: 1 } : item.knownCount,
      lastReviewedAt: new Date(),
    },
  });
  return NextResponse.json({ item: updated });
}
