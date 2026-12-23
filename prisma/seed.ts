// Seed demo LOCAL: cria um usuário de demonstração com uma conversa e
// vocabulário de exemplo (rotulados como demo). Nunca rode em produção
// com senha fraca — o seed recusa.
import { PrismaClient } from "@prisma/client";
import { createHash, randomBytes, scryptSync } from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

async function main() {
  const email = (process.env.DEMO_USER_EMAIL || "demo@falai.local").toLowerCase();
  const password = process.env.DEMO_USER_PASSWORD || "";

  if (process.env.NODE_ENV === "production" && password.length < 12) {
    throw new Error(
      "Seed recusado em produção: defina DEMO_USER_PASSWORD com pelo menos 12 caracteres ou não rode o seed.",
    );
  }
  if (!password) {
    throw new Error(
      "Defina DEMO_USER_PASSWORD no .env para criar o usuário demo (ex.: DEMO_USER_PASSWORD=demo-local-123).",
    );
  }
  if (password.length < 8) throw new Error("DEMO_USER_PASSWORD precisa ter pelo menos 8 caracteres.");

  const user = await prisma.user.upsert({
    where: { email },
    create: {
      name: "Aluno Demo",
      email,
      passwordHash: hashPassword(password),
      profile: {
        create: { nativeLanguage: "pt", targetLanguage: "en", level: "A2", goal: "viagem" },
      },
    },
    update: {},
  });

  const existing = await prisma.conversation.findFirst({
    where: { userId: user.id, title: { contains: "(demo)" } },
  });
  if (!existing) {
    await prisma.conversation.create({
      data: {
        userId: user.id,
        title: "Viagem · Inglês A2 (demo)",
        scenario: "viagem",
        nativeLanguage: "pt",
        targetLanguage: "en",
        level: "A2",
        messages: {
          create: [
            {
              role: "assistant",
              content: "Welcome to the airport! Where are you flying to today?",
              translation: "Bem-vindo ao aeroporto! Para onde você vai voar hoje?",
            },
            {
              role: "user",
              content: "I am go to London tomorrow.",
              correction:
                "Quase! O certo é: “I am going to London tomorrow.” — depois de “am/is/are” use o verbo com -ing: “I am going”.",
            },
            {
              role: "assistant",
              content: "London, nice! Do you have your boarding pass and passport ready?",
              translation: "Londres, legal! Você está com o cartão de embarque e o passaporte prontos?",
            },
          ],
        },
      },
    });
  }

  const vocab: [string, string][] = [
    ["boarding pass", "cartão de embarque"],
    ["gate", "portão de embarque"],
    ["How was your day?", "Como foi seu dia?"],
  ];
  for (const [term, translation] of vocab) {
    await prisma.vocabularyItem.upsert({
      where: { userId_term_language: { userId: user.id, term, language: "en" } },
      create: { userId: user.id, term, translation, language: "en" },
      update: {},
    });
  }

  // Só um identificador curto no log, nunca a senha.
  const tag = createHash("sha256").update(email).digest("hex").slice(0, 8);
  console.log(`Seed demo pronto: usuário ${email} (#${tag}), 1 conversa demo, ${vocab.length} palavras.`);
}

main()
  .catch((e) => {
    console.error(e.message || e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
