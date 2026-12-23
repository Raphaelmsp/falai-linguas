// Catálogo de línguas. Para adicionar outra, basta uma entrada aqui:
// code = ISO 639-1 (guardado no banco), speech = BCP-47 (voz do navegador).
export type Language = {
  code: string;
  name: string;
  nativeName: string;
  speech: string;
  flag: string;
};

export const LANGUAGES: Language[] = [
  { code: "en", name: "Inglês", nativeName: "English", speech: "en-US", flag: "🇺🇸" },
  { code: "es", name: "Espanhol", nativeName: "Español", speech: "es-ES", flag: "🇪🇸" },
  { code: "fr", name: "Francês", nativeName: "Français", speech: "fr-FR", flag: "🇫🇷" },
  { code: "de", name: "Alemão", nativeName: "Deutsch", speech: "de-DE", flag: "🇩🇪" },
  { code: "it", name: "Italiano", nativeName: "Italiano", speech: "it-IT", flag: "🇮🇹" },
  { code: "pt", name: "Português", nativeName: "Português", speech: "pt-BR", flag: "🇧🇷" },
];

export function getLanguage(code: string): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export function isValidLanguage(code: unknown): code is string {
  return typeof code === "string" && LANGUAGES.some((l) => l.code === code);
}

export const LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const;
export type Level = (typeof LEVELS)[number];

export const LEVEL_LABELS: Record<string, string> = {
  A1: "A1 · Iniciante",
  A2: "A2 · Básico",
  B1: "B1 · Intermediário",
  B2: "B2 · Intermediário avançado",
  C1: "C1 · Avançado",
};

export const GOALS = [
  { code: "conversacao", label: "Conversação do dia a dia" },
  { code: "viagem", label: "Viagem" },
  { code: "trabalho", label: "Trabalho" },
  { code: "entrevista", label: "Entrevista de emprego" },
  { code: "estudos", label: "Estudos / prova" },
] as const;

export const SCENARIOS = [
  { code: "livre", label: "Conversa livre", hint: "Fale do seu dia, hobbies, planos…" },
  { code: "viagem", label: "Viagem", hint: "Aeroporto, hotel, pedir informação na rua" },
  { code: "restaurante", label: "Restaurante", hint: "Pedir o cardápio, fazer o pedido, pagar" },
  { code: "trabalho", label: "Trabalho", hint: "Reunião, e-mail falado, apresentar um projeto" },
  { code: "entrevista", label: "Entrevista de emprego", hint: "Falar de você e da sua experiência" },
  { code: "atendimento", label: "Atendimento ao cliente", hint: "Resolver um problema com educação" },
] as const;

export function getScenario(code: string) {
  return SCENARIOS.find((s) => s.code === code) ?? SCENARIOS[0];
}
