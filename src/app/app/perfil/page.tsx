import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import PerfilForm from "./PerfilForm";

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <>
      <h1>Perfil de aprendizagem</h1>
      <p className="muted">
        Essas escolhas valem para as próximas conversas. Conversas antigas mantêm a língua e o
        nível de quando foram criadas.
      </p>
      <PerfilForm
        initial={{
          name: user.name,
          email: user.email,
          nativeLanguage: user.profile?.nativeLanguage ?? "pt",
          targetLanguage: user.profile?.targetLanguage ?? "en",
          level: user.profile?.level ?? "A1",
          goal: user.profile?.goal ?? "conversacao",
        }}
      />
    </>
  );
}
