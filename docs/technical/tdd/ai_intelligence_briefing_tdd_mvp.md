# Technical Design Document: AI Intelligence Briefing (MVP)

**Date:** January 23, 2026
**Status:** Partially Implemented (M5.6: Daily Bundled Email ✅)
**Audience:** Junior engineer with front-end experience, new to web development and SaaS backend

**Latest Update:** Milestone M5.6 (Daily Bundled Email System) implemented as of February 1, 2026. Pro users now receive one consolidated email per day with all active tracker digests bundled together.

---

## Document Overview

This TDD provides a milestone-based implementation plan for the AI Intelligence Briefing MVP. Each milestone is designed to teach specific concepts while building toward a production-ready application.

### Related Documents
- [PRD](../pdd/ai_intelligence_briefing_prd_mvp.md) - Product requirements and user journeys
- [UX Design](../../design/ux/ai_intelligence_briefing_ux_design_mvp.md) - User experience specifications
- [Task Breakdown](./ai_intelligence_briefing_task_breakdown.md) - Detailed implementation tasks

---

## Product Summary

AI Intelligence Briefing is a business intelligence tool that:
- Monitors topics users care about (competitors, markets, accounts)
- Delivers consolidated briefs with "what changed," "why it matters," and sources
- Supports two personas: Local SMB (guided setup, email-first) and Online Pro (power setup, web app)
- Uses cached-first AI to control costs and improve reliability

---

## Technical Principles

1. **Bounded AI Usage** - Strict token/tool caps per request, quotas, and circuit breakers
2. **Persist Outputs** - Store briefs so reading/sharing never regenerates
3. **Vertical Slices** - Ship end-to-end workflows incrementally
4. **Server-Side Validation** - Never trust client input; validate with Zod schemas
5. **Separation of Concerns** - Business logic in `packages/core`, UI is a thin shell
6. **AI-Assisted Development** - Leverage Claude Code, v0, and Tailwind CSS for rapid iteration

---

## AI-Assisted Development Workflow

This project uses AI tools throughout the development process to accelerate learning and implementation.

### Development Tool Stack

| Tool | Purpose | When to Use |
|------|---------|-------------|
| **Claude Code** | Code generation, debugging, architecture | Every task - primary coding assistant |
| **v0 by Vercel** | UI page/component generation | UI tasks - generate from UX specs |
| **Tailwind CSS** | Rapid styling without custom CSS | All styling - utility-first approach |
| **shadcn/ui** | Pre-built accessible components | Forms, modals, buttons, etc. |

### Standard Workflow Per Task

```
1. PLAN (Claude Code)
   - Describe the task and requirements
   - Get architecture recommendations
   - Identify edge cases

2. GENERATE UI (v0)
   - Copy UX spec from wireframe checklist
   - Generate page scaffold with v0
   - Export to your project

3. IMPLEMENT (Claude Code)
   - Wire up API calls and state
   - Add business logic
   - Handle errors and loading states

4. STYLE (Tailwind + shadcn/ui)
   - Apply Tailwind utilities
   - Use shadcn/ui for complex components
   - Ensure responsive design

5. VERIFY
   - Test manually
   - Check acceptance criteria
   - Commit and move to next task
```

### Using Claude Code Effectively

Claude Code is your primary development assistant. Use it for:

#### Planning & Architecture
```
"I need to implement the digest generation API endpoint.
Here's the Zod schema from src/contracts/digest.ts.
What's the best approach for the route handler?"
```

#### Code Generation
```
"Create a Next.js Route Handler at /api/digest/generate that:
1. Validates input with this Zod schema
2. Calls the generateDigest function
3. Returns the API envelope format
4. Handles errors appropriately"
```

#### Debugging
```
"I'm getting this error when calling the OpenAI API:
[paste error]
Here's my code:
[paste code]
What's wrong and how do I fix it?"
```

#### Code Review
```
"Review this implementation for:
1. Security issues
2. Error handling gaps
3. TypeScript type safety
4. Performance concerns"
```

### Using v0 for UI Generation

v0 (v0.dev) generates React + Tailwind components from descriptions.

#### Workflow
1. **Copy the UX spec** from the wireframe checklist document
2. **Paste into v0** with context about your tech stack
3. **Iterate** with follow-up prompts to refine
4. **Export** the generated code
5. **Integrate** into your project, wiring up real data

#### Example Prompt for v0
```
Create a React component for a "Brief Feed" page with:

Tech stack: Next.js App Router, React 19, Tailwind CSS, shadcn/ui

Layout:
- Page header: "Today's Briefs" + current date
- List of tracker cards, each showing:
  - Tracker title with icon
  - Status badge (Updated today / No updates / Running)
  - Micro-metrics: "X updates · Y sources · ~Z min"
  - "View brief" button
- "Add tracker" button (secondary prominence)
- Empty state when no trackers

States to handle:
- Default (has trackers)
- Empty (no trackers) - show create CTA
- Loading (skeleton cards)

Mobile: Cards stack vertically, single column
Desktop: Can be 2-column grid
```

