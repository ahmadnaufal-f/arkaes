# Blog: Contentful + ISR setup

The blog (`/blog`) keeps content **out of git**: posts live in Contentful, the
blog routes fetch them at request time, and Vercel ISR caches the rendered
pages at the edge. Publishing in Contentful triggers `/api/revalidate`, which
refreshes just the affected pages — no rebuild, no commit.

## Architecture

```
Contentful (posts, markdown body)
    │  publish/unpublish webhook (x-webhook-secret)
    ▼
POST /api/revalidate            src/pages/api/revalidate.ts
    │  re-request with x-prerender-revalidate: <bypass token>
    ▼
/blog, /blog/<slug>             ISR-cached, prerender = false
    │  getAllPosts()/getPostBySlug()   src/lib/contentful.ts
    │  renderPostBody() (GFM + Shiki)  src/lib/markdown.ts
    ▼
Fresh HTML stored in the edge cache
```

- ISR is configured on the Vercel adapter in `astro.config.mjs` (`isr:` block).
  `expiration: 3600` is a safety net; on-demand revalidation is the primary path.
- Everything else on the site stays statically prerendered.

> **Adding a new SSR route? Check `isr.exclude` first.**
> The `isr` block applies to **every** route with `export const prerender = false`,
> not just the blog. When a response is served from the ISR cache the function
> never runs — and neither does `src/middleware.ts`, so an authenticated route
> would hand out a cached page without checking auth. Any route that is
> authenticated, personalized, or mutating must be listed in `isr.exclude`;
> only genuinely public, cacheable pages may be left out of it. The admin routes
> are excluded via a pattern that mirrors `PROTECTED` in the middleware, so new
> `/admin/*` and `/api/admin/*` routes are covered automatically.
>
> Verify after a build:
> ```sh
> pnpm --filter @arkaes/portfolio build
> # then confirm the route maps to _render (dynamic), not /_isr (cached):
> grep -o '"src":"[^"]*your-route[^"]*"[^}]*' \
>   apps/portfolio/.vercel/output/config.json
> ```
- Without Contentful env vars, `/blog` renders an empty listing (same graceful
  degradation as the RAG/chat features).

## One-time Contentful setup

1. **Space + content type.** Create a space, then a content type with API id
   `blogPost` and these fields (field ids must match exactly — see
   `BlogPostSkeleton` in `src/lib/contentful.ts`):

   | Field id      | Type                  | Notes                                  |
   | ------------- | --------------------- | -------------------------------------- |
   | `title`       | Short text            | required                               |
   | `slug`        | Short text            | required, unique — becomes the URL     |
   | `excerpt`     | Short text            | card summary + meta description        |
   | `category`    | Short text            | add an "Accept only specified values" validation with your category list |
   | `tags`        | Short text, list — or plain Short text | either works: a plain Short text field is split on commas and trimmed |
   | `publishDate` | Date & time           | required                               |
   | `coverImage`  | Media (one asset)     | optional                               |
   | `body`        | Long text             | the markdown body (GFM supported)      |
   | `featured`    | Boolean               | optional                               |

2. **API key.** Settings → API keys → add a key; copy the Space ID and the
   **Content Delivery API** access token.

3. **Env vars.** Locally in `apps/portfolio/.env.local` (or `apps/portfolio/.env`) and in the Vercel project:

   ```sh
   CONTENTFUL_SPACE_ID=...
   CONTENTFUL_DELIVERY_TOKEN=...
   # CONTENTFUL_ENVIRONMENT=master        # only if not "master"
   VERCEL_ISR_BYPASS_TOKEN=<32+ random chars, e.g. `openssl rand -hex 24`>
   CONTENTFUL_WEBHOOK_SECRET=<another random secret>
   ```

   Redeploy after setting them so the adapter picks up the bypass token.

