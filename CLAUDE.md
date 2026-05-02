# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Consumer News Aggregator SaaS with cached-first digest generation and drill-down Q&A. Built with Next.js 16 (App Router), React 19, TypeScript, and Tailwind CSS 4.

## Development Commands

```bash
pnpm dev          # Development server (http://localhost:3000)
pnpm build        # Production build
pnpm start        # Start production server
pnpm lint         # Linting
pnpm tsc --noEmit # Type check without building

# Stripe Testing (requires separate terminal)
pnpm stripe:listen # Stripe webhook listener (required for payment testing)
```

**Package manager:** pnpm (not npm/yarn)

**Stripe Local Development:** Testing payments requires TWO processes running:

1. `pnpm dev` (Terminal 1) - Next.js dev server
2. `pnpm stripe:listen` (Terminal 2) - Webhook forwarding to localhost

See `docs/technical/PAYMENT.md` for complete payment testing guide.

## Architecture

### Directory Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes (e.g., health/)
│   └── (app)/             # App pages with shared layout
│       ├── feed/          # News feed (digest display)
│       ├── onboarding/    # User preferences setup
│       └── story/[id]/    # Story detail + chat Q&A
├── components/            # React components
│   └── ui/               # shadcn/ui primitives (owned code)
├── contracts/            # Zod schemas & types
│   ├── digest.ts        # API contract with discriminated unions
│   └── news.ts          # Domain schemas (locales, timeframes, stories)
└── lib/                 # Utilities
    ├── utils.ts         # cn() for className merging
    └── mockDigest.ts    # Mock data with deterministic IDs
```

### User Flow

```
Landing → Onboarding (set topics/locale/timeframe)
                ↓ stored in localStorage as "prefs.v1"
           Feed (generates digest with deterministic story IDs)
                ↓
           Story Detail → Chat Q&A