#### After v0 Generation
1. Copy the generated code to your project
2. Use Claude Code to wire up real data:
   ```
   "Here's the UI component v0 generated. Help me:
   1. Add TypeScript types
   2. Fetch data from /api/digest/latest
   3. Handle loading and error states
   4. Make it work with our existing contracts"
   ```

### Using Tailwind CSS Effectively

Tailwind eliminates context-switching between HTML and CSS files.

#### Key Patterns
```tsx
// Responsive design (mobile-first)
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

// Conditional styling with cn() utility
<button className={cn(
  "px-4 py-2 rounded-lg font-medium",
  variant === "primary" && "bg-blue-600 text-white",
  variant === "secondary" && "bg-gray-100 text-gray-900",
  disabled && "opacity-50 cursor-not-allowed"
)}>

// Common layout patterns
<div className="flex items-center justify-between">
<div className="space-y-4">
<div className="max-w-2xl mx-auto px-4">
```

#### Tailwind + Claude Code
```
"Convert this component to use Tailwind CSS classes.
Current CSS:
[paste CSS]

Component:
[paste JSX]

Use mobile-first responsive design."
```

### Using shadcn/ui Components

shadcn/ui provides accessible, customizable components.

#### Installation
```bash
# Add a component
pnpm dlx shadcn@latest add button
pnpm dlx shadcn@latest add card
pnpm dlx shadcn@latest add dialog
```

#### Key Components for This Project
- `Button` - All CTAs
- `Card` - Tracker cards, StoryCards
- `Dialog` - Share modal, confirmations
- `Input` / `Textarea` - Forms
- `Tabs` - Settings page
- `Badge` - Status indicators
- `Skeleton` - Loading states
- `Toast` - Success/error notifications

#### Claude Code + shadcn/ui
```
"Help me build a share modal using shadcn/ui Dialog.
It should have:
- Three tabs: Short, Bullets, Markdown
- Preview area showing selected format
- Copy button with success feedback
- Create share link section

Use the Dialog, Tabs, Button components from shadcn/ui."
```

### Task Execution Pattern

For each task in the breakdown:

1. **Read the task** - Understand acceptance criteria
2. **Ask Claude Code for a plan** - "How should I approach task M1.3?"
3. **If UI task, use v0 first** - Generate scaffold from UX spec
4. **Implement with Claude Code** - Write the actual code
5. **Style with Tailwind** - Apply responsive utilities
6. **Test and verify** - Check all acceptance criteria
7. **Commit** - Small, focused commits

---

## Architecture Overview

```
[Browser]
  |  (Next.js App Router)
  v
[Next.js Route Handlers]
  - API endpoints
  - Server Components
  |
  +--> [Supabase Auth] (Google/Facebook SSO)
  |
  +--> [Postgres] trackers, digests, shares, usage
  |
  +--> [Redis/Upstash] rate limiting + quota counters
  |
  +--> [Inngest] scheduled jobs
          |
          +--> [OpenAI Responses API] generate briefs
          |
          +--> [Resend] email delivery
```

---

## Milestone Overview

| Milestone | Theme | Key Concepts | Days |
|-----------|-------|--------------|------|
| M0 | Current State Baseline | Document existing implementation | - |
| M1 | Real API Shell | Route Handlers, Zod validation, API envelopes | 1-3 |
| M2 | AI Integration | OpenAI Responses API, structured outputs, prompts | 4-6 |
| M3 | Database Layer | Supabase, schema design, repositories, caching | 7-9 |
| M4 | Authentication | SSO, sessions, protected routes, middleware | 10-12 |
| M5 | Background Jobs & Email | Inngest, scheduled jobs, per-digest email delivery | 13-15 |
| **M5.6** | **Daily Bundled Email** | **Tier-based delivery, tracker subscriptions, multi-email bundling** | **✅ Implemented** |
| M6 | Sharing & Monetization | Share links, rate limiting, Stripe | 16-18 |
| M7 | Production Readiness | Observability, security, launch prep | 19-21 |

---

## Milestone M0: Current State Baseline

### Overview
Document the existing implementation to establish a starting point. This milestone ensures you understand what's already built before adding new functionality.

### Learning Objectives
- Understand Next.js App Router project structure
- Learn how the current mock data flow works
- Identify what needs to be replaced with real implementations

### Key Concepts
- **Next.js App Router** - File-based routing with `app/` directory
- **Server vs Client Components** - When to use `"use client"` directive
- **Zod Schemas** - Type-safe validation at runtime
- **localStorage** - Client-side persistence for preferences

### Current Implementation Status

| Feature | Status | Location |
|---------|--------|----------|
| Onboarding flow | Mock UI | `src/app/(app)/onboarding/` |
| Feed display | Mock data | `src/app/(app)/feed/` |
| Story detail | Mock data | `src/app/(app)/story/[id]/` |
| API contracts | Defined | `src/contracts/` |
| Mock data generation | Working | `src/lib/mockDigest.ts` |

