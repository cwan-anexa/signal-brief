# Baseline LLM Context Rules — Rapid AI-Assisted SaaS Development

**Purpose:** Reusable context rules for building production-ready SaaS applications with AI assistance.  
**Scope:** Architecture, patterns, tooling, and workflows that apply across any SaaS project.  
**Last Updated:** 2026-01-21

---

## Core Principles (Non-Negotiables)

### 1. TypeScript End-to-End
- **Frontend, backend, shared types, and AI tooling** must use TypeScript
- Strict mode enabled; avoid `any` types
- Shared types live in `packages/shared` for consistency across boundaries

### 2. Separation of Concerns
- **Business logic separated from UI** for reusability (web, mobile, CLI)
- Domain models and use-cases in `packages/core` (no React, no DB, no network dependencies)
- UI is a thin shell: forms, presentation, and user interaction only
- **Rule:** `packages/core` must be importable by any client without framework dependencies

### 3. Cached-First Architecture
- **First request:** compute/query/fetch from source
- **Store results** with appropriate cache keys (query params, user context, timeframes)
- **Follow-ups:** read cache first; only re-compute on explicit refresh or stale data
- Cache invalidation strategy: TTL + explicit invalidation hooks

### 4. Production Habits from Day 1
- **Ship in vertical slices:** complete features end-to-end (UI → API → DB → tests)
- **Deploy daily:** small, incremental changes
- **Observability early:** structured logs, error tracking, basic analytics
- **PR-quality diffs:** even when using AI agents, maintain clean, reviewable code

---

## Monorepo Structure

**Tooling:** pnpm + Turborepo (or pnpm workspaces for lighter setup)

### Standard Layout
```
apps/
  web/          # Next.js (App Router) consumer UI
  api/          # Optional: separate API service (start with route handlers in apps/web)
  mobile/       # Future: React Native (shares packages/core)

packages/
  core/         # Domain models + use-cases (no React, no DB, no network)
  ai/           # Prompts, schemas, tool definitions, model routing, eval harness
  db/           # Schema + migrations + repository implementations
  shared/       # Zod schemas, shared types, constants, utilities
  ui/           # Owned UI primitives/themes (copy-paste components)
```

### Package Dependency Rules
- `packages/core` → no external dependencies except utilities (date-fns, zod, etc.)
- `packages/db` → can depend on `packages/core` and `packages/shared`
- `packages/ai` → can depend on `packages/core` and `packages/shared`
- `apps/*` → can depend on all packages, but prefer thin UI layers

---

## Technology Stack (MVP Defaults)

### Frontend
- **Next.js (App Router) + React + TypeScript**
- **Tailwind CSS** for styling
- **shadcn/ui** for component primitives (you own the code)
- **TanStack Query** (optional) for client-side caching, pagination, optimistic updates
- **PWA** (optional) for installable consumer experience

### Backend
- **Next.js Route Handlers** (MVP start)
- Split to `apps/api` later if you need:
  - Long-running processes
  - Heavy background jobs
  - Separate scaling requirements

### Data Layer
- **Postgres** (Supabase recommended for fast start)
- **Redis (Upstash)** (optional) for:
  - Hot TTL cache
  - Rate limiting
  - Session storage

### Background Jobs / Queue
**Start simple, pick one:**
- **QStash** (serverless push/cron) — simple, no infra
- **Inngest** (workflow-oriented) — good for complex flows
- **Later:** BullMQ + Redis if you need tighter control/throughput

### Payments & Authentication
- **Stripe** for subscriptions + metered usage
- **Auth strategy:**
  - Start: anonymous sessions (localStorage/cookies)
  - Add: Supabase Auth (or similar) when you need:
    - Cross-device persistence
    - Saved preferences
    - User-specific data

### Observability
- **Sentry** for error tracking and performance monitoring
- **PostHog** (or similar) for product analytics
- **Structured logging:**
  - Request IDs for tracing
  - User/session IDs
  - Model call tracking
  - Cache hit/miss metrics

### Hosting
- **Vercel** for Next.js (web + route handlers)
- **Supabase** for Postgres + Storage
- **Upstash** (optional) for Redis

---

## AI Integration Patterns

