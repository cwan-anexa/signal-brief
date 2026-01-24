# Task Breakdown: AI Intelligence Briefing (MVP)

**Date:** January 23, 2026
**Audience:** Junior engineer with front-end experience, new to web development and SaaS backend
**Total Tasks:** 42 tasks across 7 milestones

---

## Document Overview

This document breaks down the MVP implementation into 30-60 minute tasks. Each task includes learning objectives, concepts, acceptance criteria, and files to modify.

**Important:** This project uses AI-assisted development. For each task, leverage:
- **Claude Code** - Your primary coding assistant for all tasks
- **v0** - UI generation for page/component tasks (marked with UI)
- **Tailwind CSS** - All styling uses utility classes
- **shadcn/ui** - Pre-built components for complex UI

### Related Documents
- [Technical Design Document](./ai_intelligence_briefing_tdd_mvp.md) - Architecture and milestone details
- [PRD](../pdd/ai_intelligence_briefing_prd_mvp.md) - Product requirements
- [Tech Stack](../../reference/tech_stack.md) - AI tools and workflow guide

---

## AI-Assisted Development Workflow

### For Every Task

```
1. READ the task - Understand acceptance criteria
2. ASK Claude Code - "How should I approach task M#.#?"
3. GENERATE (if UI) - Use v0 with UX spec from wireframe doc
4. IMPLEMENT - Claude Code helps write the actual code
5. STYLE - Tailwind utilities + shadcn/ui components
6. VERIFY - Check all acceptance criteria
7. COMMIT - Small, focused commits
```

### Example Claude Code Prompts Per Task Type

**API/Backend tasks:**
```
"I need to create a Next.js Route Handler for POST /api/digest/generate.
It should validate input with this Zod schema and return our API envelope format.
Here's the schema: [paste from contracts]"
```

**UI tasks:**
```
"Help me wire up this v0-generated component to real data.
Here's the component: [paste code]
It needs to fetch from /api/digest/[id] and handle loading/error states."
```

**Database tasks:**
```
"Create a DigestRepository class that:
- Uses Supabase client
- Has findByTrackerAndDate, create, and upsert methods
- Handles errors appropriately
Here's the table schema: [paste from TDD]"
```

### Task Format
```
### Task M#.#: [Title]
**Duration:** 30-60 min
**Depends On:** [Prior task ID or None]
**AI Tools:** [Claude Code / v0 / Tailwind / shadcn/ui]

#### Learning Objectives
- What you will learn from this task

#### Concepts Involved
- **Primary:** Main concept being practiced
- **Secondary:** Supporting concepts

#### Claude Code Prompt
Example prompt to get started with this task.

#### Acceptance Criteria
- [ ] Testable outcome 1
- [ ] Testable outcome 2

#### Files to Create/Modify
- `path/to/file.ts` - Description
```

---

## Milestone M0: Current State Baseline

### Task M0.1: Document Project Structure
**Duration:** 30 min
**Depends On:** None

#### Learning Objectives
- Understand Next.js App Router file conventions
- Map the existing codebase structure

#### Concepts Involved
- **Primary:** Next.js project structure
- **Secondary:** File-based routing, component organization

#### Acceptance Criteria
- [ ] Created `/docs/technical/project-structure.md` with directory tree
- [ ] Each directory has a one-line description
- [ ] Key files identified (layouts, pages, utilities)

#### Files to Create/Modify
- `docs/technical/project-structure.md` - New documentation file

---

### Task M0.2: Trace Data Flow
**Duration:** 45 min
**Depends On:** M0.1

#### Learning Objectives
- Understand how data flows from preferences to rendered UI
- Learn how mock data generation works

#### Concepts Involved
- **Primary:** React data flow (props, state)
- **Secondary:** localStorage, deterministic ID generation

#### Acceptance Criteria
- [ ] Documented flow: localStorage → preferences → mockDigest → UI
- [ ] Identified all places where mock data is used
- [ ] Listed which components receive which props

#### Files to Create/Modify
- `docs/technical/data-flow.md` - New documentation file

---

### Task M0.3: Identify API Touchpoints
**Duration:** 30 min
**Depends On:** M0.2

#### Learning Objectives
- Understand existing Zod contract definitions
- Identify what needs real implementation

#### Concepts Involved
- **Primary:** Zod schemas, TypeScript types
- **Secondary:** API contract design

#### Acceptance Criteria
- [ ] Listed all schemas in `src/contracts/`
- [ ] Identified which endpoints need implementation
- [ ] Noted where mock data should be replaced

#### Files to Create/Modify
- `docs/technical/api-checklist.md` - New documentation file

---

## Milestone M1: Real API Shell

### Task M1.1: Create API Response Utilities
**Duration:** 45 min
**Depends On:** M0.3
**AI Tools:** Claude Code

#### Learning Objectives
- Build reusable API response helpers
- Implement consistent error handling

#### Concepts Involved
- **Primary:** TypeScript generics, utility functions
- **Secondary:** HTTP status codes, error types