### Deliverables
- [ ] Document current file structure and data flow
- [ ] Identify all mock data touchpoints
- [ ] List API endpoints that need implementation
- [ ] Create checklist of features to build

### Verification
- [ ] Can explain the current user flow from onboarding to story detail
- [ ] Can trace data flow from preferences to rendered story cards
- [ ] Understand how deterministic story IDs work

---

## Milestone M1: Real API Shell

### Overview
Replace mock data with a real API layer. Learn how to build type-safe Route Handlers with proper validation and error handling.

### Learning Objectives
- Build Next.js Route Handlers (API endpoints)
- Implement request/response validation with Zod
- Create consistent API envelope pattern
- Handle errors gracefully with proper status codes

### Key Concepts

#### Route Handlers
Next.js Route Handlers are the App Router way to create API endpoints.

```typescript
// src/app/api/digest/route.ts
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  // Parse and validate request body
  const body = await request.json()
  // Process and return response
  return NextResponse.json({ success: true, data: result })
}
```

#### Zod Validation
Always validate inputs on the server. Never trust client data.

```typescript
import { z } from 'zod'

const DigestRequestSchema = z.object({
  topics: z.array(z.string()).min(1).max(5),
  locale: z.enum(['en-US', 'en-CA']),
  timeframe: z.enum(['today', 'week'])
})

// In route handler:
const parsed = DigestRequestSchema.safeParse(body)
if (!parsed.success) {
  return NextResponse.json(
    { success: false, code: 'VALIDATION_ERROR', message: parsed.error.message },
    { status: 400 }
  )
}
```

#### API Envelope Pattern
Consistent response structure for all endpoints:

```typescript
// Success response
{ success: true, data: T, requestId: string }

// Error response
{ success: false, code: ErrorCode, message: string, requestId: string }
```

### Deliverables
- [ ] `POST /api/digest/generate` - Generate digest (mock implementation)
- [ ] `GET /api/digest/[id]` - Fetch single digest
- [ ] `GET /api/health` - Health check endpoint
- [ ] Request ID middleware for tracing
- [ ] Error handling utilities

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `src/app/api/digest/generate/route.ts` | Create | Digest generation endpoint |
| `src/app/api/digest/[id]/route.ts` | Create | Fetch single digest |
| `src/lib/api/response.ts` | Create | API envelope utilities |
| `src/lib/api/errors.ts` | Create | Error code definitions |
| `src/contracts/api.ts` | Update | Add API schemas |

### Verification Steps
1. `curl -X POST http://localhost:3000/api/digest/generate` returns valid envelope
2. Invalid requests return 400 with error envelope
3. Request ID appears in all responses
4. TypeScript types match runtime validation

---

## Milestone M2: AI Integration

### Overview
Integrate OpenAI Responses API to generate real briefs. Learn prompt engineering, structured outputs, and cost controls.

### Learning Objectives
- Use OpenAI Responses API with web search tool
- Enforce structured JSON outputs with schemas
- Implement token limits and cost tracking
- Write effective prompts for business intelligence

### Key Concepts

#### OpenAI Responses API
The Responses API with web_search tool enables real-time information retrieval:

```typescript
import OpenAI from 'openai'

const openai = new OpenAI()

const response = await openai.responses.create({
  model: 'gpt-4o',
  tools: [{ type: 'web_search' }],
  input: prompt,
  text: {
    format: {
      type: 'json_schema',
      json_schema: digestSchema
    }
  }
})
```

#### Structured Outputs
Force the model to return valid JSON matching your schema:

```typescript
const digestSchema = {
  name: 'digest',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      title: { type: 'string' },
      stories: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            bullets: { type: 'array', items: { type: 'string' } },
            whyItMatters: { type: 'string' },
            sources: { type: 'array', items: { /* ... */ } }
          }
        }
      }
    }
  }
}
```

#### Cost Controls
Prevent runaway spending:

```typescript
const response = await openai.responses.create({
  // ...
  max_output_tokens: 2000,      // Limit response size
  // Track token usage from response.usage
})
```

### Prompt Design
```
You are a business intelligence analyst creating a brief for: {tracker_description}

Find recent news and developments about this topic. For each significant development:
1. Write a clear headline
2. Provide 3-5 bullet points summarizing key facts
3. Explain why this matters for the business
4. Include all source URLs

Focus on actionable insights. Avoid speculation.
```

### Deliverables
- [ ] OpenAI client configuration
- [ ] Digest generation prompt template
- [ ] Structured output schema
- [ ] Token usage tracking
- [ ] Error handling for API failures
- [ ] Response parsing and validation

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `src/lib/ai/client.ts` | Create | OpenAI client setup |
| `src/lib/ai/prompts/digest.ts` | Create | Prompt templates |
| `src/lib/ai/schemas/digest.ts` | Create | JSON schema for outputs |
| `src/lib/ai/generate-digest.ts` | Create | Digest generation logic |
| `src/contracts/ai.ts` | Create | AI response types |

### Verification Steps
1. Generate a real digest with web search results
2. Output matches defined schema (validated by Zod)
3. Token usage is logged
4. API errors are handled gracefully
5. Sources include real URLs from web search

