# Project Structure

This document provides a comprehensive overview of the news-aggregator project structure, file organization, and key architectural patterns.

## Overview

This is a Next.js 16 App Router project built with TypeScript, React 19, and Tailwind CSS 4. The project follows modern Next.js conventions with clear separation between server and client components, type-safe API contracts, and deterministic data generation.

## Directory Tree

```
news-aggregator/
├── .claude/                    # Claude AI configuration
├── .cursor/                    # Cursor IDE configuration
├── .git/                       # Git repository
├── .next/                      # Next.js build output (generated)
├── docs/                       # Project documentation
│   ├── content/               # Content and copywriting
│   │   └── copywriting/       # Microcopy and messaging
│   ├── design/                # Design documentation
│   │   └── ux/                # UX design and wireframes
│   ├── reference/             # Reference materials
│   └── technical/             # Technical documentation
│       ├── pdd/               # Product Design Documents
│       └── tdd/               # Technical Design Documents
├── llm/                        # LLM baseline rules and patterns
├── node_modules/               # Dependencies (generated)
├── public/                     # Static assets
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
├── src/                        # Source code (see detailed structure below)
│   ├── app/                   # Next.js App Router
│   ├── components/            # React components
│   ├── contracts/             # Zod schemas and TypeScript types
│   └── lib/                   # Utility functions and helpers
├── .cursorrules                # Cursor IDE rules
├── .gitignore                  # Git ignore patterns
├── CLAUDE.md                   # Claude AI project instructions
├── README.md                   # Project overview
├── components.json             # shadcn/ui configuration
├── eslint.config.mjs           # ESLint configuration
├── next-env.d.ts               # Next.js TypeScript declarations (generated)
├── next.config.ts              # Next.js configuration
├── package.json                # Project dependencies and scripts
├── pnpm-lock.yaml              # pnpm lockfile
├── pnpm-workspace.yaml         # pnpm workspace configuration
├── postcss.config.mjs          # PostCSS configuration
├── tsconfig.json               # TypeScript configuration
└── tsconfig.tsbuildinfo        # TypeScript build cache (generated)
```

## Source Directory (`src/`)

The `src/` directory contains all application source code, organized by feature and responsibility.

```
src/
├── app/                        # Next.js App Router (file-based routing)
│   ├── (app)/                 # Route group with shared layout
│   │   ├── feed/              # News feed page
│   │   │   ├── DigestView.tsx           # Digest display component (client)
│   │   │   ├── EmptyState.tsx           # Empty state UI
│   │   │   ├── FeedContent.tsx          # Feed container (client)
│   │   │   └── page.tsx                 # Feed route entry point
│   │   ├── onboarding/        # User preferences setup
│   │   │   └── page.tsx                 # Onboarding route
│   │   ├── story/             # Story detail and chat
│   │   │   └── [id]/          # Dynamic route (story ID)
│   │   │       ├── chat/      # Chat Q&A feature
│   │   │       │   ├── StoryChatContent.tsx  # Chat UI (client)
│   │   │       │   └── page.tsx              # Chat route
│   │   │       ├── StoryDetailContent.tsx    # Story detail UI (client)
│   │   │       └── page.tsx                  # Story detail route
│   │   ├── error.tsx          # Error boundary for (app) routes
│   │   ├── layout.tsx         # Shared layout (header, nav)
│   │   └── loading.tsx        # Loading UI for (app) routes
│   ├── api/                   # API routes
│   │   └── health/            # Health check endpoint
│   │       └── route.ts       # GET /api/health
│   ├── globals.css            # Global styles and Tailwind directives
│   ├── layout.tsx             # Root layout (fonts, metadata)
│   └── page.tsx               # Landing page (/)
├── components/                 # React components
│   ├── ui/                    # shadcn/ui primitives (owned, customizable)
│   │   ├── button.tsx         # Button component
│   │   ├── card.tsx           # Card component
│   │   ├── input.tsx          # Input component
│   │   └── select.tsx         # Select component
│   ├── DigestHeader.tsx       # Digest header display
│   ├── Header.tsx             # App header component
│   └── StoryCard.tsx          # Story card component
├── contracts/                  # Zod schemas and TypeScript types
│   ├── digest.ts              # API response contract (discriminated unions)
│   └── news.ts                # Domain schemas (Digest, Story, TopicConfig)
└── lib/                        # Utilities and helpers
    ├── env.ts                 # Environment variable validation
    ├── mockDigest.ts          # Mock digest generator with deterministic IDs
    └── utils.ts               # Utility functions (cn() for className merging)
```