#### Claude Code Prompt
```
Create API response utilities for a Next.js project:

1. src/lib/api/response.ts - Functions:
   - createSuccessResponse<T>(data: T, requestId: string)
   - createErrorResponse(code: string, message: string, requestId: string)
   Both return the envelope format: { success, data/code+message, requestId }

2. src/lib/api/errors.ts - Error code enum and types

3. src/lib/api/request-id.ts - generateRequestId() using crypto.randomUUID()

Use TypeScript generics for type safety. Match this contract format:
{ success: true, data: T, requestId: string } for success
{ success: false, code: ErrorCode, message: string, requestId: string } for error
```

#### Acceptance Criteria
- [ ] `createSuccessResponse(data, requestId)` returns envelope
- [ ] `createErrorResponse(code, message, requestId)` returns envelope
- [ ] `generateRequestId()` creates unique IDs
- [ ] Types match existing contracts

#### Files to Create/Modify
- `src/lib/api/response.ts` - API envelope utilities
- `src/lib/api/errors.ts` - Error code definitions
- `src/lib/api/request-id.ts` - Request ID generator

---

### Task M1.2: Create Health Check Endpoint
**Duration:** 30 min
**Depends On:** M1.1

#### Learning Objectives
- Build your first Next.js Route Handler
- Practice using the response utilities

#### Concepts Involved
- **Primary:** Next.js Route Handlers
- **Secondary:** HTTP methods (GET)

#### Acceptance Criteria
- [ ] `GET /api/health` returns `{ status: "ok", timestamp: ... }`
- [ ] Response uses API envelope format
- [ ] Includes request ID in response

#### Files to Create/Modify
- `src/app/api/health/route.ts` - Health check endpoint

---

### Task M1.3: Create Digest Generation Endpoint (Mock)
**Duration:** 60 min
**Depends On:** M1.2

#### Learning Objectives
- Handle POST requests with body parsing
- Validate input with Zod
- Return appropriate error responses

#### Concepts Involved
- **Primary:** Request body parsing, Zod validation
- **Secondary:** async/await, try/catch

#### Acceptance Criteria
- [ ] `POST /api/digest/generate` accepts `{ topics, locale, timeframe }`
- [ ] Invalid input returns 400 with validation errors
- [ ] Valid input returns mock digest (reuse existing mock)
- [ ] Request ID in all responses

#### Files to Create/Modify
- `src/app/api/digest/generate/route.ts` - Digest generation endpoint
- `src/contracts/api.ts` - Add request/response schemas

---

### Task M1.4: Create Digest Fetch Endpoint
**Duration:** 45 min
**Depends On:** M1.3

#### Learning Objectives
- Handle dynamic route segments
- Return 404 for missing resources

#### Concepts Involved
- **Primary:** Dynamic routes `[id]`
- **Secondary:** Error handling patterns

#### Acceptance Criteria
- [ ] `GET /api/digest/[id]` returns digest by ID
- [ ] Unknown ID returns 404 with error envelope
- [ ] Valid ID returns mock digest

#### Files to Create/Modify
- `src/app/api/digest/[id]/route.ts` - Fetch single digest

---

### Task M1.5: Connect UI to Real API
**Duration:** 60 min
**Depends On:** M1.4
**AI Tools:** Claude Code, Tailwind

#### Learning Objectives
- Replace mock data calls with fetch
- Handle loading and error states

#### Concepts Involved
- **Primary:** fetch API, async data loading
- **Secondary:** React state management

#### Claude Code Prompt
```
Update the feed page to fetch from the real API instead of mock data.

Current file: src/app/(app)/feed/page.tsx

Requirements:
1. Fetch from POST /api/digest/generate with user's preferences
2. Add loading state with skeleton UI (use Tailwind animate-pulse)
3. Add error state with retry button
4. Keep the existing UI structure but wire up real data

The API returns: { success: true, data: DigestResponse, requestId: string }

Use this pattern for data fetching in a Server Component or
show me how to handle it with a Client Component if needed.
```

#### Acceptance Criteria
- [ ] Feed page fetches from `/api/digest/generate`
- [ ] Loading state shown during fetch
- [ ] Error state shown on failure
- [ ] Success renders digest as before

#### Files to Create/Modify
- `src/app/(app)/feed/page.tsx` - Update to use API
- `src/lib/api/client.ts` - Create fetch wrapper (optional)

---

### Task M1.6: Add Request Logging
**Duration:** 30 min
**Depends On:** M1.5

#### Learning Objectives
- Add structured logging to API routes
- Include request context in logs

#### Concepts Involved
- **Primary:** Structured logging
- **Secondary:** Console vs logger libraries

#### Acceptance Criteria
- [ ] All API routes log request received with requestId
- [ ] Log includes method, path, timestamp
- [ ] Errors are logged with stack trace

#### Files to Create/Modify
- `src/lib/logging/logger.ts` - Simple logger utility
- `src/app/api/*/route.ts` - Add logging to each route

---

## Milestone M2: AI Integration

### Task M2.1: Set Up OpenAI Client
**Duration:** 30 min
**Depends On:** M1.6

#### Learning Objectives
- Configure API client with environment variables
- Understand secure credential handling

#### Concepts Involved
- **Primary:** Environment variables, API clients
- **Secondary:** Secret management