---

## Milestone M3: Database Layer

### Overview
Add persistent storage with Supabase Postgres. Learn database schema design, migrations, and the repository pattern.

### Learning Objectives
- Design normalized database schemas
- Use Supabase client for database operations
- Implement the repository pattern for data access
- Add caching to reduce redundant AI calls

### Key Concepts

#### Supabase Setup
Supabase provides a hosted Postgres database with a JavaScript client:

```typescript
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
)
```

#### Schema Design
Core tables for MVP:

```sql
-- Trackers: what users want to monitor
CREATE TABLE trackers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES auth.users,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  template_type TEXT NOT NULL, -- 'competitor_moves' | 'market_risks' | 'account_signals'
  settings JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Digests: generated briefs
CREATE TABLE digests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracker_id UUID REFERENCES trackers ON DELETE CASCADE,
  run_date DATE NOT NULL,
  status TEXT NOT NULL, -- 'pending' | 'ready' | 'failed'
  content JSONB, -- StoryCards and metadata
  sources JSONB, -- Flattened source list
  token_usage INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tracker_id, run_date)
);

-- Shares: unlisted snapshot links
CREATE TABLE shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_token TEXT UNIQUE NOT NULL,
  digest_id UUID REFERENCES digests ON DELETE CASCADE,
  story_id TEXT, -- nullable, for single story shares
  created_by UUID REFERENCES auth.users,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

#### Repository Pattern
Separate data access from business logic:

```typescript
// src/lib/db/repositories/digest-repository.ts
export class DigestRepository {
  constructor(private supabase: SupabaseClient) {}

  async findByTrackerAndDate(trackerId: string, date: Date) {
    const { data, error } = await this.supabase
      .from('digests')
      .select('*')
      .eq('tracker_id', trackerId)
      .eq('run_date', date.toISOString().split('T')[0])
      .single()

    if (error) throw new DatabaseError(error)
    return data
  }

  async create(digest: DigestInsert) {
    const { data, error } = await this.supabase
      .from('digests')
      .insert(digest)
      .select()
      .single()

    if (error) throw new DatabaseError(error)
    return data
  }
}
```

#### Cache Strategy
Use database as cache with TTL:

```typescript
async function getOrGenerateDigest(trackerId: string, date: Date) {
  // Check cache first
  const cached = await digestRepo.findByTrackerAndDate(trackerId, date)
  if (cached && cached.status === 'ready') {
    return cached
  }

  // Generate and store
  const content = await generateDigestContent(tracker)
  return digestRepo.create({
    tracker_id: trackerId,
    run_date: date,
    status: 'ready',
    content
  })
}
```

### Deliverables
- [ ] Supabase project setup
- [ ] Database schema (tables, indexes, constraints)
- [ ] Repository classes for each table
- [ ] Migration scripts
- [ ] Cache-first digest fetching
- [ ] Environment variable configuration

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `supabase/migrations/001_initial.sql` | Create | Initial schema |
| `src/lib/db/client.ts` | Create | Supabase client |
| `src/lib/db/repositories/tracker-repository.ts` | Create | Tracker data access |
| `src/lib/db/repositories/digest-repository.ts` | Create | Digest data access |
| `src/lib/db/repositories/share-repository.ts` | Create | Share data access |
| `.env.local` | Update | Add Supabase credentials |

### Verification Steps
1. Tables created in Supabase dashboard
2. Can create and read trackers
3. Digests are cached (same tracker+date returns cached result)
4. Unique constraint prevents duplicate digests
5. Foreign keys enforce referential integrity

---

## Milestone M4: Authentication

### Overview
Add user authentication with Google and Facebook SSO. Learn OAuth flows, session management, and route protection.

### Learning Objectives
- Implement OAuth 2.0 flows with Supabase Auth
- Manage user sessions with cookies
- Protect routes with middleware
- Handle anonymous vs authenticated states

### Key Concepts

#### Supabase Auth
Supabase provides built-in OAuth support:

```typescript
// Client-side: initiate OAuth
const { error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: `${window.location.origin}/auth/callback`
  }
})

// Server-side: get session
import { createServerClient } from '@supabase/ssr'

export async function getSession(request: NextRequest) {
  const supabase = createServerClient(/* ... */)
  const { data: { session } } = await supabase.auth.getSession()
  return session
}
```

#### OAuth Callback
Handle the OAuth redirect:

```typescript
// src/app/auth/callback/route.ts
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = createServerClient(/* ... */)
    await supabase.auth.exchangeCodeForSession(code)
  }

  return NextResponse.redirect(new URL('/feed', request.url))
}
```

#### Route Protection Middleware
Protect authenticated routes:

```typescript
// src/middleware.ts
export async function middleware(request: NextRequest) {
  const session = await getSession(request)

  const protectedPaths = ['/feed', '/tracker', '/settings']
  const isProtected = protectedPaths.some(p =>
    request.nextUrl.pathname.startsWith(p)
  )

  if (isProtected && !session) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}