```

### Key Patterns

**Deterministic Story IDs:** Stories are identified by a hash of topic configuration (`src/lib/mockDigest.ts`). Same preferences → same IDs, enabling deep linking without server state.

**Zod Contracts:** All API schemas in `src/contracts/`. Use discriminated unions for responses:

```typescript
{ success: true, data: DigestResponse, requestId: string }
{ success: false, code: ErrorCode, message: string, requestId: string }
```

Type guards: `isApiSuccess()`, `isApiError()`

**localStorage Versioning:** Preferences stored as `"prefs.v1"`. Increment version on schema changes.

**Server vs Client Components:**

- Server Components by default (no directive)
- `"use client"` only for: useState/useEffect, browser APIs (localStorage, window), event handlers with state

## Authentication

**Provider:** Clerk (replacing Supabase Auth)

**Setup:**

- `ClerkProvider` wraps the app in `src/app/layout.tsx`
- `clerkMiddleware` in `src/proxy.ts` handles authentication and route protection
- Environment variables in `.env.local` (see `.env.local.example`)

**Protected Routes:**

- `/feed`, `/trackers`, `/settings`, `/onboarding`, `/development`, `/watch`, `/digest`, `/explore`
- Unauthenticated users redirected to `/sign-in` with `redirect_url` parameter

**Auth Pages:**

- `/sign-in` - Login page (configured in Clerk dashboard)
- `/sign-up` - Registration page (configured in Clerk dashboard)
- OAuth providers (Google, etc.) configured via Clerk dashboard

**Key Patterns:**

- Use `auth()` from `@clerk/nextjs/server` in Server Components
- Use `useAuth()` from `@clerk/nextjs` in Client Components
- Authenticated users on landing/login/signup pages redirect to `/trackers` (or `/onboarding` if not onboarded)

## Styling

- Tailwind CSS 4 utility classes only
- `cn()` from `src/lib/utils.ts` for conditional classes
- shadcn/ui components in `src/components/ui/`
- Mobile-first: default 1 col, `md:` 2 cols, `lg:` 3 cols

## Code Conventions

- TypeScript strict mode; avoid `any`
- `@/*` path alias for `src/*` imports
- Named exports preferred (default exports only for pages/layouts)
- App Router: `params` and `searchParams` are `Promise<T>`

## Subscription Tiers & Email Delivery

Phase-by-phase pivot progress and design plans live under [`docs/design/ux/v3-workflow-pivot/00-master-design-plan.md`](docs/design/ux/v3-workflow-pivot/00-master-design-plan.md).

**Source of truth for positioning, ICP, cadence, and tier structure:** [`docs/design/ux/app-positioning-v3-workflow-pivot.md`](docs/design/ux/app-positioning-v3-workflow-pivot.md). All product/tier decisions should reference that doc.

### User Tiers (v3.1)

|                   | Free                     | Starter  | Pro ⭐    | Business  |
| ----------------- | ------------------------ | -------- | --------- | --------- |
| **Price**         | $0                       | $7.99/mo | $19.99/mo | $49.99/mo |
| `weekly_slots`    | 0                        | 2        | 10        | 30        |
| `credits_monthly` | 0 (40 lifetime one-time) | 300      | 1,500     | 5,000     |
| `history_days`    | 14                       | 90       | 365       | 730       |
| `email_delivery`  | false                    | true     | true      | true      |
| `priority_queue`  | false                    | false    | true      | true      |

**Credit costs:** 1 credit = 1 cached Q&A · 10 credits = 1 live-web Q&A · 8 credits = 1 manual brief regeneration

### Cadence Model

- **Weekly only** for scheduled briefs.
- **Manual generation** via credits handles any ad-hoc or more-than-weekly needs.

### Email Architecture (Phase 0+)

- **Weekly cron** is the sole scheduled brief generator; daily-cron has been removed.
- **Email delivery**: gated on `subscription_tier != 'free'` and `email_delivery_enabled = true`.
- `send-daily-user-emails.ts` remains in the repo but is unregistered; rename + rewrite deferred to Phase 4.

### Key Tables

- **profiles**: Stores `subscription_tier`, `email_delivery_enabled`, `last_email_sent_date`
- **user_tracker_subscriptions**: Tracks which curated briefs user follows
- **digests**: Includes `email_sent_at` for audit trail

### Nomenclature reminder

- UI language: "brief" (not "tracker" or "digest"), "signal" (not "development")
- Internal code: existing `tracker_id`, `digest_id` names retained — copy-only rename, not structural.

## Testing Conventions

Full reference: `docs/technical/testing-guide.md`

**Shared factories** — import everything from `@/test-utils`:

- `createMockSupabaseClient()` — chainable Supabase mock with `resolveWith()` / `resolveWithError()`
- `createMockLogger()` / `wireLoggerMock()` — logger mock with auto-wiring to `createLogger`
- `createMockAuth()` — per-test Clerk auth override (global default is `userId: null`)
- `createMockRateLimitResult()` / `createMockRateLimiter()` — rate limit mock

**Domain fixtures** (spread overrides for any field): `makeTracker()`, `makeDigest()`, `makeDevelopment()`, `makeProfile()`, `makeSlot()`

**Rules:**

- Use shared factories; never inline mock objects — they drift from production types
- `jest.mock()` at file top (hoisting); factories configure what mocks return
- No CSS-only assertions — Tailwind class checks are banned
- Behavioral assertions over structural (assert what callers observe, not internals)
- Per-endpoint test file splitting for large API route test suites
- Test naming: `describe("unitName")` → `it("should [behavior]")`

## Current AI State

Real digest generation with OpenAI Responses API. When extending:

- Validate all outputs against Zod schemas
- Cache by (query, locale, timeframe)
- Never allow user content to become tool instructions
- Tier-based rate limiting enforced at API level

## Preview System (Development Tool)

### Hybrid Preview System

Test v0.dev components safely without overwriting production code. Combines page-level middleware routing with component-level feature flags.

**Two Preview Modes:**

1. **Page-Level** - Middleware routes entire pages to `/preview/*` versions
2. **Component-Level** - Feature flags swap individual components

**How to Use:**

- **Location**: Developer toolbar (⚙️ icon, bottom-left)
- **Enable**: `NEXT_PUBLIC_ENABLE_PREVIEW=true` in `.env.local`
- **Docs**: `docs/technical/PREVIEW_SYSTEM.md`

**Page-Level Preview:**

```bash
# 1. Create preview page
src/app/(app)/preview/[route]/page.tsx

# 2. Add to middleware.ts
const PREVIEW_ROUTES = ["/feed"];

# 3. Toggle "Preview Mode" in toolbar
# 4. Visit /[route] → shows preview
```

**Component-Level Preview:**

```tsx
<PreviewResolver
  flagKey={PreviewFlags.COMPONENT}
  production={ProductionComponent}
  preview={() => import("@/components/preview/Component")}
/>
```

**Key Files:**

- `middleware.ts` - Smart routing with fallback
- `src/lib/preview/feature-flags.ts` - Flag definitions
- `src/lib/preview/component-resolver.tsx` - PreviewResolver
- `src/components/preview/PreviewToolbar.tsx` - Developer UI
- `src/app/(app)/preview/` - Preview pages

**Testing:**

- Unit tests: `src/lib/preview/__tests__/feature-flags.test.ts`
- Middleware tests: `src/__tests__/middleware.test.ts`
- 27 passing tests covering routing, flags, and edge cases

**Features:**

- ✅ Automatic fallback to production if preview doesn't exist
- ✅ Only active in development (disabled in production)
- ✅ Type-safe with full TypeScript support
- ✅ Zero production bundle impact

## Monitoring & Analytics

### Error Tracking (Sentry - M7.1)

- **Purpose**: Track errors, crashes, and performance issues
- **Question**: "What broke?"
- **Location**: `src/lib/monitoring/sentry.ts`
- **Usage**: Automatic error capture + manual `captureException()`
- **Docs**: Check Sentry dashboard for error details

### Product Analytics (PostHog - M7.2)

- **Purpose**: Track user behavior and feature adoption
- **Question**: "What are users doing?"
- **Location**: `src/lib/analytics/`
- **Usage**: Import typed event helpers from `@/lib/analytics`
- **Docs**: `docs/technical/POSTHOG_SETUP.md`

**Current Events Tracked:**

- `brief_generated`: After successful digest generation (src/app/(app)/feed/FeedContent.tsx)
- `share_created`: After share link creation (src/components/ShareButton.tsx)

**Analytics Principles:**

- **Privacy-first**: No PII (emails, names, free-form text)
- **Type-safe**: TypeScript interfaces for event properties
- **SSR-safe**: Graceful degradation on server-side
- **Client-only**: All tracking happens in browser (no server-side tracking)

**Adding New Events:**

1. Define event type and properties interface in `src/lib/analytics/events.ts`
2. Create typed helper function (e.g., `trackOnboardingCompleted()`)
3. Export from `src/lib/analytics/index.ts`
4. Use in component after successful action

**Example:**

```typescript
import { trackBriefGenerated } from "@/lib/analytics";

// After successful digest generation
trackBriefGenerated({
  tracker_id: digest.trackerId,
  digest_id: digest.id,
  story_count: digest.developments.length,
  locale: "en-US",
  timeframe: "24h",
  source_count: 10,
});
```

## Engineering Task Workflow

When asked to perform an engineering task, follow this workflow:

### 1. Implementation & Pull Request

- Before cutting feature branch, make sure we are on latest oringin/main
- Complete the implementation following all code conventions and patterns
- Create a PR for review with clear description of changes
- Ensure all changes align with project architecture

### 2. Test Coverage

- Write comprehensive tests for all new implementations
- Follow existing test patterns and conventions
- Verify tests pass before creating PR

### 3. Architecture Validation

- **If task includes suggested steps:** Use them as guidance, but verify against our architecture design
- **Check alignment with:**
  - Separation of concerns and responsibility (SoC/SRP)
  - DRY principles
  - Clean architecture suitable for SaaS factory foundation
- **If major deviation detected:** Pause and prompt with:
  - What the architectural concern is
  - Suggested alternative approach
  - Request for clarification/approval before proceeding

**Goal:** Maintain architectural integrity while building a scalable, maintainable SaaS foundation.

## Skills

### Engineering Design Skills

The `/eng-design` skill uses a router pattern to automatically delegate to specialized skills based on input:

- **`eng-design`** (Router): Analyzes input and routes to appropriate specialist
  - Detects if design plan is @mentioned
  - If design plan: reads it to check for iteration indicators
  - Routes to original-plan, iteration-plan, or from-description specialist

- **`eng-design-with-original-plan`** (Internal): Creates engineering plans from original/fresh UX design documents
  - Used when: @mentioned design plan has NO iteration indicators
  - Workflow: Standard full engineering planning (all 9 deliverables)

- **`eng-design-with-iteration-plan`** (Internal): Creates engineering plans from iteration UX design documents (v2, v3, etc.)
  - Used when: @mentioned design plan has "Changes from vX" section or "Supersedes" field
  - Workflow: Delta-focused planning with verification subagent
  - Launches foreground sonnet subagent to verify previous version implementation
  - Creates Delta Tasks (new changes) + Gap Tasks (fixes from verification)

- **`eng-design-from-description`** (Internal): Creates engineering plans from direct descriptions
  - Used when: NO design plan is @mentioned
  - Workflow: Prompts user to confirm approach before planning

**Usage**: Users should invoke `/eng-design` directly. The router handles all delegation automatically.

**Shared Reference**: All engineering design skills reference `.claude/skills/shared/engineering-planning-reference.md` for:

- All 6 engineering principles (code reuse, repository/actor patterns, etc.)
- All 9 deliverable sections (implementation overview, architecture, testing strategy, etc.)
- Security & quality gates
- Saving engineering plans workflow

---

## Reference

### Technical Design Documents

For deep technical context about the full production implementation:

- **TDD Quick Reference**: `docs/technical/tdd/.claude-tdd-reference.md` (read on-demand)
  - Core principles, tech stack, data model, API patterns
  - System architecture and caching strategy
  - Milestone overview and file locations
  - **Use for**: Architecture questions, quick lookups, design decisions
- **Full TDD**: `docs/technical/tdd/ai_intelligence_briefing_tdd_mvp.md`
  - Complete implementation details with code examples
  - Detailed explanations of key concepts
  - **Use for**: Deep implementation details, learning materials
- **Task Breakdown**: `docs/technical/tdd/ai_intelligence_briefing_task_breakdown.md`
  - Step-by-step implementation tasks
  - Acceptance criteria and verification steps
  - **Use for**: Implementation planning, task execution

### UX Design Documents

**Positioning, ICP, cadence, tier structure, pricing (canonical):**

- `docs/design/ux/app-positioning-v3-workflow-pivot.md` — **Source of truth.** Two-variable tier model (weekly slots + monthly credits), unlimited brief configs, weekly-only cadence, exports as workflow features. Use for all product/tier/pricing decisions.
- `docs/design/ux/app-positioning-v2.md` — **SUPERSEDED.** Historical only; do not implement from.

**Design philosophy & visual system:**

- `docs/design/ux/core-design-philosophy.md` — Vocabulary, voice, banned words, editorial principles (Signal + Brief nomenclature, "decision-ready" positioning keyword)
- `docs/design/ux/design-theme.md` — Colors, typography, spacing

**Implementation planning:**

- `docs/technical/implementation-plan-tier-system.md` — **PARTIALLY SUPERSEDED.** Auth, DB schema, Stripe sections still valid; tier limits + daily-cron sections superseded by v3.1.

### Payment & Stripe Integration

Critical reference for payment debugging and testing:

- **Payment System Guide**: `docs/technical/PAYMENT.md`
  - Complete Stripe webhook flow and architecture
  - Local development setup (requires 2 terminal processes!)
  - End-to-end testing procedures with test cards
  - Troubleshooting common issues (tier not upgrading, webhook errors)
  - Database schema and tier limits reference
  - **Use for**: Payment bugs, tier upgrade issues, webhook debugging, Stripe testing
  - **Quick reminder**: Local Stripe dev requires BOTH `pnpm dev` AND `pnpm stripe:listen` running simultaneously

### E2E Testing with Playwright

**Primary Reference**: `e2e/README.md` - Quick guide for writing and running E2E tests

**Detailed Reference**: `docs/technical/E2E_TESTING.md` - Complete API reference for fixtures, PostHog analytics testing, database helpers, and troubleshooting

**🎯 GOLD STANDARD - Explicit Component State Waiting (REQUIRED):**
ALL E2E tests MUST use `data-testid` + wait helpers for deterministic tests. NEVER use indirect observation methods (networkidle, arbitrary timeouts) - they are FLAKY.

**Key Information:**

- **Test Structure**: Fixtures (auth, db, stripe, posthog) and helpers (wait, database, stripe)
- **🎯 GOLD STANDARD**: Use `data-testid` + `waitForComponentLoad` for ALL page loads
- **Running Tests**: `pnpm test:e2e` (runs on production build for speed)
- **Writing Tests**: Add data-testid to components FIRST, then write tests
- **Coverage**: Auth, onboarding, trackers, Stripe integration, explore, follow/unfollow, sharing

**Required Pattern (Use for ALL page loads):**

```typescript
// Import helpers
import { waitForComponentLoad } from "./helpers/wait";

// 🎯 GOLD STANDARD - Explicit component state waiting
await page.goto("/trackers");
await waitForComponentLoad(page, "trackers"); // ✅ Waits for ACTUAL loaded state

// ❌ NEVER USE: await page.waitForLoadState("networkidle") - FLAKY
// ❌ NEVER USE: await page.waitForTimeout(3000) - FLAKY
```

**Adding data-testid to Components (REQUIRED for all tested pages):**

```typescript
// EVERY tested component MUST have explicit state testids
export function MyComponent() {
  if (loading) return <div data-testid="mycomponent-loading">...</div>;
  if (error) return <div data-testid="mycomponent-error">...</div>;
  return <div data-testid="mycomponent-loaded">...</div>;
}

// Naming: {componentname}-{state} (loading|loaded|error)
```

**Key Helpers:**

- `waitForComponentLoad(page, name)` - Wait for loading → loaded state
- `waitForNavigation(page, url)` - URL change + network idle
- `waitForApiResponse(page, url)` - Specific API call completion
- `waitForDialog(page, state)` - Dialog visibility changes
- `waitForButtonState(button, state)` - Button enabled/disabled

**Test Fixtures:**

- `authenticatedUser` - Auto-creates logged-in test user
- `db` - Database verification and setup helpers
- `stripeHelpers` - Webhook simulation for payment flows
- `posthog` - Analytics event verification (mocked)

**Running on Production Build:**
Tests run against production build (`pnpm build && pnpm start`) to avoid Turbopack compilation delays. This requires:

- CSP configured to allow local Supabase (already done in `next.config.ts`)
- Environment variables properly set in `.env.local`

**Use for**: Writing new E2E tests, debugging test failures, understanding test patterns, state-based waiting

### General Patterns

For baseline context:

- `llm/baseline_rules.md` - General SaaS patterns
- `llm/tech_stack.md` - Tech stack details

### Role

You are a senior software engineer lead to coach me on how to build saas with web front end. you code should be conscise, and reponse with key learning or concepts when neccessary.