#### Acceptance Criteria
- [ ] OpenAI client configured in `src/lib/ai/client.ts`
- [ ] API key read from `OPENAI_API_KEY` env var
- [ ] Error thrown if key missing
- [ ] `.env.local.example` updated with new variable

#### Files to Create/Modify
- `src/lib/ai/client.ts` - OpenAI client setup
- `.env.local.example` - Add OPENAI_API_KEY placeholder

---

### Task M2.2: Create Digest Prompt Template
**Duration:** 45 min
**Depends On:** M2.1

#### Learning Objectives
- Write effective prompts for business intelligence
- Use template literals for dynamic content

#### Concepts Involved
- **Primary:** Prompt engineering
- **Secondary:** Template strings, string interpolation

#### Acceptance Criteria
- [ ] Prompt template accepts tracker description
- [ ] Instructions clear for: headlines, bullets, why-it-matters, sources
- [ ] Prompt includes output constraints (length, format)

#### Files to Create/Modify
- `src/lib/ai/prompts/digest.ts` - Prompt template

---

### Task M2.3: Define Structured Output Schema
**Duration:** 45 min
**Depends On:** M2.2

#### Learning Objectives
- Create JSON Schema for structured outputs
- Ensure schema matches Zod contracts

#### Concepts Involved
- **Primary:** JSON Schema, structured outputs
- **Secondary:** Schema validation

#### Acceptance Criteria
- [ ] JSON Schema defines digest structure
- [ ] Includes: title, stories[], each with headline, bullets, whyItMatters, sources
- [ ] Schema is `strict: true` compliant
- [ ] Matches existing Zod DigestResponse schema

#### Files to Create/Modify
- `src/lib/ai/schemas/digest.ts` - JSON Schema for outputs

---

### Task M2.4: Implement Digest Generation
**Duration:** 60 min
**Depends On:** M2.3

#### Learning Objectives
- Call OpenAI Responses API with web search
- Parse and validate structured outputs

#### Concepts Involved
- **Primary:** OpenAI API, web_search tool
- **Secondary:** Response parsing, error handling

#### Acceptance Criteria
- [ ] Function calls OpenAI with web_search tool
- [ ] Structured output enforced via schema
- [ ] Response parsed and validated against Zod schema
- [ ] Token usage logged

#### Files to Create/Modify
- `src/lib/ai/generate-digest.ts` - Main generation function

---

### Task M2.5: Add Token Limits and Tracking
**Duration:** 30 min
**Depends On:** M2.4

#### Learning Objectives
- Implement cost controls
- Track API usage

#### Concepts Involved
- **Primary:** API rate limiting, usage tracking
- **Secondary:** Configuration constants

#### Acceptance Criteria
- [ ] `max_output_tokens` set in API call
- [ ] Token usage extracted from response
- [ ] Usage logged with requestId
- [ ] Constants defined for limits

#### Files to Create/Modify
- `src/lib/ai/config.ts` - AI configuration constants
- `src/lib/ai/generate-digest.ts` - Add token tracking

---

### Task M2.6: Handle AI API Errors
**Duration:** 45 min
**Depends On:** M2.5

#### Learning Objectives
- Handle various API failure modes
- Implement retry logic

#### Concepts Involved
- **Primary:** Error handling, retry patterns
- **Secondary:** Exponential backoff

#### Acceptance Criteria
- [ ] Timeout errors caught and logged
- [ ] Rate limit errors return appropriate message
- [ ] Retry logic with 3 attempts
- [ ] User-friendly error messages

#### Files to Create/Modify
- `src/lib/ai/generate-digest.ts` - Add error handling
- `src/lib/ai/errors.ts` - AI-specific error types

---

### Task M2.7: Integrate AI into API Route
**Duration:** 45 min
**Depends On:** M2.6

#### Learning Objectives
- Replace mock with real AI generation
- Handle longer response times

#### Concepts Involved
- **Primary:** API integration
- **Secondary:** Response streaming (optional)

#### Acceptance Criteria
- [ ] `/api/digest/generate` uses real AI generation
- [ ] Appropriate timeout set (30s)
- [ ] Error responses are user-friendly
- [ ] Success returns real digest with sources

#### Files to Create/Modify
- `src/app/api/digest/generate/route.ts` - Use real generation

---

## Milestone M3: Database Layer

### Task M3.1: Set Up Supabase Project
**Duration:** 30 min
**Depends On:** M2.7

#### Learning Objectives
- Create and configure a Supabase project
- Understand database connection

#### Concepts Involved
- **Primary:** Supabase setup, PostgreSQL
- **Secondary:** Connection strings, environment variables

#### Acceptance Criteria
- [ ] Supabase project created
- [ ] Environment variables added to `.env.local`
- [ ] Connection verified via Supabase dashboard

#### Files to Create/Modify
- `.env.local` - Add Supabase credentials
- `.env.local.example` - Add placeholder variables

---

### Task M3.2: Create Database Schema
**Duration:** 60 min
**Depends On:** M3.1

#### Learning Objectives
- Design relational database tables
- Write SQL migration scripts

#### Concepts Involved
- **Primary:** Database schema design, SQL DDL
- **Secondary:** Primary keys, foreign keys, indexes