```

#### Anonymous Sessions
Track anonymous users for try-before-login:

```typescript
// Generate anonymous session ID
const anonSessionId = cookies().get('anon_session')?.value
  || crypto.randomUUID()

// Set cookie if new
response.cookies.set('anon_session', anonSessionId, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  maxAge: 60 * 60 * 24 * 7 // 7 days
})
```

### Deliverables
- [ ] Google OAuth configuration in Supabase
- [ ] Facebook OAuth configuration in Supabase
- [ ] Login/signup page with SSO buttons
- [ ] OAuth callback handler
- [ ] Session management middleware
- [ ] Protected route configuration
- [ ] Anonymous session tracking
- [ ] User profile in database

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `src/app/login/page.tsx` | Create | Login page with SSO |
| `src/app/auth/callback/route.ts` | Create | OAuth callback |
| `src/middleware.ts` | Create | Route protection |
| `src/lib/auth/session.ts` | Create | Session utilities |
| `src/lib/auth/anonymous.ts` | Create | Anonymous session handling |
| `supabase/migrations/002_users.sql` | Create | User profile table |

### Verification Steps
1. Google SSO login works end-to-end
2. Facebook SSO login works end-to-end
3. Protected routes redirect to login when unauthenticated
4. Session persists across page refreshes
5. Anonymous session ID is tracked in cookies
6. User profile created on first login

---

## Milestone M5: Background Jobs & Email

### Overview
Implement scheduled digest generation and email delivery using Inngest. Learn about background job patterns, idempotency, and transactional email.

### Learning Objectives
- Set up Inngest for serverless background jobs
- Implement scheduled/cron jobs
- Handle retries and failure recovery
- Send transactional emails with Resend

### Key Concepts

#### Inngest Setup
Inngest provides serverless background job processing:

```typescript
// src/inngest/client.ts
import { Inngest } from 'inngest'

export const inngest = new Inngest({ id: 'ai-intelligence-briefing' })

// src/inngest/functions/generate-digest.ts
export const generateDigestFunction = inngest.createFunction(
  { id: 'generate-digest', retries: 3 },
  { event: 'digest/generate.requested' },
  async ({ event, step }) => {
    const { trackerId, runDate } = event.data

    // Idempotency: check if already generated
    const existing = await step.run('check-existing', async () => {
      return digestRepo.findByTrackerAndDate(trackerId, runDate)
    })

    if (existing?.status === 'ready') {
      return { skipped: true, digestId: existing.id }
    }

    // Generate digest
    const content = await step.run('generate-content', async () => {
      return generateDigestContent(trackerId)
    })

    // Save to database
    const digest = await step.run('save-digest', async () => {
      return digestRepo.upsert({ trackerId, runDate, content, status: 'ready' })
    })

    return { digestId: digest.id }
  }
)
```

#### Scheduled Jobs (Cron)
Run digest generation daily:

```typescript
export const dailyDigestCron = inngest.createFunction(
  { id: 'daily-digest-cron' },
  { cron: '0 6 * * *' }, // 6 AM daily
  async ({ step }) => {
    // Get all active trackers
    const trackers = await step.run('get-active-trackers', async () => {
      return trackerRepo.findActive()
    })

    // Trigger generation for each
    await step.sendEvent('trigger-generations',
      trackers.map(t => ({
        name: 'digest/generate.requested',
        data: { trackerId: t.id, runDate: new Date().toISOString().split('T')[0] }
      }))
    )
  }
)
```

#### Inngest Route Handler
Expose Inngest functions to be called:

```typescript
// src/app/api/inngest/route.ts
import { serve } from 'inngest/next'
import { inngest } from '@/inngest/client'
import { generateDigestFunction, dailyDigestCron } from '@/inngest/functions'

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [generateDigestFunction, dailyDigestCron]
})
```

#### Email Delivery with Resend
Send digest emails:

```typescript
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendDigestEmail(userId: string, digestId: string) {
  const [user, digest] = await Promise.all([
    userRepo.findById(userId),
    digestRepo.findById(digestId)
  ])

  await resend.emails.send({
    from: 'AI Intelligence Briefing <briefs@yourdomain.com>',
    to: user.email,
    subject: `Your Daily Brief: ${digest.title}`,
    html: renderDigestEmail(digest)
  })
}
```

### Deliverables
- [ ] Inngest client and route handler
- [ ] Digest generation background function
- [ ] Daily cron job for active trackers
- [ ] Email sending background function
- [ ] Resend integration
- [ ] Email templates (HTML)
- [ ] Retry and failure handling

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `src/inngest/client.ts` | Create | Inngest client |
| `src/inngest/functions/generate-digest.ts` | Create | Digest generation job |
| `src/inngest/functions/send-email.ts` | Create | Email sending job |
| `src/inngest/functions/daily-cron.ts` | Create | Daily scheduled job |
| `src/app/api/inngest/route.ts` | Create | Inngest route handler |
| `src/lib/email/templates/digest.tsx` | Create | Email template |
| `src/lib/email/client.ts` | Create | Resend client |

### Verification Steps
1. Inngest dashboard shows registered functions
2. Manual event trigger generates digest
3. Daily cron runs at scheduled time
4. Email delivered to inbox
5. Failed jobs retry automatically
6. Duplicate runs are idempotent (no duplicate digests)

---

## Milestone M5.6: Daily Bundled Email System

### Overview
Transform per-digest email delivery into daily bundled emails for paid users. Implement subscription tiers, tracker subscriptions, and multi-tracker email bundling.

### Learning Objectives
- Design tier-based email delivery systems
- Implement user profile and subscription tracking
- Bundle multiple tracker digests into single email
- Use idempotency gates for email delivery

### Key Concepts

#### Subscription Tier System
Users have different email delivery based on subscription tier:

```typescript
// profiles table
{
  user_id: UUID,
  subscription_tier: 'free' | 'pro',
  email_delivery_enabled: boolean,
  last_daily_email_sent_date: DATE // idempotency gate
}
```

#### Tracker Subscriptions
Users can follow curated trackers:

```typescript
// user_tracker_subscriptions table
{
  user_id: UUID,
  tracker_id: UUID,
  created_at: TIMESTAMPTZ
}
// UNIQUE(user_id, tracker_id)
```

#### Daily Email Bundling Job (7 AM)
Single job runs after digest generation completes (6 AM), bundles all user's trackers:

```typescript
export const sendDailyUserEmails = inngest.createFunction(
  { id: 'send-daily-user-emails' },
  { cron: '0 7 * * *' }, // 7 AM daily, 1 hour after digests
  async ({ step }) => {
    // Find eligible pro users
    const users = await step.run('find-eligible-users', async () => {
      return profileRepo.findProUsersEligibleForEmail(todayDate)
    })

    // For each user, bundle and send
    const results = await step.run('send-emails-for-users', async () => {
      return Promise.all(users.map(user => sendEmailToUser(user)))
    })

    // Mark as sent (idempotency)
    await step.run('mark-emails-sent', async () => {
      return Promise.all(
        results
          .filter(r => r.success)
          .map(r => profileRepo.updateLastEmailSentDate(r.userId, todayDate))
      )
    })
  }
)