## Key Files and Their Purposes

### Root Configuration

| File | Purpose |
|------|---------|
| `CLAUDE.md` | Claude AI project instructions and architectural guidance |
| `package.json` | Dependencies, scripts (`dev`, `build`, `start`, `lint`) |
| `tsconfig.json` | TypeScript configuration with `@/*` path alias for `src/*` |
| `next.config.ts` | Next.js configuration |
| `eslint.config.mjs` | ESLint configuration with Prettier integration |
| `components.json` | shadcn/ui configuration |

### Application Entry Points

| File | Route | Purpose |
|------|-------|---------|
| `src/app/layout.tsx` | All routes | Root layout with fonts and global metadata |
| `src/app/page.tsx` | `/` | Landing page |
| `src/app/(app)/layout.tsx` | `/feed`, `/onboarding`, `/story/*` | Shared layout with header and navigation |
| `src/app/(app)/feed/page.tsx` | `/feed` | News feed digest display |
| `src/app/(app)/onboarding/page.tsx` | `/onboarding` | User preferences setup |
| `src/app/(app)/story/[id]/page.tsx` | `/story/:id` | Story detail page |
| `src/app/(app)/story/[id]/chat/page.tsx` | `/story/:id/chat` | Story Q&A chat interface |
| `src/app/api/health/route.ts` | `/api/health` | Health check API endpoint |

### Type Definitions and Contracts

| File | Purpose |
|------|---------|
| `src/contracts/news.ts` | Domain models: `Digest`, `StoryCard`, `TopicConfig`, `Locale`, `Timeframe` |
| `src/contracts/digest.ts` | API response contract with discriminated unions (`ApiSuccess`, `ApiError`) |

### Utilities and Helpers

| File | Purpose |
|------|---------|
| `src/lib/utils.ts` | `cn()` function for merging Tailwind classes with `clsx` and `tailwind-merge` |
| `src/lib/mockDigest.ts` | Generates mock digests with deterministic story IDs based on topic hash |
| `src/lib/env.ts` | Environment variable validation and type-safe access |

### Components

| Directory/File | Purpose |
|----------------|---------|
| `src/components/ui/` | shadcn/ui primitives (button, card, input, select) - owned and customizable |
| `src/components/StoryCard.tsx` | Story card component for displaying story summaries |
| `src/components/DigestHeader.tsx` | Digest header with metadata (generation time, topic count) |
| `src/components/Header.tsx` | Application header component |

## File-Based Routing (App Router)

Next.js 16 uses file-based routing in the `app/` directory:

### Route Structure

```
URL                          File Path
/                         -> src/app/page.tsx
/feed                     -> src/app/(app)/feed/page.tsx
/onboarding               -> src/app/(app)/onboarding/page.tsx
/story/story-123          -> src/app/(app)/story/[id]/page.tsx (params.id = "story-123")
/story/story-123/chat     -> src/app/(app)/story/[id]/chat/page.tsx
/api/health               -> src/app/api/health/route.ts
```

### Special Files

| Filename | Purpose | Scope |
|----------|---------|-------|
| `layout.tsx` | Shared UI wrapper for child routes | All descendant routes |
| `page.tsx` | Route entry point (required to make route publicly accessible) | Single route |
| `loading.tsx` | Loading UI shown while page loads | All descendant routes |
| `error.tsx` | Error boundary for error handling | All descendant routes |
| `route.ts` | API route handler (GET, POST, etc.) | API endpoint |

### Route Groups

`(app)` is a route group (folder wrapped in parentheses). It:
- Organizes routes without affecting URL structure
- Allows shared layouts for specific route segments
- Does NOT appear in the URL path

Example:
- File: `src/app/(app)/feed/page.tsx`
- URL: `/feed` (NOT `/app/feed`)

## Architectural Patterns

### Server vs Client Components

By default, all components in the `app/` directory are Server Components. Client Components must be explicitly marked with `"use client"` directive.

**Client Components are used for:**
- `useState`, `useEffect`, and other React hooks
- Browser APIs (`localStorage`, `window`, `document`)
- Event handlers that manage state
- Interactive UI elements

**Server Components are used for:**
- Data fetching
- Direct database or API access
- Static rendering
- SEO-optimized content

### Type-Safe API Contracts

All API responses use discriminated unions defined in `src/contracts/digest.ts`:

```typescript
// Success response
{ success: true, data: DigestResponse, requestId: string }

// Error response
{ success: false, code: ErrorCode, message: string, requestId: string }
```

