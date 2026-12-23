import { getLanguage, getScenario } from "./languages";

// Motor do tutor. Com AI_API_KEY configurada, chama um endpoint compatível
// com a API da OpenAI. Sem chave, usa o tutor de demonstração local
// (respostas roteirizadas) — a tela rotula isso como "modo demonstração".

export type TutorVocab = { term: string; translation: string };
export type TutorReply = {
  reply: string;
  correction: string | null;
  translation: string | null;
  vocabulary: TutorVocab[];
  mode: "ai" | "demo";
};

export type TutorInput = {
  nativeLanguage: string;
  targetLanguage: string;
  level: string;
  scenario: string;
  history: { role: string; content: string }[];
  userText: string;
};

export function aiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY?.trim());
}

export async function tutorReply(input: TutorInput): Promise<TutorReply> {
  if (aiConfigured()) {
    try {
      return await aiReply(input);
    } catch (err) {
      console.error("Falha na IA real, caindo para o tutor demo:", err);
    }
  }
  return demoReply(input);
}

// ---------------------------------------------------------------- IA real
async function aiReply(input: TutorInput): Promise<TutorReply> {
  const native = getLanguage(input.nativeLanguage);
  const target = getLanguage(input.targetLanguage);
  const scenario = getScenario(input.scenario);
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";

  const system = [
    `Você é um tutor de conversação de ${target.name} para um aluno cuja língua nativa é ${native.name}, nível ${input.level} (CEFR).`,
    `Cenário da conversa: ${scenario.label} (${scenario.hint}).`,
    `Responda SEMPRE em ${target.name}, em frases adequadas ao nível ${input.level}, mantendo a conversa andando com uma pergunta ou convite para o aluno falar mais.`,
    `Se a última frase do aluno tiver erro, corrija com gentileza. Se estiver certa, correction deve ser null.`,
    `Responda SOMENTE com JSON válido, sem markdown, neste formato:`,
    `{"reply":"sua resposta em ${target.name}","correction":"frase do aluno corrigida + explicação curta em ${native.name}, ou null","translation":"tradução da sua resposta para ${native.name}","vocabulary":[{"term":"palavra ou expressão útil da sua resposta","translation":"tradução para ${native.name}"}]}`,
    `vocabulary: no máximo 3 itens, só termos realmente úteis para o nível do aluno.`,
  ].join("\n");

  const messages = [
    { role: "system", content: system },
    ...input.history.slice(-10).map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content,
    })),
    { role: "user", content: input.userText },
  ];

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.AI_API_KEY}`,
    },
    body: JSON.stringify({ model, messages, temperature: 0.7 }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`IA respondeu HTTP ${res.status}`);
  const data = await res.json();
  const raw: string = data?.choices?.[0]?.message?.content ?? "";
  const jsonText = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const parsed = JSON.parse(jsonText);
  if (typeof parsed.reply !== "string" || !parsed.reply.trim()) {
    throw new Error("IA devolveu JSON sem reply");
  }
  return {
    reply: parsed.reply.trim(),
    correction: typeof parsed.correction === "string" && parsed.correction.trim() ? parsed.correction.trim() : null,
    translation: typeof parsed.translation === "string" && parsed.translation.trim() ? parsed.translation.trim() : null,
    vocabulary: Array.isArray(parsed.vocabulary)
      ? parsed.vocabulary
          .filter((v: unknown) => v && typeof (v as TutorVocab).term === "string" && typeof (v as TutorVocab).translation === "string")
          .slice(0, 3)
      : [],
    mode: "ai",
  };
}

// ------------------------------------------------------- tutor de demonstração
type DemoLine = { text: string; pt: string; en: string; vocab?: [string, string, string][] };
// vocab: [termo, tradução pt, tradução en]

const DEMO: Record<string, { open: Record<string, DemoLine>; follow: DemoLine[] }> = {
  en: {
    open: {
      livre: { text: "Hi! Great to see you. How was your day? Tell me one good thing that happened.", pt: "Oi! Que bom te ver. Como foi seu dia? Me conta uma coisa boa que aconteceu.", en: "Hi! How was your day?", vocab: [["How was your day?", "Como foi seu dia?", "How was your day?"]] },
      viagem: { text: "Welcome to the airport! Where are you flying to today?", pt: "Bem-vindo ao aeroporto! Para onde você vai voar hoje?", en: "Where are you flying to?", vocab: [["boarding pass", "cartão de embarque", "boarding pass"], ["gate", "portão de embarque", "gate"]] },
      restaurante: { text: "Good evening! Here is the menu. Would you like something to drink first?", pt: "Boa noite! Aqui está o cardápio. Quer algo para beber primeiro?", en: "Would you like something to drink?", vocab: [["menu", "cardápio", "menu"], ["Would you like…?", "Você gostaria de…?", "Would you like…?"]] },
      trabalho: { text: "Morning! Before we start the meeting, can you tell me what you worked on yesterday?", pt: "Bom dia! Antes de começar a reunião, pode me contar no que você trabalhou ontem?", en: "What did you work on yesterday?", vocab: [["meeting", "reunião", "meeting"], ["deadline", "prazo", "deadline"]] },
      entrevista: { text: "Thanks for coming. To start, tell me a little about yourself and your experience.", pt: "Obrigado por vir. Para começar, me fale um pouco de você e da sua experiência.", en: "Tell me about yourself.", vocab: [["experience", "experiência", "experience"], ["strength", "ponto forte", "strength"]] },
      atendimento: { text: "Hello, thanks for calling. How can I help you today?", pt: "Olá, obrigado por ligar. Como posso ajudar você hoje?", en: "How can I help you?", vocab: [["How can I help you?", "Como posso ajudar?", "How can I help you?"]] },
    },
    follow: [
      { text: "Interesting! Can you tell me more about that? What happened next?", pt: "Interessante! Pode me contar mais? O que aconteceu depois?", en: "What happened next?", vocab: [["What happened next?", "O que aconteceu depois?", "What happened next?"]] },
      { text: "I see. And how do you feel about it? Happy, tired, excited?", pt: "Entendi. E como você se sente sobre isso? Feliz, cansado, animado?", en: "How do you feel about it?", vocab: [["excited", "animado(a)", "excited"], ["tired", "cansado(a)", "tired"]] },
      { text: "Good! Now try to say it in a longer sentence. What are your plans for tomorrow?", pt: "Bom! Agora tente uma frase mais longa. Quais são seus planos para amanhã?", en: "What are your plans for tomorrow?", vocab: [["plans", "planos", "plans"], ["tomorrow", "amanhã", "tomorrow"]] },
      { text: "Nice work. One more: what do you like to do on weekends?", pt: "Bom trabalho. Mais uma: o que você gosta de fazer nos fins de semana?", en: "What do you like to do on weekends?", vocab: [["weekend", "fim de semana", "weekend"]] },
    ],
  },
  es: {
    open: {
      livre: { text: "¡Hola! ¿Cómo estás hoy? Cuéntame algo bueno de tu día.", pt: "Olá! Como você está hoje? Me conta algo bom do seu dia.", en: "How are you today? Tell me something good about your day.", vocab: [["¿Cómo estás?", "Como você está?", "How are you?"]] },
      viagem: { text: "¡Bienvenido al aeropuerto! ¿A dónde viajas hoy?", pt: "Bem-vindo ao aeroporto! Para onde você viaja hoje?", en: "Welcome to the airport! Where are you traveling today?", vocab: [["tarjeta de embarque", "cartão de embarque", "boarding pass"]] },
      restaurante: { text: "¡Buenas noches! Aquí está el menú. ¿Quieres algo para beber?", pt: "Boa noite! Aqui está o cardápio. Quer algo para beber?", en: "Here is the menu. Would you like something to drink?", vocab: [["menú", "cardápio", "menu"], ["cuenta", "conta", "bill"]] },
      trabalho: { text: "¡Buenos días! Antes de la reunión, ¿en qué trabajaste ayer?", pt: "Bom dia! Antes da reunião, no que você trabalhou ontem?", en: "Before the meeting, what did you work on yesterday?", vocab: [["reunión", "reunião", "meeting"]] },
      entrevista: { text: "Gracias por venir. Para empezar, háblame un poco de ti y de tu experiencia.", pt: "Obrigado por vir. Para começar, fale um pouco de você e da sua experiência.", en: "Tell me a little about yourself and your experience.", vocab: [["experiencia", "experiência", "experience"]] },
      atendimento: { text: "Hola, gracias por llamar. ¿En qué puedo ayudarte?", pt: "Olá, obrigado por ligar. Como posso ajudar?", en: "How can I help you?", vocab: [["¿En qué puedo ayudarte?", "Como posso ajudar?", "How can I help you?"]] },
    },
    follow: [
      { text: "¡Interesante! Cuéntame más. ¿Qué pasó después?", pt: "Interessante! Me conta mais. O que aconteceu depois?", en: "Tell me more. What happened next?", vocab: [["después", "depois", "afterwards"]] },
      { text: "Entiendo. ¿Y cuáles son tus planes para mañana?", pt: "Entendo. E quais são seus planos para amanhã?", en: "What are your plans for tomorrow?", vocab: [["mañana", "amanhã", "tomorrow"], ["planes", "planos", "plans"]] },
      { text: "¡Muy bien! ¿Qué te gusta hacer los fines de semana?", pt: "Muito bem! O que você gosta de fazer nos fins de semana?", en: "What do you like to do on weekends?", vocab: [["fin de semana", "fim de semana", "weekend"]] },
    ],
  },
  fr: {
    open: {
      livre: { text: "Bonjour ! Comment s'est passée ta journée ? Raconte-moi quelque chose de bien.", pt: "Olá! Como foi seu dia? Me conta algo bom.", en: "How was your day? Tell me something good.", vocab: [["journée", "dia (período)", "day"]] },
      viagem: { text: "Bienvenue à l'aéroport ! Où voyagez-vous aujourd'hui ?", pt: "Bem-vindo ao aeroporto! Para onde você viaja hoje?", en: "Welcome to the airport! Where are you traveling today?", vocab: [["carte d'embarquement", "cartão de embarque", "boarding pass"]] },
      restaurante: { text: "Bonsoir ! Voici le menu. Vous voulez quelque chose à boire ?", pt: "Boa noite! Aqui está o cardápio. Quer algo para beber?", en: "Here is the menu. Would you like something to drink?", vocab: [["addition", "conta", "bill"]] },
      trabalho: { text: "Bonjour ! Avant la réunion, sur quoi avez-vous travaillé hier ?", pt: "Bom dia! Antes da reunião, no que você trabalhou ontem?", en: "Before the meeting, what did you work on yesterday?", vocab: [["réunion", "reunião", "meeting"]] },
      entrevista: { text: "Merci d'être venu. Pour commencer, parlez-moi de vous et de votre expérience.", pt: "Obrigado por vir. Para começar, fale de você e da sua experiência.", en: "Tell me about yourself and your experience.", vocab: [["expérience", "experiência", "experience"]] },
      atendimento: { text: "Bonjour, merci d'appeler. Comment puis-je vous aider ?", pt: "Olá, obrigado por ligar. Como posso ajudar?", en: "How can I help you?", vocab: [["Comment puis-je vous aider ?", "Como posso ajudar?", "How can I help you?"]] },
    },
    follow: [
      { text: "Intéressant ! Raconte-moi la suite. Que s'est-il passé ensuite ?", pt: "Interessante! Me conta o resto. O que aconteceu depois?", en: "Tell me more. What happened next?", vocab: [["ensuite", "depois", "then"]] },
      { text: "Je vois. Quels sont tes projets pour demain ?", pt: "Entendi. Quais são seus planos para amanhã?", en: "What are your plans for tomorrow?", vocab: [["demain", "amanhã", "tomorrow"]] },
      { text: "Très bien ! Qu'est-ce que tu aimes faire le week-end ?", pt: "Muito bem! O que você gosta de fazer no fim de semana?", en: "What do you like to do on weekends?", vocab: [["week-end", "fim de semana", "weekend"]] },
    ],
  },
  de: {
    open: {
      livre: { text: "Hallo! Wie war dein Tag? Erzähl mir etwas Gutes von heute.", pt: "Olá! Como foi seu dia? Me conta algo bom de hoje.", en: "How was your day? Tell me something good.", vocab: [["Wie war dein Tag?", "Como foi seu dia?", "How was your day?"]] },
      viagem: { text: "Willkommen am Flughafen! Wohin fliegen Sie heute?", pt: "Bem-vindo ao aeroporto! Para onde você voa hoje?", en: "Welcome to the airport! Where are you flying today?", vocab: [["Bordkarte", "cartão de embarque", "boarding pass"]] },
      restaurante: { text: "Guten Abend! Hier ist die Speisekarte. Möchten Sie etwas trinken?", pt: "Boa noite! Aqui está o cardápio. Quer algo para beber?", en: "Here is the menu. Would you like something to drink?", vocab: [["Speisekarte", "cardápio", "menu"], ["Rechnung", "conta", "bill"]] },
      trabalho: { text: "Guten Morgen! Woran haben Sie gestern gearbeitet?", pt: "Bom dia! No que você trabalhou ontem?", en: "What did you work on yesterday?", vocab: [["Besprechung", "reunião", "meeting"]] },
      entrevista: { text: "Danke für Ihr Kommen. Erzählen Sie mir etwas über sich und Ihre Erfahrung.", pt: "Obrigado por vir. Fale um pouco de você e da sua experiência.", en: "Tell me about yourself and your experience.", vocab: [["Erfahrung", "experiência", "experience"]] },
      atendimento: { text: "Hallo, danke für Ihren Anruf. Wie kann ich Ihnen helfen?", pt: "Olá, obrigado por ligar. Como posso ajudar?", en: "How can I help you?", vocab: [["Wie kann ich Ihnen helfen?", "Como posso ajudar?", "How can I help you?"]] },
    },
    follow: [
      { text: "Interessant! Erzähl mir mehr. Was ist dann passiert?", pt: "Interessante! Me conta mais. O que aconteceu depois?", en: "Tell me more. What happened next?", vocab: [["dann", "depois/então", "then"]] },
      { text: "Verstehe. Was sind deine Pläne für morgen?", pt: "Entendi. Quais são seus planos para amanhã?", en: "What are your plans for tomorrow?", vocab: [["morgen", "amanhã", "tomorrow"]] },
      { text: "Sehr gut! Was machst du gern am Wochenende?", pt: "Muito bem! O que você gosta de fazer no fim de semana?", en: "What do you like to do on weekends?", vocab: [["Wochenende", "fim de semana", "weekend"]] },
    ],
  },
  it: {
    open: {
      livre: { text: "Ciao! Com'è andata la tua giornata? Raccontami qualcosa di bello.", pt: "Oi! Como foi seu dia? Me conta algo bom.", en: "How was your day? Tell me something good.", vocab: [["giornata", "dia", "day"]] },
      viagem: { text: "Benvenuto in aeroporto! Dove viaggi oggi?", pt: "Bem-vindo ao aeroporto! Para onde você viaja hoje?", en: "Welcome to the airport! Where are you traveling today?", vocab: [["carta d'imbarco", "cartão de embarque", "boarding pass"]] },
      restaurante: { text: "Buonasera! Ecco il menù. Vuoi qualcosa da bere?", pt: "Boa noite! Aqui está o cardápio. Quer algo para beber?", en: "Here is the menu. Would you like something to drink?", vocab: [["conto", "conta", "bill"]] },
      trabalho: { text: "Buongiorno! Prima della riunione: a cosa hai lavorato ieri?", pt: "Bom dia! Antes da reunião: no que você trabalhou ontem?", en: "What did you work on yesterday?", vocab: [["riunione", "reunião", "meeting"]] },
      entrevista: { text: "Grazie per essere venuto. Per iniziare, parlami di te e della tua esperienza.", pt: "Obrigado por vir. Para começar, fale de você e da sua experiência.", en: "Tell me about yourself and your experience.", vocab: [["esperienza", "experiência", "experience"]] },
      atendimento: { text: "Pronto, grazie per aver chiamato. Come posso aiutarti?", pt: "Alô, obrigado por ligar. Como posso ajudar?", en: "How can I help you?", vocab: [["Come posso aiutarti?", "Como posso ajudar?", "How can I help you?"]] },
    },
    follow: [
      { text: "Interessante! Raccontami di più. Cosa è successo dopo?", pt: "Interessante! Me conta mais. O que aconteceu depois?", en: "Tell me more. What happened next?", vocab: [["dopo", "depois", "after"]] },
      { text: "Capisco. Quali sono i tuoi piani per domani?", pt: "Entendi. Quais são seus planos para amanhã?", en: "What are your plans for tomorrow?", vocab: [["domani", "amanhã", "tomorrow"]] },
      { text: "Molto bene! Cosa ti piace fare nel fine settimana?", pt: "Muito bem! O que você gosta de fazer no fim de semana?", en: "What do you like to do on weekends?", vocab: [["fine settimana", "fim de semana", "weekend"]] },
    ],
  },
  pt: {
    open: {
      livre: { text: "Oi! Como foi seu dia? Me conta uma coisa boa que aconteceu hoje.", pt: "Oi! Como foi seu dia?", en: "Hi! How was your day? Tell me one good thing that happened today.", vocab: [["Como foi seu dia?", "How was your day?", "How was your day?"]] },
      viagem: { text: "Bem-vindo ao aeroporto! Para onde você vai viajar hoje?", pt: "Para onde você vai viajar hoje?", en: "Welcome to the airport! Where are you traveling today?", vocab: [["cartão de embarque", "boarding pass", "boarding pass"]] },
      restaurante: { text: "Boa noite! Aqui está o cardápio. Quer algo para beber primeiro?", pt: "Quer algo para beber?", en: "Good evening! Here is the menu. Would you like something to drink first?", vocab: [["cardápio", "menu", "menu"], ["conta", "bill", "bill"]] },
      trabalho: { text: "Bom dia! Antes da reunião, me conta: no que você trabalhou ontem?", pt: "No que você trabalhou ontem?", en: "Morning! Before the meeting, what did you work on yesterday?", vocab: [["reunião", "meeting", "meeting"]] },
      entrevista: { text: "Obrigado por vir. Para começar, me fale um pouco de você e da sua experiência.", pt: "Me fale de você.", en: "Thanks for coming. Tell me a little about yourself and your experience.", vocab: [["experiência", "experience", "experience"]] },
      atendimento: { text: "Olá, obrigado por ligar. Como posso ajudar você hoje?", pt: "Como posso ajudar?", en: "Hello, thanks for calling. How can I help you today?", vocab: [["Como posso ajudar?", "How can I help you?", "How can I help you?"]] },
    },
    follow: [
      { text: "Interessante! Me conta mais: o que aconteceu depois?", pt: "O que aconteceu depois?", en: "Interesting! Tell me more: what happened next?", vocab: [["depois", "afterwards", "afterwards"]] },
      { text: "Entendi. E quais são seus planos para amanhã?", pt: "Quais são seus planos para amanhã?", en: "I see. What are your plans for tomorrow?", vocab: [["amanhã", "tomorrow", "tomorrow"]] },
      { text: "Muito bem! O que você gosta de fazer no fim de semana?", pt: "O que você gosta de fazer no fim de semana?", en: "Very good! What do you like to do on weekends?", vocab: [["fim de semana", "weekend", "weekend"]] },
    ],
  },
};

// Correções simples de padrões conhecidos (só no modo demonstração).
const CORRECTIONS: Record<string, { pattern: RegExp; fix: (s: string) => string; note: string }[]> = {
  en: [
    { pattern: /\bi am go\b/i, fix: (s) => s.replace(/\bi am go\b/i, "I am going"), note: "depois de “am/is/are” use o verbo com -ing: “I am going”." },
    { pattern: /\bi has\b/i, fix: (s) => s.replace(/\bi has\b/i, "I have"), note: "com “I” o verbo é “have”, não “has”." },
    { pattern: /\b(he|she|it) don't\b/i, fix: (s) => s.replace(/\bdon't\b/i, "doesn't"), note: "com he/she/it use “doesn't”." },
    { pattern: /\bi no (understand|know|speak)\b/i, fix: (s) => s.replace(/\bi no\b/i, "I don't"), note: "a negação é “I don't”, não “I no”." },
    { pattern: /\byesterday i go\b/i, fix: (s) => s.replace(/\byesterday i go\b/i, "Yesterday I went"), note: "passado de “go” é “went”." },
    { pattern: /(^|\s)i(\s)/, fix: (s) => s.replace(/(^|\s)i(\s)/, "$1I$2"), note: "“I” (eu) é sempre maiúsculo em inglês." },
  ],
  es: [
    { pattern: /\byo es\b/i, fix: (s) => s.replace(/\byo es\b/i, "yo soy"), note: "com “yo” o verbo ser é “soy”." },
    { pattern: /\byo tiene\b/i, fix: (s) => s.replace(/\byo tiene\b/i, "yo tengo"), note: "com “yo” o verbo tener é “tengo”." },
    { pattern: /\bnosotros es\b/i, fix: (s) => s.replace(/\bnosotros es\b/i, "nosotros somos"), note: "com “nosotros” use “somos”." },
  ],
  fr: [
    { pattern: /\bje suis aller\b/i, fix: (s) => s.replace(/\bje suis aller\b/i, "je vais"), note: "para “eu vou” diga “je vais”." },
    { pattern: /\btu est\b/i, fix: (s) => s.replace(/\btu est\b/i, "tu es"), note: "com “tu” o verbo être é “es”." },
  ],
  de: [
    { pattern: /\bich ist\b/i, fix: (s) => s.replace(/\bich ist\b/i, "ich bin"), note: "com “ich” o verbo sein é “bin”." },
    { pattern: /\bich habe gegangen\b/i, fix: (s) => s.replace(/\bich habe gegangen\b/i, "ich bin gegangen"), note: "verbos de movimento usam “sein” no perfeito." },
  ],
  it: [
    { pattern: /\bio è\b/i, fix: (s) => s.replace(/\bio è\b/i, "io sono"), note: "com “io” o verbo essere é “sono”." },
    { pattern: /\bio ha\b/i, fix: (s) => s.replace(/\bio ha\b/i, "io ho"), note: "com “io” o verbo avere é “ho”." },
  ],
  pt: [
    { pattern: /\beu é\b/i, fix: (s) => s.replace(/\beu é\b/i, "eu sou"), note: "com “eu” o verbo ser é “sou”." },
    { pattern: /\bnós vai\b/i, fix: (s) => s.replace(/\bnós vai\b/i, "nós vamos"), note: "com “nós” use “vamos”." },
  ],
};

export function demoOpening(targetLanguage: string, scenario: string, nativeLanguage: string): TutorReply {
  const script = DEMO[targetLanguage] ?? DEMO.en;
  const line = script.open[scenario] ?? script.open.livre;
  return lineToReply(line, nativeLanguage, null);
}

function lineToReply(line: DemoLine, nativeLanguage: string, correction: string | null): TutorReply {
  const usePt = nativeLanguage === "pt";
  return {
    reply: line.text,
    correction,
    translation: usePt ? line.pt : line.en,
    vocabulary: (line.vocab ?? []).map(([term, pt, en]) => ({
      term,
      translation: usePt ? pt : en,
    })),
    mode: "demo",
  };
}

function demoReply(input: TutorInput): TutorReply {
  const script = DEMO[input.targetLanguage] ?? DEMO.en;
  const assistantTurns = input.history.filter((m) => m.role === "assistant").length;
  // A primeira fala do tutor é a abertura (criada com a conversa);
  // daí em diante alterna as perguntas de continuação.
  const idx = Math.max(0, assistantTurns - 1) % script.follow.length;
  const line = script.follow[idx];

  let correction: string | null = null;
  for (const rule of CORRECTIONS[input.targetLanguage] ?? []) {
    if (rule.pattern.test(input.userText)) {
      const fixed = rule.fix(input.userText.trim());
      correction = `Quase! O certo é: “${fixed}” — ${rule.note}`;
      break;
    }
  }
  return lineToReply(line, input.nativeLanguage, correction);
}
