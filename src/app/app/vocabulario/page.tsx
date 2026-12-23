import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import VocabClient from "./VocabClient";

export const dynamic = "force-dynamic";

export default async function VocabularioPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const items = await prisma.vocabularyItem.findMany({
    where: { userId: user.id },
    orderBy: [{ nextReviewAt: "asc" }, { createdAt: "desc" }],
  });
  return (
    <>
      <h1>Vocabulário</h1>
      <p className="muted">
        Palavras e expressões que você salvou nas conversas. Revise os flashcards: o que você já
        sabe volta em 3 dias; o que ainda não sabe, amanhã.
      </p>
      <VocabClient
        initialItems={items.map((i) => ({
          id: i.id,
          term: i.term,
          translation: i.translation,
          language: i.language,
          example: i.example,
          nextReviewAt: i.nextReviewAt.toISOString(),
          reviewCount: i.reviewCount,
        }))}
      />
    </>
  );
}