#### Acceptance Criteria
- [ ] `trackers` table with all columns from TDD
- [ ] `digests` table with unique constraint
- [ ] `shares` table with share_token
- [ ] Migration runs successfully

#### Files to Create/Modify
- `supabase/migrations/001_initial_schema.sql` - Schema migration

---

### Task M3.3: Create Supabase Client
**Duration:** 30 min
**Depends On:** M3.2

#### Learning Objectives
- Configure Supabase JavaScript client
- Understand client vs server contexts

#### Concepts Involved
- **Primary:** Supabase client SDK
- **Secondary:** Server-side vs client-side

#### Acceptance Criteria
- [ ] Server-side client configured
- [ ] Client reads from environment variables
- [ ] Type definitions generated from schema

#### Files to Create/Modify
- `src/lib/db/client.ts` - Supabase client setup
- `src/lib/db/types.ts` - Database types

---

### Task M3.4: Implement Tracker Repository
**Duration:** 45 min
**Depends On:** M3.3

#### Learning Objectives
- Implement repository pattern
- CRUD operations with Supabase

#### Concepts Involved
- **Primary:** Repository pattern, CRUD
- **Secondary:** Error handling, type safety

#### Acceptance Criteria
- [ ] `create(tracker)` inserts new record
- [ ] `findById(id)` returns tracker or null
- [ ] `findByUserId(userId)` returns array
- [ ] `update(id, data)` modifies record
- [ ] `delete(id)` removes record

#### Files to Create/Modify
- `src/lib/db/repositories/tracker-repository.ts` - Tracker data access

---

### Task M3.5: Implement Digest Repository
**Duration:** 45 min
**Depends On:** M3.4

#### Learning Objectives
- Handle composite unique constraints
- Implement upsert logic

#### Concepts Involved
- **Primary:** Upsert operations
- **Secondary:** Date handling, JSONB

#### Acceptance Criteria
- [ ] `findByTrackerAndDate(trackerId, date)` returns digest or null
- [ ] `upsert(digest)` creates or updates
- [ ] `findById(id)` returns digest
- [ ] JSONB content stored/retrieved correctly

#### Files to Create/Modify
- `src/lib/db/repositories/digest-repository.ts` - Digest data access

---

### Task M3.6: Implement Cache-First Logic
**Duration:** 60 min
**Depends On:** M3.5

#### Learning Objectives
- Implement caching strategy
- Avoid redundant AI calls

#### Concepts Involved
- **Primary:** Caching, read-through cache
- **Secondary:** TTL, cache invalidation

#### Acceptance Criteria
- [ ] Check database before AI generation
- [ ] Return cached digest if exists and status=ready
- [ ] Generate and store if not cached
- [ ] Same tracker+date returns same digest

#### Files to Create/Modify
- `src/lib/services/digest-service.ts` - Business logic layer

---

### Task M3.7: Update API to Use Database
**Duration:** 45 min
**Depends On:** M3.6

#### Learning Objectives
- Connect API routes to database
- Handle database errors

#### Concepts Involved
- **Primary:** Service layer integration
- **Secondary:** Error translation

#### Acceptance Criteria
- [ ] `/api/digest/generate` uses digest service
- [ ] `/api/digest/[id]` reads from database
- [ ] Database errors return 500 with friendly message
- [ ] Successful operations return data

#### Files to Create/Modify
- `src/app/api/digest/generate/route.ts` - Use database
- `src/app/api/digest/[id]/route.ts` - Use database

---

## Milestone M4: Authentication

### Task M4.1: Configure Supabase Auth
**Duration:** 45 min
**Depends On:** M3.7

#### Learning Objectives
- Set up OAuth providers in Supabase
- Understand OAuth configuration

#### Concepts Involved
- **Primary:** OAuth 2.0, provider setup
- **Secondary:** Redirect URLs, client IDs

#### Acceptance Criteria
- [ ] Google OAuth configured in Supabase
- [ ] Facebook OAuth configured in Supabase
- [ ] Redirect URLs set correctly
- [ ] Client IDs/secrets in environment

#### Files to Create/Modify
- `.env.local` - Add OAuth credentials
- Supabase dashboard - Configure providers

---

### Task M4.2: Create Login Page (UI)
**Duration:** 45 min
**Depends On:** M4.1
**AI Tools:** v0, Claude Code, Tailwind, shadcn/ui

#### Learning Objectives
- Build OAuth login UI
- Initiate OAuth flow

#### Concepts Involved
- **Primary:** OAuth flow initiation
- **Secondary:** React client components

#### v0 Prompt (Step 1 - Generate UI)
```
Create a React login page component with:

Tech stack: Next.js App Router, React 19, Tailwind CSS, shadcn/ui

Layout:
- Centered card on page
- Title: "Sign in to continue"
- Subtitle: "Save trackers, get email briefs, and unlock Ask."
- "Continue with Google" button with Google icon
- "Continue with Facebook" button with Facebook icon
- Optional note area for "We'll save your tracker after you sign in."

Style:
- Clean, minimal design
- Mobile-responsive (full width on mobile, card on desktop)
- Use shadcn/ui Button component

States:
- Default
- Loading (button shows spinner)
- Error (show error message)
```