async function sendEmailToUser(user) {
  // Find custom + followed trackers
  const customTrackers = await trackerRepo.findActive(user.id)
  const followedIds = await subscriptionRepo.findSubscribedTrackerIds(user.id)

  // Fetch today's digests
  const digests = await Promise.all(
    [...customTrackers, ...followedIds].map(t =>
      digestRepo.findByTrackerAndDate(t.id, today)
    )
  )

  // Skip if no digests
  if (digests.filter(d => d?.status === 'completed').length === 0) {
    return { success: false }
  }

  // Render multi-tracker template
  const html = await render(
    DailyDigestEmail({
      digestsWithTrackers: digests.map(d => ({
        trackerTitle: d.title,
        stories: d.content.stories
      }))
    })
  )

  // Send via Resend
  const result = await resend.emails.send({
    from: 'noreply@yourdomain.com',
    to: user.email,
    subject: `Your Daily Briefing - ${date}`,
    html
  })

  return { success: !!result.data.id }
}
```

#### Multi-Tracker Email Template
Single email with multiple tracker sections:

```tsx
export function DailyDigestEmail({ digestsWithTrackers }) {
  return (
    <Html>
      <Section>Header: Your Daily Briefing</Section>

      {digestsWithTrackers.map(({ trackerTitle, stories }) => (
        <Section key={trackerTitle}>
          <Text>{trackerTitle}</Text>
          {stories.slice(0, 3).map(story => (
            <StoryCard key={story.id} story={story} />
          ))}
        </Section>
      ))}

      <Section>Footer: Manage preferences</Section>
    </Html>
  )
}
```

### Architecture Changes

**Old Flow (M5.6-):**
```
6 AM Cron → Generate Digests
            → Per-digest event triggered
            → Per-digest email sent (1 email per tracker)
```

**New Flow (M5.6+):**
```
6 AM Cron → Generate all digests
7 AM Cron → For each pro user:
            → Find custom + followed trackers
            → Bundle all digests into ONE email
            → Send bundled email
            → Update last_daily_email_sent_date