### Runtime Provider (MVP)
- **OpenAI API** (or Anthropic) for:
  - Structured data generation
  - User-facing AI features
  - Content processing and summarization

### Core AI Patterns

#### Structured Outputs
- **Always enforce Zod schemas** for AI-generated data
- Validate all AI responses before use
- Type-safe from AI output to application code

#### Cost Controls
- **Cache AI responses** by:
  - Query parameters
  - User context
  - Timeframes
  - Content hashes
- **Model routing:**
  - Cheaper models for drafts/exploratory work
  - Stronger models for final outputs
- **Rate limiting** per user/tier

#### Safety & Reliability
- **Idempotent operations:** dedupe by cache key
- **Retry logic:** with repair for schema validation failures
- **Input sanitization:** never allow user content to directly become tool instructions
- **Output validation:** always validate AI responses against schemas before use

---

## Development Workflow

### AI Tool Division of Labor

1. **Planning & Architecture (Claude/Claude Code)**
   - 10–20 minutes: create plan, edge cases, schemas
   - Complex refactors and architecture decisions
   - Agent/tool schema design
   - Prompt template creation
   - Test plan development

2. **Implementation (Cursor Agent)**
   - 2–4 hours: implement across files
   - Multi-file edits and refactors
   - Wiring UI ↔ API ↔ DB
   - Test scaffolding
   - Build/test fixes

3. **UI Generation (v0)**
   - 30–60 minutes: generate UI scaffolds
   - Mobile-first approach
   - Paste into project, then refactor into owned components
   - Use shadcn/ui patterns as reference

4. **Ship**
   - Deploy daily
   - Short changelog note: "what shipped, what's next"

### Spike Projects
- Use prompt-to-app builders (Bolt/Replit-type) for 1–2 day experiments only
- **Rule:** Never let spikes become your long-term codebase
- Always refactor spikes into monorepo conventions before production use

---

## Code Quality Standards

### Type Safety
- Strict TypeScript configuration
- No `any` types (use `unknown` and type guards)
- Shared types in `packages/shared` for consistency

### Testing Strategy
- **Unit tests** for `packages/core` (pure business logic)
- **Integration tests** for API routes
- **E2E tests** for critical user flows (optional MVP)
- Test AI outputs with schema validation

### Code Organization
- **Vertical slices:** organize by feature, not by layer
- **Domain-driven:** core business logic in `packages/core`
- **Thin controllers:** route handlers delegate to use-cases
- **Repository pattern:** abstract data access in `packages/db`

### Git Practices
- Small, focused commits
- Clear commit messages
- PR-quality code even when AI-generated
- Review AI-generated code before merging

---

## Deployment & Operations

### Deployment Strategy
- **Daily deploys:** ship small increments
- **Feature flags:** for gradual rollouts
- **Environment parity:** dev → staging → production

### Monitoring
- **Error tracking:** Sentry alerts on new errors
- **Performance:** track API response times, DB query times
- **Business metrics:** track key user actions (PostHog/analytics)
- **AI metrics:** track model calls, costs, cache hit rates

### Security
- **Environment variables:** never commit secrets
- **Input validation:** validate all user inputs
- **Rate limiting:** protect APIs from abuse
- **Auth:** secure session management

---

## Project-Specific Customization

When starting a new project:
1. Copy this baseline rules file
2. Customize stack choices based on requirements
3. Add project-specific patterns and constraints
4. Document domain-specific rules in a separate file

---

## Quick Reference Checklist

### Starting a New Feature
- [ ] Define domain models in `packages/core`
- [ ] Create Zod schemas in `packages/shared`
- [ ] Implement use-cases (pure functions)
- [ ] Add repository methods in `packages/db`
- [ ] Create API route handlers
- [ ] Build UI components (thin shell)
- [ ] Add tests for core logic
- [ ] Deploy and monitor

### AI Integration Checklist
- [ ] Define Zod schema for AI output
- [ ] Implement caching strategy
- [ ] Add retry logic with validation
- [ ] Set up cost tracking
- [ ] Add error handling for AI failures
- [ ] Test with edge cases

### Before Shipping
- [ ] Code review (even AI-generated)
- [ ] Tests passing
- [ ] TypeScript strict mode passes
- [ ] Environment variables set
- [ ] Observability in place
- [ ] Changelog updated
