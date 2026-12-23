import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/api";
import { GOALS, LEVELS, isValidLanguage } from "@/lib/languages";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return jsonError("Dados inválidos.");
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const nativeLanguage = isValidLanguage(body.nativeLanguage) ? body.nativeLanguage : "pt";
  const targetLanguage = isValidLanguage(body.targetLanguage) ? body.targetLanguage : "en";
  const level = LEVELS.includes(body.level) ? body.level : "A1";
  const goal = GOALS.some((g) => g.code === body.goal) ? body.goal : "conversacao";

  if (name.length < 2) return jsonError("Informe seu nome.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Informe um e-mail válido.");
  if (password.length < 8) return jsonError("A senha precisa ter pelo menos 8 caracteres.");
  if (nativeLanguage === targetLanguage)
    return jsonError("A língua que você quer aprender precisa ser diferente da sua língua.");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return jsonError("Já existe uma conta com esse e-mail. Tente entrar.", 409);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: hashPassword(password),
      profile: { create: { nativeLanguage, targetLanguage, level, goal } },
    },
  });
  await setSessionCookie(user.id);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
}
