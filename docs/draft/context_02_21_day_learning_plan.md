# Context File 2 — 21-Day Learning Plan (Tools + Process → News Aggregator MVP)

**Goal:** In 21 days, ramp up on the full toolchain and ship a consumer MVP:
- topic onboarding
- cached-first digest generation
- story drill-down chat (cache-first; search when needed)
- analytics, error handling, and a monetization-ready foundation

**Assumption:** You are an experienced software engineer **newer to React/Next.js**. This plan is biased toward shipping, but includes a daily **React + Next.js concept lab** to reach beginner/intermediate understanding along the way.

**Date:** 2026-01-21

---

## Weekly outcomes
- **Week 1 (Days 1–7):** Golden slice shipped + deployed
- **Week 2 (Days 8–14):** Cache-first + drill-down + reliability + cost controls
- **Week 3 (Days 15–21):** Polish + privacy + monetization hooks + launch readiness

---

## Daily cadence (recommended)
- **20–40 min:** React + Next.js concept lab (read/learn + immediately implement)
- **10–20 min:** Claude plan + schemas + edge cases
- **3–4 hours:** Cursor implementation (repo-aware)
- **30–60 min:** v0 UI scaffolds + refactor into owned components
- **15 min:** deploy + notes + tomorrow’s 3 tasks

---

## React + Next.js learning track (what you should internalize)
### React fundamentals (beginner → intermediate)
- Components, props, JSX, rendering model
- State (`useState`), controlled inputs, derived state
- Effects (`useEffect`) for side effects (fetching, subscriptions), cleanup
- Lists/keys, composition patterns, lifting state vs colocating state
- Performance basics: rerenders, memoization (`useMemo` / `useCallback`) *when it matters*

### Next.js App Router fundamentals
- `app/` directory, `layout.tsx` vs `page.tsx`, nested routes/segments
- Server Components vs Client Components (`"use client"`) and why boundaries matter
- Data flow: calling Route Handlers; where secrets/env vars belong
- Loading/error patterns: `loading.tsx`, error boundaries, progressive UX
- Caching concepts: server-side caching vs your own DB cache vs client caching

### Production basics
- Deployments, env var management, logs, request IDs
- Error tracking (Sentry), product analytics (PostHog), basic funnels
- Safe iteration: small diffs, tests/typecheck, rollback mindset

> **How to use it:** treat the concept lab as a short daily “concept → implementation” loop. If you *don’t* implement it in the MVP that day, it won’t stick.

---

## Day-by-day plan (build + learning)

### Week 1 — Golden slice + fundamentals
**Deliverable:** Topic picker → Generate digest → Story detail with sources → Deployed link

| Day | Build focus | Build outcomes | Tool emphasis | React + Next.js concept lab (20–40 min) |
|---|---|---|---|---|
| 1 | Repo + baseline deploy | Next.js+TS+Tailwind+shadcn; scripts; deploy to Vercel | Cursor setup | Next.js project anatomy: `app/`, `layout.tsx` vs `page.tsx`, file-based routing; React: components/props/JSX; render cycle basics |
| 2 | UI sprint | v0 scaffolds: onboarding, feed, story detail; refactor components | v0 + Cursor | Client vs Server components (conceptual): when you need `"use client"`; React: composition + controlled inputs (`useState`) |
| 3 | Digest generation | `POST /api/digest`; Responses API web search; strict schema; render feed | Claude schema + Cursor | Calling Route Handlers from UI; request/response shape; React loading states; Next: `loading.tsx` / basic error boundaries |
| 4 | Persistence + cache | Supabase Postgres; `digests` table; read-through cache + TTL | Cursor | Server-only code & secrets: env vars; DB access from server; React: lifting state vs derived state |
| 5 | Story detail UX | Sources list, empty/error states, basic tracking events | v0 + Cursor | Lists & keys; routing/linking; accessibility basics (buttons/links, focus, keyboard nav) |
| 6 | Drill-down Q&A | `POST /api/story/chat`; cache-first context; re-search on stale/latest | Claude policy + Cursor | Chat UI state machine: message list/input; optimistic append; React: `useEffect` for side effects; error UI patterns |
| 7 | Hardening checkpoint | Rate limits; Sentry; known limitations doc; share beta link | Cursor QA | Deployment mental model: build vs runtime; Next runtimes (high-level); env var management; logs + debugging in prod |