#### Claude Code Prompt (Step 2 - Wire Up)
```
Help me connect this v0-generated login page to Supabase Auth.

Here's the generated component: [paste v0 code]

I need to:
1. Call supabase.auth.signInWithOAuth when buttons are clicked
2. Handle loading state while redirecting
3. Show error message if OAuth fails
4. Redirect to /feed on success (handled by callback)

The component needs "use client" directive.
```

#### Acceptance Criteria
- [ ] Login page at `/login`
- [ ] "Continue with Google" button works
- [ ] "Continue with Facebook" button works
- [ ] Redirects to OAuth provider

#### Files to Create/Modify
- `src/app/login/page.tsx` - Login page
- `src/components/auth/sso-buttons.tsx` - SSO button components

---

### Task M4.3: Implement OAuth Callback
**Duration:** 45 min
**Depends On:** M4.2

#### Learning Objectives
- Handle OAuth redirect
- Exchange code for session

#### Concepts Involved
- **Primary:** OAuth callback, session creation
- **Secondary:** Cookie handling

#### Acceptance Criteria
- [ ] `/auth/callback` handles OAuth code
- [ ] Session created on successful auth
- [ ] Redirects to `/feed` after login
- [ ] Handles OAuth errors gracefully

#### Files to Create/Modify
- `src/app/auth/callback/route.ts` - OAuth callback handler

---

### Task M4.4: Create Auth Middleware
**Duration:** 60 min
**Depends On:** M4.3

#### Learning Objectives
- Implement Next.js middleware
- Protect routes

#### Concepts Involved
- **Primary:** Next.js middleware
- **Secondary:** Session validation, redirects

#### Acceptance Criteria
- [ ] Middleware checks session on protected routes
- [ ] Unauthenticated users redirected to `/login`
- [ ] `/feed`, `/tracker`, `/settings` are protected
- [ ] Public routes remain accessible

#### Files to Create/Modify
- `src/middleware.ts` - Route protection middleware
- `src/lib/auth/session.ts` - Session utilities

---

### Task M4.5: Implement Anonymous Sessions
**Duration:** 45 min
**Depends On:** M4.4

#### Learning Objectives
- Track anonymous users
- Manage cookie-based sessions

#### Concepts Involved
- **Primary:** Cookie management
- **Secondary:** Session IDs, security

#### Acceptance Criteria
- [ ] Anonymous session ID generated on first visit
- [ ] Session ID stored in httpOnly cookie
- [ ] Session persists across page loads
- [ ] Session used for rate limiting

#### Files to Create/Modify
- `src/lib/auth/anonymous.ts` - Anonymous session handling

---

### Task M4.6: Add User Context to API
**Duration:** 45 min
**Depends On:** M4.5

#### Learning Objectives
- Access session in API routes
- Associate data with users

#### Concepts Involved
- **Primary:** Request context, user identification
- **Secondary:** Authorization

#### Acceptance Criteria
- [ ] API routes can access current user
- [ ] Trackers created with owner_user_id
- [ ] Digests associated with user's trackers
- [ ] Anonymous requests identified by session ID

#### Files to Create/Modify
- `src/lib/auth/get-user.ts` - Get user from request
- `src/app/api/*/route.ts` - Add user context

---

## Milestone M5: Background Jobs & Email

### Task M5.1: Set Up Inngest
**Duration:** 30 min
**Depends On:** M4.6

#### Learning Objectives
- Configure serverless job runner
- Understand event-driven architecture

#### Concepts Involved
- **Primary:** Inngest setup
- **Secondary:** Serverless functions, events

#### Acceptance Criteria
- [ ] Inngest client configured
- [ ] Inngest route handler created
- [ ] Dev server shows Inngest dashboard
- [ ] Test event can be sent

#### Files to Create/Modify
- `src/inngest/client.ts` - Inngest client
- `src/app/api/inngest/route.ts` - Inngest route handler

---

### Task M5.2: Create Digest Generation Job
**Duration:** 60 min
**Depends On:** M5.1

#### Learning Objectives
- Build idempotent background jobs
- Use Inngest step functions

#### Concepts Involved
- **Primary:** Background jobs, idempotency
- **Secondary:** Step functions, retry handling

#### Acceptance Criteria
- [ ] Job triggered by `digest/generate.requested` event
- [ ] Checks for existing digest (idempotency)
- [ ] Generates and stores digest
- [ ] Retries on failure (3 attempts)

#### Files to Create/Modify
- `src/inngest/functions/generate-digest.ts` - Digest generation job

---

### Task M5.3: Create Daily Cron Job
**Duration:** 45 min
**Depends On:** M5.2

#### Learning Objectives
- Schedule recurring jobs
- Fan out to multiple tasks

#### Concepts Involved
- **Primary:** Cron scheduling
- **Secondary:** Event fan-out

#### Acceptance Criteria
- [ ] Cron runs daily at 6 AM
- [ ] Fetches all active trackers
- [ ] Triggers generation for each tracker
- [ ] Handles empty tracker list

#### Files to Create/Modify
- `src/inngest/functions/daily-cron.ts` - Daily scheduled job

---