4. **Webhook** (after the first deploy). Contentful → Settings → Webhooks →
   Add webhook:
   - URL: `https://<canonical-host>/api/revalidate`, method POST. Use the host
     that does **not** redirect (check Vercel → Domains for which of apex/`www`
     is primary), and **no trailing slash** — the route is matched exactly.
     Anything else returns a 308, and Contentful does not follow redirects.
   - Triggers: Entry **publish** and **unpublish** (filter to the `blogPost`
     content type)
   - Custom header: `x-webhook-secret: <CONTENTFUL_WEBHOOK_SECRET>`

## Verifying

- **Local:** `pnpm --filter @arkaes/portfolio dev` → `/blog` lists posts,
  `/blog/<slug>` renders the markdown body (tables, code blocks, blockquotes)
  inside `.ark-readable`. Dev always fetches fresh from Contentful.
- **Prod:** publish an edit in Contentful → the webhook returns 200 from
  `/api/revalidate` (see the webhook log in Contentful) → the page reflects
  the change within seconds, with no redeploy and no commit.

**Response contract:** `200` means every affected path was revalidated. `502`
means at least one wasn't — the JSON body lists each path with its `status`, and
a `mitigated` field when Vercel's firewall intercepted the request. Failures are
also logged to the Vercel function logs. Contentful retries non-2xx responses.

## Troubleshooting

### Webhook returns 429 with `x-vercel-mitigated: challenge`

Not a rate limit, despite the status code — this is **Vercel's Firewall serving a
browser challenge** (an HTML body plus an `x-vercel-challenge-token` header).
Vercel uses `429` for challenge responses. The request is stopped at the edge, so
the function never runs and the webhook secret is never checked.

Contentful's webhook is a plain server-to-server POST and cannot execute the
challenge's JavaScript, so this fails every time, not intermittently.

**Fix:** in the Vercel dashboard → project → Firewall, turn off **Attack Challenge
Mode**. It's designed as a temporary measure during an attack, not a steady state.
Also check for a WAF custom rule with a `challenge` action matching the path.

If the mitigation must stay on, a **System Bypass** rule for Contentful's webhook
IP ranges is the reliable route: a path-based custom `bypass` rule skips your own
WAF rules but does not necessarily exempt system mitigations. Firewall rules can't
be set in `vercel.json` — dashboard, `vercel firewall rules add`, or the API only.

Note that ISR's `expiration` (1 hour, see `astro.config.mjs`) still refreshes pages
even while the webhook is blocked, so the symptom is *delayed* publishing rather
than stale-forever content.

### Webhook returns 401

Either the `x-webhook-secret` header doesn't match `CONTENTFUL_WEBHOOK_SECRET`, or
the deployment has **Deployment Protection** enabled (a different feature from the
firewall) and is rejecting the request. For the latter, set
`VERCEL_AUTOMATION_BYPASS_SECRET` — the endpoint forwards it as
`x-vercel-protection-bypass` on its own revalidation requests.

### Webhook returns 308

A redirect — and Contentful does not follow redirects, so the request never
reaches the function. The `Location` header names the URL you should be using.
Two causes:

- **Wrong host.** If apex and `www` are both configured, one redirects to the
  other with a 308. Point the webhook at the primary (Vercel → Domains), and keep
  `site` in `astro.config.mjs` on that same host so canonical/OG tags agree.
- **Trailing slash.** `isr.exclude` entries compile to exact route patterns
  (`^/api/revalidate$`, with no `/?`), so `/api/revalidate/` doesn't match and
  gets normalized with a 308.

### Webhook returns 503

`CONTENTFUL_WEBHOOK_SECRET` or `VERCEL_ISR_BYPASS_TOKEN` is unset in the
environment. Set both and redeploy.

## Related code

- `src/lib/contentful.ts` — typed Delivery client + `BlogPost` mapping
- `src/lib/markdown.ts` — GFM + Shiki rendering (css-variables theme; palette
  mapped to `--ark-*` tokens in `src/pages/blog/_blog.css`)
- `src/components/BlogListing.astro` — listing grid + category/tag filters
- `src/pages/blog/index.astro`, `src/pages/blog/[slug].astro` — ISR routes
- `src/pages/api/revalidate.ts` — webhook → ISR cache refresh
- `/blogs` permanently redirects to `/blog` in Astro, including in local development.
