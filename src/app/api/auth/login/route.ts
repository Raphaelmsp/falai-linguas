import { NextResponse } from "next/server";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/api";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return jsonError("Dados inválidos.");
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const user = await prisma.user.findUnique({ where: { email } });
  // Mesma mensagem para e-mail inexistente e senha errada.
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return jsonError("E-mail ou senha incorretos.", 401);
  }
  await setSessionCookie(user.id);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
}
