# @arkaes/chatbot

The portfolio AI chatbot — **Arkhe**. Two halves, deliberately split so the
OpenAI SDK never reaches the browser bundle:

- **Client** — `ark-chatbot`, a self-contained floating chat widget (Lit custom
  element) themed entirely with `@arkaes/tokens` CSS custom properties.
- **Server** — `createChatHandler`, a framework-agnostic
  `(Request) => Promise<Response>` that grounds the model in a portfolio
  knowledge base and streams the reply back as plain text.

## Entry points

| Import | Side effects | Use for |
| --- | --- | --- |
| `@arkaes/chatbot` | none | `ArkChatbot` class + wire types (for typing) |
| `@arkaes/chatbot/register` | registers `ark-chatbot` | one import that defines the element |
| `@arkaes/chatbot/register/ark-chatbot` | registers `ark-chatbot` | single-element registration |
| `@arkaes/chatbot/client` | none | widget class + `defineArkChatbot` |
| `@arkaes/chatbot/server` | none (pulls in `openai`) | `createChatHandler`, `buildSystemPrompt`, knowledge types — **server only** |

## Client usage

```ts
import "@arkaes/chatbot/register"; // defines <ark-chatbot>
```

```html
<ark-chatbot heading="Arkhe" endpoint="/api/chat"></ark-chatbot>
```

Attributes: `endpoint` (default `/api/chat`), `heading` (the assistant's
name, shown in the panel header), `tagline` (small line under the name),
`placeholder`, `greeting`, `launcher-label` (the launcher's visible text and
accessible label), and the boolean `open`. The `suggestions` property (a
`string[]`, settable as a JSON attribute) drives the empty-state starter
prompts; set it to `[]` to hide them.

Use `variant="sketchbook"` for a monogram launcher, paper panel and ruled
composer. The first line of a multiline greeting becomes a handwritten
salutation. Optional `--sketch-grain` and `--sketch-rule` properties supply
the paper texture and divider color.

When the focused composer loses at least 100 CSS pixels of viewport height,
the panel fits the visible area with half-rem margins and tighter padding.
It tracks viewport panning and restores its normal layout when the keyboard
closes. Floating keyboards that leave both viewport sizes unchanged cannot
be detected this way.

In the default variant, the launcher's breathing halo is a first-visit attention cue: once the panel
has been opened, the widget stores `ark-chatbot:opened` in `localStorage` and
the halo stays off on later visits. Clear that key to bring it back.

## Server usage

Mount the handler in any web-standard route (here, an Astro endpoint):

```ts
import { createChatHandler, type PortfolioKnowledge } from "@arkaes/chatbot/server";

const handler = createChatHandler({
  apiKey: process.env.OPENAI_API_KEY ?? "",
  model: "gpt-5.6-luna",
  knowledge: async (): Promise<PortfolioKnowledge> => ({
    profile: { name: "Ahmad Naufal", headline: "...", bio: "..." },
    expertise: [],
    techStack: [],
    projects: [],
  }),
});

export const POST = ({ request }: { request: Request }) => handler(request);
```

The system prompt is the static **Arkhe** persona (`./src/server/persona.ts`)
with the per-request knowledge appended by `buildSystemPrompt`. Edit
`persona.ts` to change the assistant's voice, scope, and safety rules.

> Set `OPENAI_API_KEY` as a server-only environment variable. It must never be
> exposed to the client.

## Abuse protection

`createChatHandler` applies these guards before calling the model:

- **Rate limiting** — 15 requests/minute/client by default (`rateLimit`),
  counted by forwarded IP. Returns `429` with `Retry-After` and
  `X-RateLimit-*` headers. Pass `rateLimit: false` to disable, or tune
  `{ windowMs, max }`.
- **Origin checks** — browser-tagged `Sec-Fetch-Site: cross-site` requests are
  rejected (`403`). Set `allowedOrigins` to enforce a strict allowlist.
- **Body limits** — bodies over `maxBodyBytes` (16 KB) get a `413`; messages
  are capped at `maxMessages` (12) turns and `maxMessageLength` (4000) chars.
- **Method check** — non-`POST` requests get a `405`.

## RAG (PostgreSQL with pgvector)

Retrieval is optional and **degrades gracefully** — if no retriever is passed,
or a lookup fails, the handler falls back to the static `knowledge` base.

Server primitives (all from `@arkaes/chatbot/server`):

- `createEmbedder` — OpenAI embeddings (`text-embedding-3-small`, 1536 dims).
- `chunkText` — paragraph-aware chunking for ingestion.
- `createPostgresPool` — share a server-side PostgreSQL connection pool.
- `createPostgresIngestor` — chunk + embed + insert (`ingest`, `clearAll`,
  `clearSource`).
- `createPostgresRetriever` — embed the query and retrieve nearest-neighbour
  chunks with pgvector cosine distance.

```ts
import { createChatHandler, createPostgresPool, createPostgresRetriever } from "@arkaes/chatbot/server";

const pool = createPostgresPool(process.env.DATABASE_URL!);
const retriever = createPostgresRetriever({
  pool,
  openaiApiKey: process.env.OPENAI_API_KEY!,
});

createChatHandler({ apiKey, knowledge, retriever });
```

The handler retrieves on the latest user message and injects the chunks into
the prompt's "Retrieved portfolio knowledge" block, ranked above the static
profile. See the [database setup and migration guide](../../postgres/README.md). Ingest with
`pnpm --filter @arkaes/portfolio ingest`.

### Source citations

When retrieval is on, each distinct retrieved source is numbered and the model
is asked to cite the excerpts it uses inline as `[1]`, `[2]`, … The handler then
appends the sources the model actually cited to the end of the stream (after a
private delimiter), and the widget renders them as a **Sources** footer under
the reply — each entry linking to the source's page when it has one. Sources
that were retrieved but never cited are dropped, so the footer only lists what
informed the answer.

Because sources follow a `type:slug` convention that only the host app
understands, pass `resolveCitation` to map a retrieved chunk to its display
label and (optional) URL:

```ts
createChatHandler({
  apiKey,
  knowledge,
  retriever,
  resolveCitation: (chunk) => {
    const [type, slug] = (chunk.source ?? "").split(/:(.*)/);
    if (type === "project") return { label: slug, url: `/projects/${slug}` };
    if (type === "case-study") return { label: slug, url: `/case-studies/${slug}` };
    return { label: chunk.source ?? "source" }; // no page → shown without a link
  },
});
```

Without `resolveCitation`, sources fall back to their raw id and render without
links. Links are restricted to `http(s):`, `mailto:`, or root-relative (`/path`)
hrefs; root-relative links open in the same tab so the conversation (kept in
`sessionStorage`) survives the navigation.

### Distributed rate limiting

The default store is **in-memory**, so on serverless it limits per warm
instance (best-effort). For a strict global limit, implement `RateLimitStore`
against a shared backend and pass it in:

```ts
const store: RateLimitStore = {
  async increment(key, windowMs) {
    // e.g. Upstash/Vercel KV: INCR + PEXPIRE, return { count, resetAt }
  },
};

createChatHandler({ /* … */, rateLimit: { store, windowMs: 60_000, max: 15 } });
```
