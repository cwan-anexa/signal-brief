# Context File 1 — Final Tech Stack + Learning Stack (Rapid AI SaaS)

**Purpose:** A repeatable, fast-to-ship full-stack TypeScript template for **agentic + conversational AI SaaS**.  
**Experiment project:** **Consumer News Aggregator** (cached-first digest + drill-down Q&A).  
**Date:** 2026-01-21

> **📋 Baseline Rules:** This project-specific tech stack builds upon the [baseline LLM context rules](./baseline_rules.md) for rapid AI-assisted SaaS development. Refer to the baseline for general principles, patterns, and workflows that apply across any SaaS project.

---

## North-star principles (non-negotiables)
1. **TypeScript end-to-end** (frontend, backend, agents, shared types).
2. **Business logic separated from UI** so you can reuse it for React Native later:
   - domain models + use-cases in `packages/core`
   - UI is a thin shell (forms + presentation)
3. **Cached-first AI**:
   - first request uses web search
   - store results (digest + story cards + sources)
   - follow-ups read cache first; only re-search on **stale** or **“latest update”** intent
4. **Ship in vertical slices** with production habits from day 1:
   - deploy daily, add basic observability early, keep PR-quality diffs even when using agents

---

## Monorepo layout (recommended)
Use **pnpm + Turborepo** (or pnpm workspaces if you want lighter).

- `apps/web` — Next.js (App Router) consumer UI
- `apps/api` — optional later (start with Next.js route handlers inside `apps/web`)
- `packages/core` — domain + use-cases (**no React, no DB, no network**)
- `packages/ai` — prompts, schemas, tool definitions, model routing, eval harness
- `packages/db` — schema + migrations + repository implementations
- `packages/shared` — Zod schemas, shared types, constants
- `packages/ui` — owned UI primitives/themes (consumer + B2B skins)

> **Rule:** `packages/core` must be importable by both `apps/web` and a future `apps/mobile` without pulling in React.

---

## Final production stack (MVP defaults)

### Frontend
- **Next.js (App Router) + React + TypeScript**
- **Tailwind CSS**
- **shadcn/ui** (copy-paste components you own)
- **TanStack Query** (optional) for client caching, pagination, optimistic updates
- **PWA** (optional) for “installable” consumer feel

### Backend
- **Next.js Route Handlers** (MVP)
- Later: split `apps/api` if you need long-running Node, heavier queues, or separate scaling.

### Data
- **Postgres** (Supabase recommended for fast start)
- Optional: **Redis (Upstash)** for hot TTL cache + rate limiting

### Jobs / Queue
Start simple, pick one:
- **QStash** (serverless push/cron) or **Inngest** (workflow-y)
- Later: **BullMQ + Redis** if you need tighter control/throughput

### Payments & Auth (when needed)
- **Stripe** for subscriptions + metered usage
- **Auth:** start anonymous sessions; add Supabase Auth when you introduce saved lists/preferences across devices

### Observability
- **Sentry** (errors/perf)
- **PostHog** (product analytics)
- Structured logs (request id, user id/session id, model calls, cache hits)

### Hosting
- **Vercel** for Next.js (web + route handlers)
- **Supabase** for Postgres + Storage
- Optional: **Upstash** for Redis

---

## AI runtime stack (inside the app)
**Primary runtime provider (keep it simple for MVP):**
- **OpenAI Responses API** for:
  - initial digest generation with web search
  - drill-down Q&A from cached stories
  - summarization + clustering + “why it matters” bullets

**Core AI patterns**
- **Structured outputs**: enforce Zod schema for story cards + digests
- **Cost controls**:
  - cache per (query, locale, timeframe)
  - cache per URL (story summary fact pack)
  - model routing: cheaper model for drafts, stronger for final
- **Safety & reliability**:
  - idempotent jobs (dedupe by cache key)
  - retries with repair for schema validation failures
  - never allow user content to directly become tool instructions

---

## Dev AI tools (how you build fast)

### UI generation (no designer)
- **v0**: generate page scaffolds/components fast (mobile-first)
- **shadcn/ui**: stable primitives and patterns; you own code

### Coding agent / repo work
- **Cursor Agent**: multi-file edits, refactors, wiring UI ↔ API ↔ DB, test scaffolding
- **Claude (Claude Code or in IDE)**: architecture, complex refactors, agent/tool schemas, prompt templates, test plans

### “Optional spike tools” (use for experiments, then port)
- One prompt-to-app builder (Bolt/Replit-type) for 1–2 day spikes only.
- Rule: never let spikes become your long-term codebase unless you refactor into your monorepo conventions.

---

## Standard workflow (tool division of labor)
1. **Claude** (10–20 min): create the plan + edge cases + schemas
2. **Cursor** (2–4 hours): implement across files; run commands; fix tests/build
3. **v0** (30–60 min): generate UI scaffolds; paste; then refactor into owned components
4. **Ship**: deploy daily + short changelog note (“what shipped, what’s next”)

---

## Reference app “golden slice”
Topic picker → Generate digest → Show story cards with sources → Story detail → Ask follow-up Q&A.

**Data objects (minimum viable)**
- Digest: `{cacheKey, topics, locale, timeframe, createdAt, ttlSeconds, stories[]}`
- Story card: `{title, summaryBullets[], whyItMatters, sources[{name,url}], publishedAt?, clusterId?}`
