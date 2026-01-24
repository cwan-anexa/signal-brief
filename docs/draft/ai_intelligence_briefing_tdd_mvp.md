# Technical Design Document (TDD): AI Intelligence Briefing for Businesses (MVP)
*Date:* January 23, 2026  
*Status:* Draft for implementation  
*Role:* Technical Lead / Lead Engineer

---

## 0) Scope and principles
**Scope:** Implement the MVP described in the PRD with a professional/business focus:
- Two onboarding “front doors” (Guided SMB vs Power Pro)
- Anonymous try mode (CAPTCHA + strict limits)
- Logged-in users (Google + Facebook SSO)
- Scheduled brief generation + email delivery
- Consolidated StoryCards with sources
- Share: copy blocks + unlisted snapshot links
- “Ask” is **logged-in only** (no anonymous calls)

**Principles**
- **Bounded AI usage**: strict token/tool caps per request + quotas + circuit breaker
- **Persist outputs**: store briefs so reading/sharing never regenerates
- **Vertical slices**: ship end-to-end workflows incrementally

---

## 1) Technical choices (and why)

### 1.1 App + API
- **Next.js (App Router) + TypeScript** for UI + server routes (fast to ship, single deploy unit).
- API implemented as **Route Handlers** initially; split into separate service later if needed.

### 1.2 Data
- **Postgres (Supabase)**: durable storage for users, trackers, digests, shares, usage.
- Optional **Redis (Upstash)**: rate limiting + hot counters (recommended for abuse control + quotas).

### 1.3 Auth
- **Supabase Auth** with **Google + Facebook OAuth**.
- Anonymous try mode uses **anonymous session ID** cookie (not a user).

### 1.4 CAPTCHA
- **Cloudflare Turnstile** (or reCAPTCHA) for anonymous generation endpoints.

### 1.5 Jobs
- **Inngest** (or QStash) for scheduled jobs:
  - daily/weekly brief generation
  - email sending
  - retry handling / idempotency

### 1.6 Email
- **Resend** (or Postmark/Sendgrid) for transactional emails.

### 1.7 AI runtime
- **OpenAI Responses API** with optional **web_search** tool for MVP brief generation.
- **Structured outputs (JSON schema)** for reliable parsing and strict length control.

---

## 2) High-level architecture

```text
[Browser]
  |  (Next.js UI)
  v
[Next.js App Router]
  - UI pages
  - Route handlers (API)
  - Share pages (/share/:id) public
  |
  +--> [Supabase Auth] (Google/Facebook)
  |
  +--> [Postgres] trackers, digests, shares, usage
  |
  +--> [Redis/Upstash] rate limit + quota counters (optional but recommended)
  |
  +--> [Inngest/QStash] scheduled jobs
          |
          +--> [OpenAI Responses API + web_search] generate briefs
          |
          +--> [Email provider] send digest emails
```

---

## 3) Repo/module breakdown (monorepo-friendly)
Recommended structure:
- `apps/web`: Next.js app (UI + route handlers)
- `packages/core`: domain models + use-cases (no DB/HTTP)
- `packages/db`: repositories + migrations
- `packages/ai`: prompts, schemas (Zod/JSON schema), model routing
- `packages/shared`: shared types + constants + validation

---

## 4) Data model (MVP tables)

### 4.1 Anonymous sessions
`anon_sessions`
- `id` (uuid)
- `created_at`, `last_seen_at`
- optional: `ip_hash`, `user_agent_hash`

### 4.2 Trackers
`trackers`
- `id`
- `owner_user_id` (nullable for anon)
- `anon_session_id` (nullable for logged-in)
- `template_type` (`competitor_moves` | `market_risks` | `account_signals`)
- `title`
- `description`
- `settings_json`
- `is_active`
- `created_at`, `updated_at`

### 4.3 Digests
`digests`
- `id`
- `tracker_id`
- `run_date` (date in America/Vancouver)
- `status` (`pending` | `ready` | `failed`)
- `content_json` (digest payload incl. StoryCards)
- `sources_json` (flattened list of URLs + publishers)
- `created_at`
- **Unique constraint:** `(tracker_id, run_date)`

### 4.4 Shares
`shares`
- `id`
- `share_id` (unguessable token)
- `type` (`digest` | `story`)
- `digest_id`
- `story_id` (nullable)
- `created_by_user_id`
- `expires_at`
- `revoked_at`
- `created_at`

### 4.5 Usage events
`usage_events`
- `id`
- `actor_type` (`anon` | `user`)
- `actor_id`
- `event_type` (`digest_generate` | `ask_message` | `share_create` | `email_send`)
- `units` (tokens/cost estimate)
- `created_at`

---

## 5) API surface (route handlers)

### Public / anonymous
- `POST /api/anon/start`
- `POST /api/anon/digest/generate` (CAPTCHA + strict quotas)

### Authenticated
- `POST /api/tracker` (create/update)
- `GET /api/tracker` (list)
- `GET /api/digest/latest?tracker_id=...`
- `GET /api/digest?digest_id=...`
- `POST /api/ask` (logged-in only; gated)
- `POST /api/share` (create share link)
- `POST /api/share/:share_id/revoke`

### Public share page
- `GET /share/:share_id` (renders stored snapshot; no regeneration)

---

## 6) AI pipeline (bounded + reliable)

### 6.1 Brief generation
**Inputs:** tracker description + settings + template type + optional business context.

**Model call requirements**
- `max_output_tokens` cap
- tool call cap (e.g., `max_tool_calls`)
- structured JSON output matching schema
- store sources returned by tool

**Output schema (digest)**
- `digest_title`
- `run_date`
- `story_cards[]` with:
  - `headline`
  - `summary_bullets[]` (3–5)
  - `why_it_matters`
  - `suggested_next_step`
  - `sources[]` (publisher, url)
  - optional: `confidence`

### 6.2 Ask (logged-in only)
- Grounded to StoryCard + sources (no web_search by default)
- Hard caps on tokens and history window
- Anonymous sees a static teaser (no model calls)

---

## 7) Abuse prevention + cost controls
- Rate limit by IP + session + user
- CAPTCHA for anonymous generation
- Quotas enforced server-side before any AI call
- Daily spend circuit breaker to degrade/disable expensive endpoints
- Idempotent digest generation per tracker+run_date

---

## 8) Job orchestration (Inngest/QStash)
- Daily scheduled job generates digests for active trackers
- Idempotent upsert for `(tracker_id, run_date)`
- Email send job renders digest and sends via provider
- Retry-safe jobs with backoff; mark failed and recover

---

## 9) Observability
- Structured logs: `request_id`, `actor_id`, `tracker_id`, `digest_id`, model, tokens, tool_calls, latency
- Error tracking (Sentry)
- Product analytics (PostHog) for funnel and feature usage

---

## 10) Delivery plan (phased)
1. Anonymous try (CAPTCHA + quotas) → generate one digest → view it
2. SSO + saved trackers
3. Scheduled digests + email delivery
4. Sharing (copy blocks + snapshot links)
5. Ask (logged-in only; gated)

---

## 11) Key risks + mitigations
- Web search variability → structured outputs, conservative phrasing, sources visible
- Cost spikes → tool call caps, quotas, circuit breaker, scheduled-by-default
- Abuse → CAPTCHA + rate limits + strict anon caps
- Email deliverability → verified domain, unsubscribe, provider best practices