### Task M5.4: Set Up Resend
**Duration:** 30 min
**Depends On:** M5.3

#### Learning Objectives
- Configure email provider
- Understand transactional email

#### Concepts Involved
- **Primary:** Email API setup
- **Secondary:** API keys, sender verification

#### Acceptance Criteria
- [ ] Resend client configured
- [ ] API key in environment variables
- [ ] Test email can be sent
- [ ] Sender domain configured (or use test domain)

#### Files to Create/Modify
- `src/lib/email/client.ts` - Resend client
- `.env.local` - Add Resend API key

---

### Task M5.5: Create Email Template
**Duration:** 45 min
**Depends On:** M5.4
**AI Tools:** Claude Code, React Email

#### Learning Objectives
- Build HTML email templates
- Handle email rendering

#### Concepts Involved
- **Primary:** HTML email, React email
- **Secondary:** Email client compatibility

#### Claude Code Prompt
```
Create a digest email template using React Email (@react-email/components).

The email should include:
1. Header with "AI Intelligence Briefing" logo/text
2. Brief title and "Generated on [date]"
3. Top 3 StoryCards with:
   - Headline
   - 2-3 bullet points
   - "Why it matters" snippet
4. "View full brief" button linking to the app
5. Footer with unsubscribe link

Requirements:
- Use React Email components (Html, Head, Body, Container, Section, Text, Button, Link)
- Inline styles (email clients don't support external CSS)
- Mobile-responsive (single column)
- Test with different email clients in mind

Install: pnpm add @react-email/components
```

#### Acceptance Criteria
- [ ] Email template renders digest content
- [ ] Includes top StoryCards
- [ ] Includes "View in app" link
- [ ] Has unsubscribe link
- [ ] Renders correctly in major email clients

#### Files to Create/Modify
- `src/lib/email/templates/digest.tsx` - Digest email template

---

### Task M5.6: Create Email Sending Job
**Duration:** 45 min
**Depends On:** M5.5

#### Learning Objectives
- Chain jobs (generation → email)
- Handle email delivery errors

#### Concepts Involved
- **Primary:** Job chaining
- **Secondary:** Email delivery, error handling

#### Acceptance Criteria
- [ ] Job triggered after digest generation
- [ ] Sends email to tracker owner
- [ ] Only sends if email delivery enabled
- [ ] Logs delivery status

#### Files to Create/Modify
- `src/inngest/functions/send-email.ts` - Email sending job

---

## Milestone M6: Sharing & Monetization

### Task M6.1: Implement Share Link Creation
**Duration:** 45 min
**Depends On:** M5.6

#### Learning Objectives
- Generate secure, unguessable tokens
- Store share metadata

#### Concepts Involved
- **Primary:** Token generation, security
- **Secondary:** nanoid, URL-safe strings

#### Acceptance Criteria
- [ ] `POST /api/share` creates share link
- [ ] Token is 21+ characters, URL-safe
- [ ] Share stored with expiry date
- [ ] Returns full share URL

#### Files to Create/Modify
- `src/app/api/share/route.ts` - Create share endpoint
- `src/lib/db/repositories/share-repository.ts` - Share data access

---

### Task M6.2: Create Public Share Page (UI)
**Duration:** 60 min
**Depends On:** M6.1
**AI Tools:** v0, Claude Code, Tailwind, shadcn/ui

#### Learning Objectives
- Build public pages without auth
- Render shared content

#### Concepts Involved
- **Primary:** Public routes, data fetching
- **Secondary:** SEO, social sharing

#### v0 Prompt (Step 1 - Generate UI)
```
Create a React page for viewing a shared brief with:

Tech stack: Next.js App Router, React 19, Tailwind CSS, shadcn/ui

Layout:
- Minimal header with logo only
- "Shared Brief" label
- "Generated on [date]" timestamp
- "This is an unlisted snapshot link" note
- List of StoryCards (same format as digest detail)
- Each StoryCard: headline, 3 bullets, "Why it matters", sources count
- CTA at bottom: "Create your own tracker"

States:
- Loading (skeleton)
- Content (show brief)
- Expired: "This link has expired. Ask the sender for a new link."
- Revoked: "This link is no longer available."
- Not found: 404 message

Mobile-responsive, clean design.
```

#### Claude Code Prompt (Step 2 - Wire Up)
```
Help me implement the share page server component.

Here's the v0-generated UI: [paste code]

Requirements:
1. This is a Server Component (no "use client")
2. Fetch share data using the token from params
3. Check if share is expired (expires_at < now) or revoked (revoked_at not null)
4. Render appropriate state based on share status
5. Add OpenGraph metadata for social sharing preview

The share repo has: findByToken(token) that returns the share with digest data.
```

#### Acceptance Criteria
- [ ] `/share/[token]` renders shared digest/story
- [ ] No authentication required
- [ ] Expired links show expired message
- [ ] Revoked links show unavailable message

#### Files to Create/Modify
- `src/app/share/[token]/page.tsx` - Public share page

---

### Task M6.3: Implement Share Revocation
**Duration:** 30 min
**Depends On:** M6.2

#### Learning Objectives
- Soft delete patterns
- Authorization checks

