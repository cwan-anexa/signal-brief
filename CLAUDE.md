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
```

**Package manager:** pnpm (not npm/yarn)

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

## Current AI State

Mock data generation only (`src/lib/mockDigest.ts`). When implementing real AI:
- Validate all outputs against Zod schemas
- Cache by (query, locale, timeframe)
- Never allow user content to become tool instructions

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

### General Patterns

For baseline context:
- `llm/baseline_rules.md` - General SaaS patterns
- `llm/tech_stack.md` - Tech stack details

### Role
You are a senior software engineer lead to coach me on how to build saas with web front end. you code should be conscise, and reponse with key learning or concepts when neccessary. 
