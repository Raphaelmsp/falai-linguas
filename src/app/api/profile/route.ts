import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError, requireUser } from "@/lib/api";
import { GOALS, LEVELS, isValidLanguage } from "@/lib/languages";

export async function PUT(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = await req.json().catch(() => null);
  if (!body) return jsonError("Dados inválidos.");

  const name = String(body.name ?? "").trim();
  const nativeLanguage = isValidLanguage(body.nativeLanguage) ? body.nativeLanguage : null;
  const targetLanguage = isValidLanguage(body.targetLanguage) ? body.targetLanguage : null;
  const level = LEVELS.includes(body.level) ? body.level : null;
  const goal = GOALS.some((g) => g.code === body.goal) ? body.goal : null;
  if (name.length < 2) return jsonError("Informe seu nome.");
  if (!nativeLanguage || !targetLanguage || !level || !goal) return jsonError("Confira os campos do perfil.");
  if (nativeLanguage === targetLanguage)
    return jsonError("A língua que você quer aprender precisa ser diferente da sua língua.");

  await prisma.user.update({ where: { id: user.id }, data: { name } });
  const profile = await prisma.learningProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, nativeLanguage, targetLanguage, level, goal },
    update: { nativeLanguage, targetLanguage, level, goal },
  });
  return NextResponse.json({ ok: true, profile });
}