```

### Deliverables
- [ ] Profiles table (subscription tier, email preferences)
- [ ] User tracker subscriptions table
- [ ] Profile repository (find eligible users, update email sent date)
- [ ] User tracker subscription repository (find subscribed, follow/unfollow)
- [ ] Send daily user emails Inngest function (7 AM cron)
- [ ] Multi-tracker email template
- [ ] Remove old send-email.ts function
- [ ] Tests for idempotency, tier gating, bundling

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `supabase/migrations/20260201120000_create_profiles_table.sql` | Create | User profiles and tiers |
| `supabase/migrations/20260201120001_create_user_tracker_subscriptions_table.sql` | Create | Curated tracker follows |
| `src/lib/db/repositories/profile-repository.ts` | Create | Profile data access |
| `src/lib/db/repositories/user-tracker-subscription-repository.ts` | Create | Subscription data access |
| `src/inngest/functions/send-daily-user-emails.ts` | Create | Email bundling job |
| `src/lib/email/templates/daily-digest.tsx` | Create | Multi-tracker email |
| `src/inngest/functions/send-email.ts` | Delete | Replaced by bundling job |
| `src/inngest/functions/generate-digest.ts` | Modify | Remove event emission |
| `src/app/api/inngest/route.ts` | Modify | Swap function imports |

### Verification Steps
1. Profiles table created with subscription_tier and email_delivery_enabled
2. User tracker subscriptions tracked correctly
3. Pro users with email enabled query correctly
4. Digest bundling combines all active tracker digests
5. Email sent exactly once per user per day (idempotency)
6. Free tier users receive NO emails
7. Disabled users skip delivery
8. Users with 0 trackers or 0 digests skip gracefully

### Edge Cases Handled
- User has 0 active trackers → skip email
- All tracker digests failed → skip email
- User already emailed today → skip (idempotency)
- Free tier user → skip (tier gating)
- Email disabled → skip (preference)
- Missing user email → log and skip
- Resend API failure → retry 3x via Inngest

---

## Milestone M6: Sharing & Monetization

### Overview
Implement share links and rate limiting. Prepare for monetization with Stripe integration.

### Learning Objectives
- Generate secure, unguessable share tokens
- Implement rate limiting with Redis
- Set up Stripe for payments
- Design tiered access controls

### Key Concepts

#### Share Link Generation
Create secure, unlisted share links:

```typescript
import { nanoid } from 'nanoid'

export async function createShareLink(digestId: string, userId: string) {
  const shareToken = nanoid(21) // URL-safe, unguessable

  await shareRepo.create({
    share_token: shareToken,
    digest_id: digestId,
    created_by: userId,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  })

  return `${process.env.NEXT_PUBLIC_URL}/share/${shareToken}`
}
```

#### Rate Limiting with Upstash Redis
Prevent abuse:

```typescript
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 h'), // 10 requests per hour
})

export async function checkRateLimit(identifier: string) {
  const { success, remaining, reset } = await ratelimit.limit(identifier)

  if (!success) {
    throw new RateLimitError(`Rate limit exceeded. Try again at ${reset}`)
  }

  return { remaining }
}
```

#### Stripe Integration
Set up subscription billing:

```typescript
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

// Create checkout session
export async function createCheckoutSession(userId: string, priceId: string) {
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer_email: user.email,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_URL}/settings?success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_URL}/pricing`,
    metadata: { userId }
  })

  return session.url
}

// Webhook handler
export async function handleStripeWebhook(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed':
      await activateSubscription(event.data.object)
      break
    case 'customer.subscription.deleted':
      await deactivateSubscription(event.data.object)
      break
  }
}
```

#### Tiered Access
Control features by tier:

```typescript
const TIER_LIMITS = {
  anonymous: { digestsPerDay: 1, askPerDay: 0, shareLinks: false },
  free: { digestsPerDay: 3, askPerDay: 5, shareLinks: true },
  pro: { digestsPerDay: 20, askPerDay: 50, shareLinks: true }
}

export async function checkQuota(userId: string, action: 'digest' | 'ask') {
  const tier = await getUserTier(userId)
  const limits = TIER_LIMITS[tier]
  const usage = await getUsageToday(userId, action)

  if (usage >= limits[`${action}PerDay`]) {
    throw new QuotaExceededError(`Daily ${action} limit reached`)
  }
}
```

### Deliverables
- [ ] Share link creation endpoint
- [ ] Public share page (`/share/[token]`)
- [ ] Share link revocation
- [ ] Rate limiting middleware
- [ ] Stripe checkout integration
- [ ] Stripe webhook handler
- [ ] Tier-based quota enforcement
- [ ] Usage tracking

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `src/app/api/share/route.ts` | Create | Create share links |
| `src/app/api/share/[token]/revoke/route.ts` | Create | Revoke share links |
| `src/app/share/[token]/page.tsx` | Create | Public share page |
| `src/lib/ratelimit/client.ts` | Create | Redis rate limiting |
| `src/app/api/stripe/checkout/route.ts` | Create | Stripe checkout |
| `src/app/api/stripe/webhook/route.ts` | Create | Stripe webhooks |
| `src/lib/billing/tiers.ts` | Create | Tier definitions |
| `src/lib/billing/quota.ts` | Create | Quota checking |

### Verification Steps
1. Share links are unguessable (21+ characters)
2. Share page renders without authentication
3. Expired/revoked links show appropriate message
4. Rate limits block excessive requests
5. Stripe checkout redirects correctly
6. Webhook updates user subscription status
7. Quota exceeded returns proper error

---

## Milestone M7: Production Readiness

### Overview
Prepare for launch with observability, security hardening, and operational readiness.

### Learning Objectives
- Implement structured logging
- Set up error tracking with Sentry
- Add product analytics with PostHog
- Perform security audit
- Create operational runbooks

### Key Concepts

#### Structured Logging
Add context to all logs:

