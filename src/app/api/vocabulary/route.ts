import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError, requireUser } from "@/lib/api";
import { isValidLanguage } from "@/lib/languages";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const items = await prisma.vocabularyItem.findMany({
    where: { userId: user.id },
    orderBy: [{ nextReviewAt: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = await req.json().catch(() => null);
  const term = String(body?.term ?? "").trim();
  const translation = String(body?.translation ?? "").trim();
  const language = isValidLanguage(body?.language) ? body.language : null;
  const example = body?.example ? String(body.example).trim().slice(0, 500) : null;
  if (!term || !translation || !language)
    return jsonError("Informe o termo, a tradução e a língua.");

  // Unique (userId, term, language): salvar de novo não duplica.
  const existing = await prisma.vocabularyItem.findUnique({
    where: { userId_term_language: { userId: user.id, term, language } },
  });
  if (existing) {
    return NextResponse.json({ item: existing, alreadySaved: true });
  }
  const item = await prisma.vocabularyItem.create({
    data: { userId: user.id, term, translation, language, example },
  });
  return NextResponse.json({ item, alreadySaved: false }, { status: 201 });
}