Type guards (`isApiSuccess()`, `isApiError()`) provide type narrowing.

### Deterministic Story IDs

Stories are identified by a hash of their topic configuration (`topic`, `locale`, `timeframe`). This pattern:
- Enables deep linking without server state
- Ensures same preferences always generate same story IDs
- Allows client-side story lookup by ID
- Supports shareable URLs

Implementation: `src/lib/mockDigest.ts` - `generateStoryId()` function

### localStorage Versioning

User preferences are stored in `localStorage` with versioned keys:
- Current version: `"prefs.v1"`
- Increment version on schema changes to invalidate old data
- Prevents type errors from incompatible cached data

### Import Path Alias

TypeScript is configured with `@/*` path alias mapping to `src/*`:

```typescript
// Instead of: import { cn } from "../../lib/utils"
import { cn } from "@/lib/utils"

// Instead of: import { StoryCard } from "../../../contracts/news"
import { StoryCard } from "@/contracts/news"
```

Configuration: `tsconfig.json` - `compilerOptions.paths`

## Styling

- **Framework**: Tailwind CSS 4 with utility classes
- **Component Library**: shadcn/ui (owned components in `src/components/ui/`)
- **Class Merging**: `cn()` utility from `src/lib/utils.ts` (uses `clsx` + `tailwind-merge`)
- **Responsive Design**: Mobile-first (default 1 col, `md:` 2 cols, `lg:` 3 cols)

## Development Workflow

### Commands

```bash
pnpm dev          # Start development server (http://localhost:3000)
pnpm build        # Create production build
pnpm start        # Start production server
pnpm lint         # Run ESLint
pnpm tsc --noEmit # Type check without building
```

### Package Manager

This project uses **pnpm** (NOT npm or yarn). Always use `pnpm` for:
- Installing dependencies: `pnpm install`
- Adding packages: `pnpm add <package>`
- Running scripts: `pnpm dev`, `pnpm build`, etc.

## User Flow

```
Landing Page (/)
      ↓
Onboarding (/onboarding)
  - Set topics, locale, timeframe
  - Store preferences in localStorage as "prefs.v1"
      ↓
Feed (/feed)
  - Generate digest with deterministic story IDs
  - Display story cards
      ↓
Story Detail (/story/:id)
  - View full story details
  - Access to chat Q&A
      ↓
Chat Q&A (/story/:id/chat)
  - Interactive chat about the story
```

## Documentation

| Document | Purpose |
|----------|---------|
| `docs/technical/tdd/.claude-tdd-reference.md` | Quick reference for architecture, tech stack, data model |
| `docs/technical/tdd/ai_intelligence_briefing_tdd_mvp.md` | Complete technical design with implementation details |
| `docs/technical/tdd/ai_intelligence_briefing_task_breakdown.md` | Step-by-step implementation tasks |
| `docs/technical/pdd/ai_intelligence_briefing_prd_mvp.md` | Product requirements document |
| `docs/design/ux/ai_intelligence_briefing_ux_design_mvp.md` | UX design and user flows |
| `llm/baseline_rules.md` | General SaaS patterns |
| `llm/tech_stack.md` | Tech stack details |

## Future AI Implementation

Currently using mock data (`src/lib/mockDigest.ts`). When implementing real AI:
- Validate all outputs against Zod schemas in `src/contracts/`
- Implement caching by `(query, locale, timeframe)` key
- Never allow user content to become tool instructions (security)
- Follow discriminated union pattern for API responses

## Key Learning Concepts

### 1. Route Groups for Layout Organization

Route groups `(name)` organize files without affecting URLs. This allows you to:
- Create shared layouts for specific route segments
- Keep related routes together
- Avoid cluttering the URL structure

### 2. Discriminated Unions for Type Safety

Using `success: true | false` as a discriminator enables TypeScript to narrow types:
```typescript
if (response.success) {
  // TypeScript knows this is ApiSuccess
  console.log(response.data)
} else {
  // TypeScript knows this is ApiError
  console.log(response.code)
}
```

### 3. Deterministic Hashing for State Management

Hashing user preferences to generate IDs enables:
- Stateless deep linking (no server session required)
- URL sharing (same preferences = same URLs)
- Client-side routing without backend lookups

### 4. Path Aliases for Clean Imports

`@/*` alias eliminates fragile relative paths:
- Easier to refactor (moving files doesn't break imports)
- More readable code
- IDE autocomplete works better

---

**Last Updated**: 2026-01-24