```typescript
import pino from 'pino'

const logger = pino({
  level: process.env.LOG_LEVEL || 'info'
})

export function createRequestLogger(requestId: string, userId?: string) {
  return logger.child({ requestId, userId })
}

// Usage in route handler
const log = createRequestLogger(requestId, session?.user?.id)
log.info({ trackerId }, 'Generating digest')
log.error({ error: err.message, stack: err.stack }, 'Digest generation failed')
```

#### Sentry Error Tracking
Capture and monitor errors:

```typescript
import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 0.1,
  environment: process.env.NODE_ENV
})

// Capture errors with context
Sentry.captureException(error, {
  tags: { feature: 'digest-generation' },
  extra: { trackerId, requestId }
})
```

#### PostHog Analytics
Track product usage:

```typescript
import { PostHog } from 'posthog-node'

const posthog = new PostHog(process.env.POSTHOG_API_KEY!)

// Track events
posthog.capture({
  distinctId: userId,
  event: 'digest_generated',
  properties: {
    tracker_id: trackerId,
    story_count: digest.stories.length,
    token_usage: digest.tokenUsage
  }
})
```

#### Security Checklist
- [ ] All secrets in environment variables, not code
- [ ] HTTPS enforced in production
- [ ] CSRF protection on mutations
- [ ] SQL injection prevented (parameterized queries)
- [ ] XSS prevented (React escaping, CSP headers)
- [ ] Rate limiting on all public endpoints
- [ ] Input validation on all endpoints
- [ ] Sensitive data not logged

### Deliverables
- [ ] Structured logging setup
- [ ] Sentry integration
- [ ] PostHog integration
- [ ] Security audit completion
- [ ] Performance baseline
- [ ] Operational runbook
- [ ] Incident response plan

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `src/lib/logging/logger.ts` | Create | Structured logging |
| `sentry.client.config.ts` | Create | Sentry browser config |
| `sentry.server.config.ts` | Create | Sentry server config |
| `src/lib/analytics/posthog.ts` | Create | PostHog client |
| `docs/runbook.md` | Create | Operational runbook |
| `next.config.js` | Update | Security headers |

### Verification Steps
1. Logs include requestId in all entries
2. Errors appear in Sentry dashboard
3. Events appear in PostHog dashboard
4. Security headers present in responses
5. No secrets exposed in logs or responses
6. Performance metrics within acceptable range

---

## Data Model Summary

### Tables

```
trackers
├── id (UUID, PK)
├── owner_user_id (UUID, FK → auth.users)
├── title (TEXT)
├── description (TEXT)
├── template_type (TEXT)
├── settings (JSONB)
├── is_active (BOOLEAN)
├── created_at (TIMESTAMPTZ)
└── updated_at (TIMESTAMPTZ)

digests
├── id (UUID, PK)
├── tracker_id (UUID, FK → trackers)
├── run_date (DATE)
├── status (TEXT)
├── content (JSONB)
├── sources (JSONB)
├── token_usage (INTEGER)
├── created_at (TIMESTAMPTZ)
└── UNIQUE(tracker_id, run_date)

shares
├── id (UUID, PK)
├── share_token (TEXT, UNIQUE)
├── digest_id (UUID, FK → digests)
├── story_id (TEXT, nullable)
├── created_by (UUID, FK → auth.users)
├── expires_at (TIMESTAMPTZ)
├── revoked_at (TIMESTAMPTZ)
└── created_at (TIMESTAMPTZ)

usage_events
├── id (UUID, PK)
├── actor_type (TEXT)
├── actor_id (TEXT)
├── event_type (TEXT)
├── units (INTEGER)
└── created_at (TIMESTAMPTZ)
```

---

## API Endpoints Summary

### Public
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/health` | Health check |
| GET | `/share/[token]` | Public share page |

### Anonymous (CAPTCHA gated)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/anon/digest/generate` | Generate anonymous digest |

### Authenticated
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/tracker` | List user's trackers |
| POST | `/api/tracker` | Create tracker |
| PUT | `/api/tracker/[id]` | Update tracker |
| DELETE | `/api/tracker/[id]` | Delete tracker |
| GET | `/api/digest/latest` | Get latest digest for tracker |
| GET | `/api/digest/[id]` | Get specific digest |
| POST | `/api/ask` | Ask question about story |
| POST | `/api/share` | Create share link |
| POST | `/api/share/[token]/revoke` | Revoke share link |

---

## Risk Mitigations

| Risk | Mitigation |
|------|------------|
| Web search variability | Structured outputs, conservative phrasing, sources visible |
| Cost spikes | Token caps, quotas, circuit breaker, scheduled-by-default |
| Abuse | CAPTCHA + rate limits + strict anonymous caps |
| Email deliverability | Verified domain, unsubscribe, provider best practices |
| Data loss | Idempotent operations, database backups |

---

## Next Steps After MVP

1. Team workspaces with invites and permissions
2. Real-time alerts for breaking news
3. Additional OAuth providers
4. Mobile app (React Native)
5. API for third-party integrations
