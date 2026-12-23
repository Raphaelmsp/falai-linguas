import { NextResponse } from "next/server";
import { getCurrentUser } from "./auth";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) return { user: null, response: jsonError("Você precisa entrar para continuar.", 401) };
  return { user, response: null };
}

export function dailyLimit(): number {
  const n = Number(process.env.FREE_DAILY_MESSAGE_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 30;
}
