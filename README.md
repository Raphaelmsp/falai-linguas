# Falaí Línguas

App web para aprender línguas **conversando** — por texto e por voz. O tutor responde na
língua que você está aprendendo, corrige seus erros com gentileza, mostra a tradução quando
você pede e guarda as palavras novas para revisão espaçada em flashcards.

Línguas iniciais: inglês, espanhol, francês, alemão, italiano e português (a estrutura aceita
qualquer outra: basta adicionar uma entrada em `src/lib/languages.ts` com o código ISO e o
código BCP-47 de voz).

## Stack

- Next.js (App Router) + TypeScript
- Prisma + MySQL
- CSS próprio, sem framework de UI
- Cadastro/login próprios: senha com hash scrypt, sessão em cookie httpOnly assinado (HMAC)
- Voz pelo navegador: `SpeechRecognition` (microfone) e `speechSynthesis` (ouvir o tutor)

## Como rodar local

Pré-requisitos: Node.js 20+ e um MySQL 8 (ou MariaDB 10.6+) rodando.

```bash
npm install
cp .env.example .env   # ajuste DATABASE_URL e AUTH_SECRET
npx prisma migrate dev # cria as tabelas
npm run dev            # http://localhost:3000
```

Crie o banco e o usuário no MySQL antes, por exemplo:

```sql
CREATE DATABASE falai_linguas CHARACTER SET utf8mb4;
CREATE USER 'falai'@'localhost' IDENTIFIED BY 'troque-esta-senha';
GRANT ALL PRIVILEGES ON falai_linguas.* TO 'falai'@'localhost';
```

### Usuário demo (opcional, só local)

Defina `DEMO_USER_PASSWORD` no `.env` (mínimo 8 caracteres) e rode:

```bash
npm run db:seed
```

Isso cria o usuário `demo@falai.local` (ou o e-mail de `DEMO_USER_EMAIL`) com uma conversa e
vocabulário de exemplo rotulados como demo. Em produção o seed **recusa** senha ausente ou
fraca (menos de 12 caracteres).

## Ligando a IA real

Sem chave, o app roda com o **tutor de demonstração**: respostas roteirizadas por
cenário/língua e correções simples de padrões conhecidos. A tela mostra o selo
“modo demonstração” — ele nunca finge ser IA.

Para ligar a IA de verdade, preencha no `.env`:

```bash
AI_API_KEY="sua-chave"
AI_BASE_URL="https://api.openai.com/v1"   # qualquer endpoint compatível com a API da OpenAI
AI_MODEL="gpt-4o-mini"
```

O servidor pede à IA um JSON com `reply`, `correction`, `translation` e até 3 itens de
`vocabulary`. Se a chamada falhar, o app cai para o tutor demo em vez de quebrar a conversa.

## Rodar local (PC) e depois na VM

Local, com Docker para o MySQL (porta 3307 para não conflitar com um MySQL já instalado):

```bash
git clone https://github.com/Raphaelmsp/falai-linguas.git
cd falai-linguas
docker compose up -d
npm install
```

Crie o `.env` a partir do `.env.example` com, para o banco local acima:
`DATABASE_URL="mysql://falai:falai_local@localhost:3307/falai_linguas"` e um
`AUTH_SECRET` longo e aleatório. Depois:

```bash
npx prisma migrate dev
npm run dev
```

Abra http://localhost:3000 (microfone funciona em localhost no Chrome/Edge).
Sem Docker, use qualquer MySQL 8 local e ajuste a `DATABASE_URL`.

Na VM, o mesmo código sobe isolado dos outros sistemas: pasta própria
(`~/falai-linguas`), banco e usuário MySQL próprios, `.env` próprio, processo
pm2 próprio em porta livre (ex.: 3003) e túnel Cloudflare próprio se quiser
acesso externo — sem expor a porta 3306 e sem tocar nos outros apps.

## Deploy de teste: Vercel + TiDB Cloud Starter

1. Crie uma instância **TiDB Cloud Starter** (grátis) e, em **Connect**, escolha
   **Public** + **Prisma** e gere a senha. A `DATABASE_URL` fica no formato
   `mysql://USUARIO:SENHA@HOST:4000/BANCO?sslaccept=strict` (o `sslaccept=strict` é
   obrigatório no endpoint público do TiDB).
2. Na Vercel, importe o repositório e cadastre as variáveis de ambiente
   `DATABASE_URL`, `AUTH_SECRET` (valor longo e aleatório) e, se quiser,
   `FREE_DAILY_MESSAGE_LIMIT`. Nunca cole esses valores em chat nem no código.
3. O `vercel.json` faz o build rodar `prisma migrate deploy` antes do `next build`,
   então as tabelas são criadas/atualizadas no deploy. Sem `AI_API_KEY`, o app sobe
   com o tutor de demonstração rotulado.

TiDB é compatível com MySQL (não é MySQL puro): o Prisma usa `provider = "mysql"`
sem alteração. Para produção com MySQL de verdade, basta trocar a `DATABASE_URL`.

## Limite de uso

`FREE_DAILY_MESSAGE_LIMIT` (padrão 30) limita as mensagens por dia de cada usuário no plano
gratuito. O limite é aplicado no servidor e a tela mostra quantas mensagens restam.

## Limites honestos

- **A voz depende do navegador.** O microfone (`SpeechRecognition`) funciona no Chrome/Edge;
  no Firefox e em alguns navegadores ele não existe — nesse caso o app avisa e o aluno escreve.
  Ouvir o tutor (`speechSynthesis`) funciona na maioria dos navegadores, mas a qualidade e as
  vozes disponíveis variam por aparelho.
- **Sem `AI_API_KEY`, não há IA**: o tutor demo segue roteiros fixos e só corrige padrões
  conhecidos. É para conhecer o app, não para aprender de verdade.
- A tradução do modo demo cobre português e inglês como língua nativa; nas outras línguas
  nativas ela cai para inglês. Com a IA real, a tradução sai na língua nativa escolhida.
- A revisão espaçada é básica de propósito: “sei” volta em 3 dias, “revisar” volta amanhã.
- Não há recuperação de senha, confirmação de e-mail nem pagamento neste MVP.

## Estrutura

```
prisma/schema.prisma     User, LearningProfile, Conversation, Message, VocabularyItem
prisma/seed.ts           usuário demo local (recusa senha fraca em produção)
src/lib/languages.ts     catálogo de línguas, níveis, objetivos e cenários
src/lib/auth.ts          hash de senha (scrypt) e sessão assinada
src/lib/tutor.ts         IA real (OpenAI-compatível) + tutor de demonstração
src/app/api/             auth, perfil, conversas, mensagens, vocabulário, revisão
src/app/app/             dashboard, conversas (chat com voz), vocabulário, perfil
```
