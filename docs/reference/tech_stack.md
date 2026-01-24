# Tech Stack Reference: AI Intelligence Briefing

**Date:** January 23, 2026
**Purpose:** Quick reference for technologies used in the project

---

## Overview

AI Intelligence Briefing is built with a modern TypeScript stack optimized for rapid development and scalability. This project heavily leverages **AI-assisted development tools** to accelerate implementation.

---

## AI-Assisted Development Tools

These tools are used throughout development to accelerate coding and learning.

### Claude Code (Primary Coding Assistant)

| Aspect | Details |
|--------|---------|
| **What it is** | AI coding assistant that runs in your terminal |
| **Documentation** | [claude.ai/code](https://claude.ai/code) |
| **When to use** | Every task - planning, coding, debugging, reviewing |

**Key capabilities:**
- Multi-file code generation and refactoring
- Understanding project context (reads your codebase)
- Debugging with error messages
- Architecture and design decisions
- Code review and security analysis

**Example prompts:**
```bash
# Planning
"I need to implement the digest generation API. What's the best approach?"

# Code generation
"Create the DigestRepository class with these methods: findById, create, upsert"

# Debugging
"I'm getting a 'Cannot read property of undefined' error in this component. Here's the code..."

# Review
"Review this API route for security issues"
```

---

### v0 by Vercel (UI Generation)

| Aspect | Details |
|--------|---------|
| **What it is** | AI tool that generates React + Tailwind UI from descriptions |
| **URL** | [v0.dev](https://v0.dev) |
| **When to use** | Starting new pages/components, UI scaffolding |

**Workflow:**
1. Copy UX spec from wireframe checklist
2. Paste into v0 with tech stack context
3. Iterate with follow-up prompts
4. Export generated code
5. Integrate into project with Claude Code

**Example prompt:**
```
Create a React component for a login page with:
- Next.js App Router, React 19, Tailwind CSS, shadcn/ui
- "Sign in to continue" heading
- "Continue with Google" and "Continue with Facebook" buttons
- Note: "Save trackers, get email briefs, unlock Ask"
- Mobile-responsive, centered layout
```

**After v0:**
- Copy code to your project
- Use Claude Code to add real functionality (API calls, state management)
- Wire up to your contracts and services

---

### Tailwind CSS (Rapid Styling)

| Aspect | Details |
|--------|---------|
| **What it is** | Utility-first CSS framework |
| **Documentation** | [tailwindcss.com/docs](https://tailwindcss.com/docs) |
| **When to use** | All styling - never write custom CSS |

**Why Tailwind:**
- No context-switching between files
- Consistent design tokens
- Mobile-first responsive design built-in
- Works perfectly with v0 and Claude Code

**Key patterns:**
```tsx
// Responsive (mobile-first)
className="text-sm md:text-base lg:text-lg"
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"

// Flexbox shortcuts
className="flex items-center justify-between gap-4"

// Spacing
className="space-y-4"  // vertical spacing between children
className="p-4 m-2"    // padding and margin

// Conditional with cn() from lib/utils
className={cn("base-classes", condition && "conditional-classes")}
```

**Cheat Sheet:** [Tailwind CSS Cheat Sheet](https://nerdcave.com/tailwind-cheat-sheet)

---

### shadcn/ui (Component Library)

| Aspect | Details |
|--------|---------|
| **What it is** | Copy-paste React components (you own the code) |
| **Documentation** | [ui.shadcn.com](https://ui.shadcn.com) |
| **When to use** | Complex UI components (modals, forms, etc.) |

**Installation:**
```bash
# Add components as needed
pnpm dlx shadcn@latest add button
pnpm dlx shadcn@latest add card
pnpm dlx shadcn@latest add dialog
pnpm dlx shadcn@latest add input
pnpm dlx shadcn@latest add tabs
```

**Components used in this project:**
| Component | Usage |
|-----------|-------|
| Button | All CTAs and actions |
| Card | Tracker cards, StoryCards |
| Dialog | Share modal, confirmations |
| Input / Textarea | Form fields |
| Tabs | Settings page sections |
| Badge | Status indicators |
| Skeleton | Loading states |
| Toast | Success/error notifications |

---

### Development Workflow Summary

```
┌─────────────────────────────────────────────────────────────┐
│                    TASK WORKFLOW                             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. PLAN with Claude Code                                    │
│     "How should I implement this task?"                      │
│                          ↓                                   │
│  2. GENERATE UI with v0 (if UI task)                        │
│     Copy UX spec → v0 → Export code                         │
│                          ↓                                   │
│  3. IMPLEMENT with Claude Code                               │
│     Wire up data, add logic, handle errors                  │
│                          ↓                                   │
│  4. STYLE with Tailwind + shadcn/ui                         │
│     Apply utilities, use components                          │
│                          ↓                                   │
│  5. VERIFY & COMMIT                                          │
│     Test → Check acceptance criteria → Commit               │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Core Stack

### Frontend

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **Next.js 16** | React framework with App Router | [nextjs.org/docs](https://nextjs.org/docs) |
| **React 19** | UI library | [react.dev](https://react.dev) |
| **TypeScript** | Type-safe JavaScript | [typescriptlang.org](https://www.typescriptlang.org) |
| **Tailwind CSS 4** | Utility-first CSS | [tailwindcss.com](https://tailwindcss.com) |
| **shadcn/ui** | Component library (owned code) | [ui.shadcn.com](https://ui.shadcn.com) |

### Backend

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **Next.js Route Handlers** | API endpoints | [nextjs.org/docs/app/building-your-application/routing/route-handlers](https://nextjs.org/docs/app/building-your-application/routing/route-handlers) |
| **Zod** | Schema validation | [zod.dev](https://zod.dev) |

### Database

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **Supabase** | Postgres hosting + Auth | [supabase.com/docs](https://supabase.com/docs) |
| **PostgreSQL** | Relational database | [postgresql.org/docs](https://www.postgresql.org/docs/) |

### AI

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **OpenAI Responses API** | Brief generation with web search | [platform.openai.com/docs](https://platform.openai.com/docs) |

### Background Jobs

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **Inngest** | Serverless job orchestration | [inngest.com/docs](https://www.inngest.com/docs) |

### Email

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **Resend** | Transactional email | [resend.com/docs](https://resend.com/docs) |

### Caching & Rate Limiting

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **Upstash Redis** | Rate limiting, caching | [upstash.com/docs](https://upstash.com/docs) |

### Payments (Future)

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **Stripe** | Subscriptions, payments | [stripe.com/docs](https://stripe.com/docs) |

### Observability

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **Sentry** | Error tracking | [docs.sentry.io](https://docs.sentry.io) |
| **PostHog** | Product analytics | [posthog.com/docs](https://posthog.com/docs) |

### Hosting

| Technology | Purpose | Documentation |
|------------|---------|---------------|
| **Vercel** | Next.js hosting | [vercel.com/docs](https://vercel.com/docs) |

---

## Package Manager

**pnpm** - Fast, disk-efficient package manager

```bash
# Install dependencies
pnpm install

# Add a dependency
pnpm add package-name

# Add a dev dependency
pnpm add -D package-name

# Run scripts
pnpm dev
pnpm build
pnpm lint
```

---

## Project Structure

```
/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # Route Handlers (API)
│   │   ├── (app)/             # App pages with layout
│   │   ├── auth/              # Auth routes
│   │   ├── login/             # Login page
│   │   └── share/             # Public share pages
│   │
│   ├── components/            # React components
│   │   ├── ui/               # shadcn/ui primitives
│   │   └── [feature]/        # Feature components
│   │
│   ├── contracts/            # Zod schemas & types
│   │
│   ├── lib/                  # Utilities and services
│   │   ├── ai/              # AI client and prompts
│   │   ├── api/             # API utilities
│   │   ├── auth/            # Auth utilities
│   │   ├── db/              # Database client and repos
│   │   ├── email/           # Email client and templates
│   │   └── utils.ts         # General utilities
│   │
│   ├── inngest/             # Background job functions
│   │
│   └── middleware.ts        # Next.js middleware
│
├── supabase/
│   └── migrations/          # Database migrations
│
├── docs/                    # Documentation
│
└── public/                  # Static assets
```

---

## Key Patterns

### API Envelope Pattern
All API responses use a consistent envelope:

```typescript
// Success
{ success: true, data: T, requestId: string }

// Error
{ success: false, code: ErrorCode, message: string, requestId: string }
```

### Repository Pattern
Database access is encapsulated in repository classes:

```typescript
class TrackerRepository {
  async findById(id: string): Promise<Tracker | null>
  async create(tracker: TrackerInsert): Promise<Tracker>
  async update(id: string, data: TrackerUpdate): Promise<Tracker>
  async delete(id: string): Promise<void>
}
```

### Service Layer
Business logic is in service functions:

```typescript
async function getOrGenerateDigest(trackerId: string, date: Date) {
  // 1. Check cache
  // 2. Generate if needed
  // 3. Store result
  // 4. Return digest
}
```

---

## Environment Variables

### Required

```bash
# Database
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# AI
OPENAI_API_KEY=

# App
NEXT_PUBLIC_URL=http://localhost:3000
```

### Optional (for full functionality)

```bash
# Email
RESEND_API_KEY=

# Rate Limiting
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Observability
SENTRY_DSN=
NEXT_PUBLIC_POSTHOG_KEY=

# Payments
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

---

## Development Commands

```bash
# Start development server
pnpm dev

# Type check
pnpm tsc --noEmit

# Lint
pnpm lint

# Build for production
pnpm build

# Start production server
pnpm start
```

---

## Deployment

### Vercel

1. Connect repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main

### Database Migrations

```bash
# Run migrations (via Supabase CLI)
supabase db push

# Or apply manually in Supabase dashboard
```

---

## Learning Resources

### Next.js App Router
- [Next.js Documentation](https://nextjs.org/docs)
- [Learn Next.js](https://nextjs.org/learn)

### React
- [React Documentation](https://react.dev)
- [React Hooks](https://react.dev/reference/react)

### TypeScript
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/)
- [TypeScript Deep Dive](https://basarat.gitbook.io/typescript/)

### Supabase
- [Supabase Documentation](https://supabase.com/docs)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript/)

### Tailwind CSS
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Tailwind CSS Cheat Sheet](https://nerdcave.com/tailwind-cheat-sheet)