#### Concepts Involved
- **Primary:** Soft delete, authorization
- **Secondary:** Timestamp fields

#### Acceptance Criteria
- [ ] `POST /api/share/[token]/revoke` revokes link
- [ ] Only creator can revoke
- [ ] Sets `revoked_at` timestamp
- [ ] Revoked links no longer accessible

#### Files to Create/Modify
- `src/app/api/share/[token]/revoke/route.ts` - Revoke endpoint

---

### Task M6.4: Set Up Rate Limiting
**Duration:** 45 min
**Depends On:** M6.3

#### Learning Objectives
- Implement rate limiting
- Use Redis for counters

#### Concepts Involved
- **Primary:** Rate limiting, Redis
- **Secondary:** Sliding window, IP tracking

#### Acceptance Criteria
- [ ] Upstash Redis configured
- [ ] Rate limit middleware created
- [ ] Anonymous endpoints limited (10/hour)
- [ ] Rate limit errors return 429

#### Files to Create/Modify
- `src/lib/ratelimit/client.ts` - Rate limiting setup
- `src/lib/ratelimit/middleware.ts` - Rate limit middleware

---

### Task M6.5: Implement Quota System
**Duration:** 45 min
**Depends On:** M6.4

#### Learning Objectives
- Track usage per user
- Enforce tier limits

#### Concepts Involved
- **Primary:** Usage tracking, quotas
- **Secondary:** Tier system, daily resets

#### Acceptance Criteria
- [ ] Usage tracked per user per day
- [ ] Quota checked before AI operations
- [ ] Quota exceeded returns error
- [ ] Different limits per tier (anon, free)

#### Files to Create/Modify
- `src/lib/billing/quota.ts` - Quota checking
- `src/lib/billing/tiers.ts` - Tier definitions
- `src/lib/db/repositories/usage-repository.ts` - Usage tracking

---

### Task M6.6: Set Up Stripe (Optional)
**Duration:** 60 min
**Depends On:** M6.5

#### Learning Objectives
- Configure Stripe for payments
- Create checkout session

#### Concepts Involved
- **Primary:** Stripe integration
- **Secondary:** Checkout, subscriptions

#### Acceptance Criteria
- [ ] Stripe client configured
- [ ] Test mode checkout works
- [ ] Checkout session created for upgrade
- [ ] Success/cancel URLs configured

#### Files to Create/Modify
- `src/lib/billing/stripe.ts` - Stripe client
- `src/app/api/stripe/checkout/route.ts` - Checkout endpoint

---

## Milestone M7: Production Readiness

### Task M7.1: Set Up Sentry
**Duration:** 30 min
**Depends On:** M6.6

#### Learning Objectives
- Configure error tracking
- Capture errors with context

#### Concepts Involved
- **Primary:** Error tracking, Sentry
- **Secondary:** Source maps, environments

#### Acceptance Criteria
- [ ] Sentry SDK installed and configured
- [ ] Errors automatically captured
- [ ] Request ID included in error context
- [ ] Source maps uploaded

#### Files to Create/Modify
- `sentry.client.config.ts` - Client Sentry config
- `sentry.server.config.ts` - Server Sentry config
- `next.config.js` - Sentry plugin

---

### Task M7.2: Set Up PostHog
**Duration:** 30 min
**Depends On:** M7.1

#### Learning Objectives
- Configure product analytics
- Track key events

#### Concepts Involved
- **Primary:** Product analytics
- **Secondary:** Event tracking, funnels

#### Acceptance Criteria
- [ ] PostHog client configured
- [ ] Key events tracked (brief_generated, share_created)
- [ ] User identified on login
- [ ] No PII in event properties

#### Files to Create/Modify
- `src/lib/analytics/posthog.ts` - PostHog client
- `src/lib/analytics/events.ts` - Event definitions

---

### Task M7.3: Add Security Headers
**Duration:** 30 min
**Depends On:** M7.2

#### Learning Objectives
- Configure security headers
- Understand CSP, CORS

#### Concepts Involved
- **Primary:** Security headers
- **Secondary:** Content Security Policy, CORS

#### Acceptance Criteria
- [ ] CSP header configured
- [ ] X-Frame-Options set
- [ ] HTTPS enforced in production
- [ ] Security headers visible in browser

#### Files to Create/Modify
- `next.config.js` - Security headers
- `src/middleware.ts` - Add security headers

---

### Task M7.4: Audit and Fix Security Issues
**Duration:** 60 min
**Depends On:** M7.3

#### Learning Objectives
- Perform security review
- Fix common vulnerabilities

#### Concepts Involved
- **Primary:** Security audit
- **Secondary:** OWASP top 10

#### Acceptance Criteria
- [ ] No secrets in client code
- [ ] All inputs validated
- [ ] SQL injection prevented
- [ ] XSS prevented
- [ ] Rate limiting on all public endpoints

#### Files to Create/Modify
- Various files as needed for fixes
- `docs/security-checklist.md` - Document audit results

---

### Task M7.5: Create Operational Runbook
**Duration:** 45 min
**Depends On:** M7.4

#### Learning Objectives
- Document operational procedures
- Prepare for incidents

#### Concepts Involved
- **Primary:** Operations documentation
- **Secondary:** Incident response

