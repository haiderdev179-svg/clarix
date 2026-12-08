# Clarix 💬

Clarix is an AI chat app with a choice of models, saved conversations, product search and a paid Pro plan. It's built with Next.js, LangGraph and Postgres.

## ✨ What it does

- Streams replies as the model writes them
- Lets you switch models. GPT-5 mini and GPT-5 nano are free, and Gemini 3.1 Pro needs the Pro plan
- Searches Google Shopping when you ask about a product and shows up to six results in a carousel
- Saves each conversation to your account so you can come back to it
- Signs you in with email and password, Google or GitHub
- Sells the Pro plan through Polar and records the tokens used by each model call
- Shows your plan and token usage on a profile page

## 🧠 How a message flows

```
Browser (AI SDK useChat)
   │  POST /api/chat
   ▼
Check session, thread owner and, for Pro models, subscription
   ▼
LangGraph agent
   callLlm ──► tools (display_products) ──► END
      │
      └──► END
   │
   ├── conversation state  ──► Postgres (LangGraph checkpointer)
   └── token counts        ──► Polar usage events
```

The product tool returns its results straight to the interface, which renders them as a carousel.

## ⚙️ Tech stack

| Part | Tools |
|---|---|
| App | Next.js 16, React 19, TypeScript, Tailwind CSS |
| AI | LangGraph, LangChain, Vercel AI SDK, OpenAI, Gemini |
| Data | Postgres, Drizzle ORM |
| Auth and payments | Better Auth, Polar |
| Search | SerpApi (Google Shopping) |

## 🚀 Run it locally

You need Node.js 20.9 or later, pnpm, Docker, and accounts for OpenAI, Gemini, SerpApi and Polar (sandbox).

### 1. Install

```bash
git clone https://github.com/haiderdev179-svg/clarix.git
cd clarix
pnpm install
```

### 2. Add a `.env` file

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mydb

BETTER_AUTH_SECRET=any-long-random-string
BETTER_AUTH_URL=http://localhost:3000

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

OPENAI_API_KEY=
GEMINI_API_KEY=
SERP_API_KEY=
POLAR_ACCESS_TOKEN=
```

For Google and GitHub sign-in, set the callback URLs to `http://localhost:3000/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/github`.

### 3. Set up Polar

The app uses the Polar sandbox and creates a Polar customer at sign-up, so it needs a valid sandbox token.

1. Create a product for the Pro plan.
2. Replace the product ID in `lib/auth.ts` and `components/upgrade-component.tsx` with yours.
3. To see usage on the profile page, create a meter for the `llm_tokens` event that adds up `total_tokens`.

### 4. Set up the database

```bash
docker compose up -d
pnpm migration:migrate
```

The LangGraph checkpoint tables need creating once. In `app/api/chat/graph.ts`, uncomment the `checkpointer.setup()` block, send one message, then comment it out again. The first message may fail while the tables are being created.

### 5. Start

```bash
pnpm dev
```

Open http://localhost:3000.

## 📁 Where things are

```
app/api/chat/     agent graph, models, tools, chat route
app/(chat)/       chat, thread and profile pages
components/       chat interface and product carousel
db/schema/        Drizzle tables
lib/              auth, Polar and thread helpers
```

## 🚧 Known limitations

- Claude 4 Sonnet appears in the model picker but isn't connected yet, so requests to it are rejected.
- Token usage is recorded and displayed, but the app doesn't block requests when a quota runs out.
- Polar is fixed to sandbox mode in `lib/auth.ts`.
- Product search defaults to Pakistan unless you name another location.