---

### Week 2 — Reliability + caching + intermediate patterns
**Deliverable:** Cache-first drill-down chat, clustering/dedupe, background jobs, (optional) streaming

| Day | Build focus | Build outcomes | Tool emphasis | React + Next.js concept lab (20–40 min) |
|---|---|---|---|---|
| 8 | Clustering & dedupe | Group similar stories; representative card; optional “more coverage” | Cursor | Derived UI & memoization: when `useMemo`/`useCallback` helps; when it doesn’t |
| 9 | URL fact-pack cache | Cache per-URL summaries; reuse in chat; reduce repeated work | Claude + Cursor | Caching layers: server vs client cache; mental model for React Query/SWR (even if not used) |
| 10 | Cost accounting | Persist token/cost estimates; per-user budget guardrails; cheap→strong routing | Cursor | Performance basics: component splitting, local state, avoiding prop drilling; list virtualization (concept) |
| 11 | Background jobs | Move digest gen to queue; idempotency keys; retries/backoff | Cursor | Why background work: move long tasks off request path; idempotency & retries; Next server orchestration patterns |
| 12 | Streaming UX (optional) | Stream chat and/or digest; cancel; better perceived latency | Cursor | Streaming fundamentals: incremental UI; Suspense (high level); progressive rendering patterns |
| 13 | Prefs + accounts (optional) | Anonymous session → optional login; sync preferences/saves | Cursor | Auth/session basics: cookies, JWT vs sessions, protecting routes; middleware concept |
| 14 | Reliability checkpoint | Schema repair retries; integration tests; error taxonomy polish | Claude + Cursor | Testing approach: unit tests for `packages/core`; integration tests for Route Handlers; what to mock vs run real |

---

### Week 3 — Polish + privacy + monetization hooks + launch readiness
**Deliverable:** Launch-ready MVP with analytics, feedback capture, privacy baseline, and Stripe hooks (test mode)

| Day | Build focus | Build outcomes | Tool emphasis | React + Next.js concept lab (20–40 min) |
|---|---|---|---|---|
| 15 | Consumer polish | Typography, spacing, skeletons, micro-interactions | v0 + Cursor | Design systemization: tokens, reusable UI primitives, prop APIs; responsive patterns |
| 16 | Feedback loops | thumbs up/down + tags; free-text feedback; issue report | Cursor | Forms UX: controlled inputs vs form libs; optimistic UI; client validation vs server validation |
| 17 | Privacy baseline | data minimization; retention; log redaction; clear-history | Cursor | Web security basics: server-side enforcement, least data stored, rate limiting, safe logging |
| 18 | Stripe hooks | Stripe test-mode; webhooks skeleton; plan gating; pricing page | Claude + Cursor | Payments architecture: checkout vs webhooks; signature verification; billing state vs UI state |
| 19 | Performance + SEO | LCP/CLS improvements; metadata; OG previews; prefetch | Cursor | Next metadata: OG tags/canonical; SSR implications; sitemap/robots basics (concept) |
| 20 | Analytics + flags | PostHog funnel; feature flags; experiment toggles | Cursor | Analytics taxonomy: avoid PII, event naming, batching; feature flags mental model |
| 21 | Release candidate | bug bash; onboarding clarity; freeze v1; next roadmap | Cursor | Release discipline: migrations, rollback plan, monitoring thresholds; post-release triage |

---

## Minimum “intermediate” milestone checklist (by Day 21)
- You can explain **Server Components vs Client Components** and why some code must run on the server.
- You can trace a request end-to-end: **UI → Route Handler → AI/DB → response → UI**, including error handling.
- You can build and refactor reusable components with clear props, and manage state without scattering logic everywhere.
- You understand Next.js routing/layout nesting and can add segments/pages confidently.
- You can reason about caching: what is cached, where, and why (DB cache, optional Redis, client cache).
- You can deploy, read logs, and use Sentry/PostHog to diagnose issues.

---

## “If behind schedule” compression rule
If you’re behind, preserve these in order:
1) Golden slice (Day 1–3 outcomes)  
2) DB cache + TTL (Day 4)  
3) Drill-down chat (Day 6)  
4) Reliability checkpoint (Day 14)  
5) Feedback + analytics (Day 16/20)  
Everything else can be deferred.