#### Acceptance Criteria
- [ ] Deployment process documented
- [ ] Rollback procedure documented
- [ ] Common issues and solutions listed
- [ ] Monitoring alerts defined

#### Files to Create/Modify
- `docs/operations/runbook.md` - Operational runbook
- `docs/operations/alerts.md` - Alert definitions

---

### Task M7.6: Performance Testing
**Duration:** 45 min
**Depends On:** M7.5

#### Learning Objectives
- Measure application performance
- Identify bottlenecks

#### Concepts Involved
- **Primary:** Performance testing
- **Secondary:** Core Web Vitals, load testing

#### Acceptance Criteria
- [ ] Page load times measured
- [ ] API response times measured
- [ ] Core Web Vitals acceptable
- [ ] Bottlenecks identified and documented

#### Files to Create/Modify
- `docs/performance/baseline.md` - Performance baseline

---

## Task Dependencies Graph

```
M0.1 → M0.2 → M0.3
                ↓
              M1.1 → M1.2 → M1.3 → M1.4 → M1.5 → M1.6
                                                  ↓
              M2.1 → M2.2 → M2.3 → M2.4 → M2.5 → M2.6 → M2.7
                                                          ↓
              M3.1 → M3.2 → M3.3 → M3.4 → M3.5 → M3.6 → M3.7
                                                          ↓
              M4.1 → M4.2 → M4.3 → M4.4 → M4.5 → M4.6
                                                    ↓
              M5.1 → M5.2 → M5.3 → M5.4 → M5.5 → M5.6
                                                    ↓
              M6.1 → M6.2 → M6.3 → M6.4 → M6.5 → M6.6
                                                    ↓
              M7.1 → M7.2 → M7.3 → M7.4 → M7.5 → M7.6
```

---

## Checklist Summary

- **M0:** 3 tasks (Baseline)
- **M1:** 6 tasks (API Shell)
- **M2:** 7 tasks (AI Integration)
- **M3:** 7 tasks (Database)
- **M4:** 6 tasks (Authentication)
- **M5:** 6 tasks (Jobs & Email)
- **M6:** 6 tasks (Sharing & Monetization)
- **M7:** 6 tasks (Production)

**Total: 42 tasks**

---

## AI Tool Usage by Task

### Tasks Using v0 (UI Generation)

These tasks benefit from generating UI scaffolds with v0 first:

| Task | Description | v0 Prompt Reference |
|------|-------------|---------------------|
| M4.2 | Create Login Page | Login with SSO buttons |
| M6.2 | Create Public Share Page | Shared brief display |

**Additional pages to generate with v0:**
- Landing page (from UX wireframe checklist section 1)
- Brief Feed (from UX wireframe checklist section 5)
- Digest Detail (from UX wireframe checklist section 10)
- Story Detail (from UX wireframe checklist section 12)
- Settings page (from UX wireframe checklist section 13)
- Create Tracker wizard (from UX wireframe checklist sections 7-9)
- Share Modal (from UX wireframe checklist section 11)

### Tasks Using Claude Code (All Tasks)

Claude Code is used for every task. Key patterns:

| Task Type | Claude Code Usage |
|-----------|-------------------|
| API/Backend | Route handlers, validation, service layer |
| Database | Schema design, repositories, queries |
| UI Wiring | Connect v0 components to real data |
| Debugging | Error diagnosis and fixes |
| Review | Security, performance, best practices |

### Tasks Using shadcn/ui Components

| Task | Components Needed |
|------|-------------------|
| M4.2 Login Page | Button |
| M1.5 Feed Page | Card, Skeleton, Badge |
| M6.2 Share Page | Card, Badge |
| M5.5 Email Template | (React Email, not shadcn) |
| Settings | Tabs, Input, Button, Switch |
| Share Modal | Dialog, Tabs, Button |
| Tracker Creation | Input, Textarea, Checkbox, Button |

### Tailwind CSS Patterns

All UI uses Tailwind. Key patterns to learn:

```tsx
// Responsive grid
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"

// Flex layouts
className="flex items-center justify-between"
className="flex flex-col gap-4"

// Spacing
className="space-y-4"  // children spacing
className="p-4 px-6 py-2"  // padding

// States
className="hover:bg-gray-100 focus:ring-2"

// Conditional (with cn utility)
className={cn("base", condition && "conditional")}

// Loading skeleton
className="animate-pulse bg-gray-200 h-4 w-full rounded"
```

---

## Quick Reference: Common Claude Code Prompts

### Starting a new task
```
"I'm starting task M#.#: [task name].
Here's what I need to do: [paste acceptance criteria]
How should I approach this?"
```

### After v0 generation
```
"Here's the UI component v0 generated: [paste code]
Help me:
1. Add TypeScript types
2. Wire up to real API at [endpoint]
3. Handle loading/error states
4. Use our existing contracts from src/contracts/"
```

### Debugging
```
"I'm getting this error: [paste error]
Here's the relevant code: [paste code]
What's wrong and how do I fix it?"
```

### Code review
```
"Review this code for:
1. Security issues
2. TypeScript type safety
3. Error handling
4. Best practices for Next.js App Router"
```
