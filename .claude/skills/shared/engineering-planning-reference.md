# Engineering Planning Reference

## Purpose

This document defines the engineering planning standards for all engineering design skills (`eng-design-with-original-plan`, `eng-design-with-iteration-plan`, `eng-design-from-description`).

All eng-design skills MUST read and follow these principles, deliverables, and workflows.

---

## Engineering Principles

Apply these principles to ALL implementation planning:

### 1. Code Reuse Over Duplication
- **APIs**: Extend/reuse existing endpoints before creating new ones
- **Components**: Reuse shadcn/ui components and existing project components
- **Patterns**: Follow established patterns in codebase (auth, data fetching, error handling)

### 2. Unified Code Paths
- Consolidate similar functionality (don't create parallel implementations)
- Extract shared logic into reusable utilities/hooks
- Avoid feature-specific branches when general solution works

### 3. Database Performance & Schema Optimization
- **Evaluate cost**: For new features requiring DB operations, assess:
  - Query complexity (N+1 queries, join efficiency)
  - Index requirements (new columns need indexes?)
  - Write amplification (triggers, cascades, denormalization trade-offs)
- **Suggest optimizations**: If schema changes can improve performance, propose them with rationale
- **Example**: "Adding `user_id` index to `digests` table would improve dashboard query from O(n) scan to O(log n) lookup"

### 4. Sound Engineering Practices
- **Separation of Concerns**: Clear boundaries between layers (UI, API, data access, business logic)
- **DRY**: Don't Repeat Yourself (extract shared code)
- **YAGNI**: You Aren't Gonna Need It (don't over-engineer for hypothetical future needs)
- **Fail Fast**: Validate inputs early, handle errors explicitly
- **Type Safety**: Leverage TypeScript, Zod schemas for runtime validation

### 5. Parallelizable Workstreams
- Break work into **independent tasks** that can run in parallel
- Each task should be:
  - **Self-contained**: Clear scope, minimal dependencies on other tasks
  - **Testable**: Can be verified independently
  - **Assignable**: One sonnet subagent can complete it autonomously
- Identify task dependencies explicitly (Task B requires Task A completion)

### 6. Modular SaaS Factory Architecture (CRITICAL)

**Goal**: Build a reusable foundation that can be cloned to new AI SaaS products.

**Core Principle**: Abstract common AI SaaS functionality into swappable layers using **repository pattern** and **actor pattern**.

#### Repository Pattern (Data Access Layer)

**Purpose**: Abstract database operations from business logic to enable provider switching.

**Existing Pattern** (use as reference):
- **Location**: `src/lib/db/repositories/`
- **Examples**:
  - `digest-repository.ts` - Digest data access
  - `tracker-repository.ts` - Tracker data access
  - `profile-repository.ts` - User profile data access
  - `credit-repository.ts` - Credit system data access

**Pattern structure**:
```typescript
// ✅ GOOD - Repository abstracts Supabase
// src/lib/db/repositories/digest-repository.ts
import { getSupabaseServerClient } from "@/lib/db/client";

export type Digest = Tables<"digests">;
export type DigestInsert = TablesInsert<"digests">;

export class DigestRepository {
  constructor(private supabase: SupabaseClient) {}

  async findByTrackerAndDate(trackerId: string, date: Date) {
    // Supabase-specific code isolated here
  }

  async upsert(digest: DigestInsert) {
    // Database operations isolated
  }
}

// Business logic imports repository, NOT Supabase directly
import * as digestRepo from "@/lib/db/repositories/digest-repository";
```

**What must use repository pattern**:
- All database reads/writes
- All table-specific operations
- Cache layer interactions with DB

#### Actor Pattern (Business Logic Layer)

**Purpose**: Handle requests from different sources (user, system, API) with unified authorization context.

**Existing Pattern** (use as reference):
- **Actor type definition**: `src/lib/auth/get-user.ts`
  - `type Actor = UserActor | AnonActor`
  - Discriminated union for type-safe handling
- **Actor-based services**: `src/lib/services/digest-generation-service.ts`
  - "Actor-Based Core Service"
  - Validates ownership based on actor type
  - Services accept `Actor` context, not hard-coded user assumptions

**Pattern structure**:
```typescript
// ✅ GOOD - Actor-based service
// src/lib/services/digest-generation-service.ts
import type { Actor } from "@/lib/auth/get-user";

export interface GenerationContext {
  actor: Actor; // Who is making the request
  supabase: SupabaseClient;
  trackerId: string;
}

export async function generateDigest(context: GenerationContext) {
  // Validate ownership if actor is user
  if (context.actor.type === "user") {
    // User-specific validation
  }
  // System actors skip ownership checks
}
```

**What must use actor pattern**:
- All business logic services
- API routes that handle both user and system requests
- Background jobs that act on behalf of users or system

#### Modular Abstraction Requirements

**What must be abstracted** (behind repository/actor patterns):
- **Authentication & Authorization** (Supabase Auth → `Actor` type → can swap to Clerk, Auth0)
- **Database Access** (Supabase DB → repository pattern → can swap to Postgres, MySQL)
- **AI API** (OpenAI → AI provider interface → can swap to Anthropic, Gemini) *(if not already abstracted)*
- **File Storage** (Supabase Storage → storage interface → can swap to S3, GCS) *(if needed)*
- **Email/Notifications** (Resend → notification interface → can swap to SendGrid) *(if not already abstracted)*
- **Payment Processing** (Stripe → payment interface → can swap to Paddle) *(if not already abstracted)*

**Implementation requirements**:
- **Provider abstraction**: Service interfaces with multiple implementations
- **Configuration-driven**: Provider selection via environment variables
- **Dependency injection**: Avoid hard-coded provider references in business logic
- **Minimal coupling**: Business logic depends on interfaces (repositories, actors), not concrete providers

**When to flag architecture misalignment**:

If during codebase investigation you discover:
- Hard-coded provider dependencies in business logic (e.g., `supabase.from()` in API route)
- No repository layer for new database tables
- Services that don't accept `Actor` context
- Provider-specific code scattered across features

**Then STOP and prompt user**:

```
⚠️ **Architecture Misalignment Detected**

Current implementation violates modular SaaS factory principle:
- [Describe what you found - be specific with file:line]
- [Why it's problematic - explain coupling/reusability impact]

**Current pattern:**
[Show problematic code snippet]

**Expected pattern:**
[Show how it should use repository/actor pattern with concrete example]

**Reference doc update needed:**
The following reference docs don't reflect the repository/actor pattern and should be updated:
- [List docs that contradict or don't mention these patterns]

**Recommended action:**
1. ❌ Proceed with current architecture (not recommended - violates SaaS factory goal)
2. ✅ Design abstraction layer in this plan (recommended - add repository/actor)
3. ⏸️ Pause for you to update reference docs first

Which approach should I take?
```

---

## Security & Quality Gates

**CRITICAL**: During codebase investigation, surface these issues immediately:

### Security Vulnerabilities
- Authentication/authorization bypasses
- SQL injection risks (unsanitized inputs, raw queries)
- XSS vulnerabilities (unescaped user content)
- CSRF token issues
- Exposed secrets/API keys
- Insecure direct object references (IDOR)

### Logic Gaps & Flaws
- Race conditions (concurrent operations on shared state)
- Missing validation (user inputs, API responses)
- Inconsistent state (DB updates without transactions)
- Error handling gaps (unhandled promise rejections, missing try/catch)

**When found**: Pause implementation planning and report:
1. What the issue is
2. Where it exists (file:line)
3. Potential impact (severity: critical/high/medium/low)
4. Suggested fix (if obvious)

---

## Engineering Plan Deliverables

Your plan MUST include these 9 sections:

### 1. Implementation Overview
- Summary of what's being built (1-2 sentences)
- Key technical challenges
- Dependencies on existing systems
- New capabilities required (if any)

### 2. Architecture & Data Model

#### Database Changes
- **New tables**: Schema, columns, constraints, indexes
- **Modified tables**: New columns, index additions, constraint changes
- **Migrations**: Order of execution, rollback strategy
- **Performance impact**: Query complexity assessment

#### API Changes
- **New endpoints**: Route, method, request/response schemas (Zod)
- **Modified endpoints**: Changes to existing endpoints
- **Reused endpoints**: Existing endpoints that can be extended

#### Component Hierarchy
- **New components**: Component name, purpose, location
- **Modified components**: Changes to existing components
- **Reused components**: Existing components from shadcn/ui or project

#### State Management
- **Client state**: useState, useReducer, React Context
- **Server state**: Database, API responses
- **Caching strategy**: SWR, React Query, or server-side caching

#### Repository & Actor Pattern Compliance
- **Repository layer**: New repositories needed, existing ones to extend
- **Actor-based services**: Services that need `Actor` context
- **Provider abstraction**: Any new provider dependencies that need abstraction

### 3. Code Reuse Analysis
- **Existing APIs to reuse**: List endpoints that can be extended/reused
- **Existing components to reuse**: List UI components from shadcn/ui or project
- **Existing repositories to extend**: List repositories that can handle new data
- **Existing patterns to follow**: Auth patterns, data fetching patterns, error handling
- **What's net-new**: Justify why new code is needed (vs extending existing)

### 4. Database Performance Assessment
- **New queries**: What queries will be added?
- **Query complexity**: Estimated O(n) behavior (scans, joins, aggregations)
- **Index requirements**: Which columns need indexing?
- **N+1 query risks**: Identify and mitigate
- **Schema optimization opportunities**: Any denormalization, composite indexes, or structural changes to improve performance?
- **Cost estimate**: Low/Medium/High DB load impact

### 5. Workstream Breakdown

Break implementation into parallelizable tasks.

**Task format**:
```
**Task ID**: T1
**Title**: [Action verb] [what] [where]
**Description**: [Detailed description of what needs to be done]
**Dependencies**: None | Requires T[X] completion
**Estimated Complexity**: Small/Medium/Large
**Files**: [List of files to create/modify]
**Verification**: [How to verify completion - tests, manual checks]
```

**Task sizing**:
- **Small**: 1-2 files, < 100 LOC, clear scope (e.g., add Zod schema, create repository)
- **Medium**: 3-5 files, 100-300 LOC, some complexity (e.g., new API endpoint + repository + tests)
- **Large**: 6+ files, 300+ LOC, significant complexity (e.g., new feature with DB migration + API + UI + tests)

**Dependency graph**:
- List tasks in execution order
- Mark which tasks can run in parallel
- **Format**: `[T1, T2, T3] → T4 → [T5, T6]` (T1-3 parallel, then T4, then T5-6 parallel)

**Example**:
```
**Task ID**: T1
**Title**: Create user profile settings repository
**Description**: Implement ProfileRepository with methods for updating user settings (industry, role, company_size)
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
  - src/lib/db/repositories/profile-repository.ts (create)
  - src/lib/db/repositories/__tests__/profile-repository.test.ts (create)
**Verification**: Unit tests pass, repository methods return expected types
```

### 6. Testing Strategy

#### Unit & Integration Tests (Jest)

Unit and integration test conventions are defined in `.claude/skills/shared/unit-integration-test-writing-reference.md`. Do NOT apply these patterns to E2E tests.

**Key points for planning:**
- **Coverage target**: >80% on new code
- **Unit tests**: One module in isolation, mock all deps, co-located `__tests__/` dirs
- **Integration tests**: 2-5 interacting modules forming a feature flow, mock only external boundaries (DB, APIs, email), located in `src/integration/`
- **Decision framework**: Before planning any test, consider: Is it needed? Should old tests be removed? Unit or integration? What's the minimal set?
- **Pruning**: When modifying existing test files, remove tests that only assert CSS classes, render-without-crash, or duplicate other tests
- **Integration tests must NOT involve UI elements** — test through service/repository/API function calls only
- **Mock infrastructure**: Use shared factories from `src/test-utils/` (see reference doc for APIs)

**When to plan integration tests:**
- Feature involves 2+ modules interacting (e.g., service → repository → response formatting)
- Cross-module error propagation needs verification
- Feature has a critical path that spans multiple layers

**When unit tests are sufficient:**
- Single module with clear inputs/outputs
- Pure functions, Zod schemas, utility helpers
- UI components (test behavior, not styling)

#### E2E Tests (Playwright — REQUIRED)

**⚠️ CRITICAL: All E2E tests MUST be written using the `/write-e2e` skill.**

The `write-e2e` skill enforces:
- Coverage check against `docs/design/ux/user-flow-map.md` before writing any test
- User type coverage (anonymous / free tier / paid tier) for every flow
- Gold standard wait patterns (no `networkidle`, no `waitForTimeout`)
- Real integration discipline — no mocking 3rd-party services

**When planning E2E test tasks, always specify:**
```
E2E Test Task — invoke /write-e2e skill
Description: [Feature/flow being tested]
The write-e2e skill will: check flow coverage, enforce user type matrix, apply gold standard patterns
```

**Anti-mocking principle (ENFORCED):**
- E2E tests must use real service integrations — not mocks
- Clerk: real dev instance via `@clerk/testing`
- Stripe: sandbox keys + signed webhook simulation (real handler runs)
- PostHog: `playwright-posthog` real network interception
- Sentry: disabled entirely in test env (`CI_E2E=true`)
- Inngest: `inngest-cli dev` server with HTTP trigger
- New 3rd-party service: Foundation Task required BEFORE writing any tests

**For new 3rd-party services in the plan**, include a Foundation Task:
```
Task ID: F-[ServiceName]
Description: Establish [ServiceName] real test environment (sandbox/dev instance/test project)
Must complete BEFORE any E2E tests use [ServiceName]
```

**Gold standard pattern (enforced by write-e2e):**
```typescript
import { waitForComponentLoad } from "./helpers/wait";

test("user can create watch [F4]", async ({ page, authenticatedUser }) => {
  // Flow: F4 — Watches → Create Watch → Fill form → Success → Back to Watches
  await page.goto("/trackers");
  await waitForComponentLoad(page, "trackers"); // ✅ REQUIRED — explicit state wait

  await page.getByTestId("create-watch-button").click();
  await waitForComponentLoad(page, "watch-form");

  await page.fill('[data-testid="watch-name-input"]', "My Watch");
  await page.getByTestId("submit-button").click();

  await waitForComponentLoad(page, "trackers");
  await expect(page.getByTestId("watch-card-my-watch")).toBeVisible();
});
```

**Component `data-testid` requirements** (all 3 states required):
- `{componentname}-loading` — Loading state
- `{componentname}-loaded` — Loaded state
- `{componentname}-error` — Error state

**References:** `e2e/README.md`, `docs/technical/E2E_TESTING.md`, `.claude/skills/shared/e2e-testing-reference.md`

#### Test Data
- **Fixtures**: What test data is needed (users, trackers, digests)?
- **External services**: Use real test environments (Clerk dev, Stripe sandbox, PostHog test project) — never mocks
- **Cleanup**: How to clean up test data after tests run (Clerk user deletion + Supabase cleanup)

### 7. Migration & Rollout Plan

#### Database Migrations
- **Order**: Sequence of migrations (add columns before constraints, etc.)
- **Rollback**: How to reverse each migration
- **Data migration**: If existing data needs transformation
- **Zero-downtime**: If production is affected, ensure backward compatibility

#### Feature Flags (if needed)
- **When to use**: Phased rollout, A/B testing, kill switch
- **Implementation**: Environment variable or feature flag service

#### Breaking Changes
- **API changes**: Any endpoints that change schema?
- **Schema changes**: Any columns/tables being removed?
- **Mitigation**: Deprecation period, backward compatibility layer

#### Deployment Steps
- **Sequence**: DB migrations → API deployment → UI deployment
- **Verification**: Health checks, smoke tests
- **Rollback plan**: How to revert if deployment fails

### 8. Risk Assessment

#### Technical Risks
- **Performance**: Will this feature cause performance issues? (DB load, API latency, render time)
- **Complexity**: Is the implementation too complex? Can it be simplified?
- **Integration**: Does this depend on external services? What if they fail?
- **Security**: Any new attack surfaces introduced?

#### Mitigation Strategies
- **Performance**: Load testing, caching, pagination, lazy loading
- **Complexity**: Prototyping, code review, pair programming
- **Integration**: Circuit breakers, retries, fallbacks, graceful degradation
- **Security**: Input validation, rate limiting, audit logging

### 9. Verification Checklist

Concrete criteria for "done":

**Code Quality**
- [ ] All tasks completed and merged
- [ ] Code follows repository pattern for data access
- [ ] Services use actor pattern for authorization context
- [ ] No hard-coded provider dependencies in business logic
- [ ] TypeScript strict mode passes (no `any` types)
- [ ] ESLint passes with no warnings

**Testing**
- [ ] Unit test coverage >80% on new code
- [ ] E2E tests cover critical user flows (using gold standard pattern)
- [ ] All tests passing locally and in CI
- [ ] Test data cleanup working correctly

**Database**
- [ ] Migrations tested (up + down)
- [ ] Indexes created for new query patterns
- [ ] No N+1 query issues
- [ ] Foreign key constraints enforced

**Security**
- [ ] No new security vulnerabilities introduced
- [ ] Input validation on all user inputs (Zod schemas)
- [ ] Authorization checks on all API routes
- [ ] No exposed secrets or API keys

**Performance**
- [ ] Performance benchmarks met (if applicable)
- [ ] No memory leaks
- [ ] Caching strategy implemented correctly
- [ ] Database query performance acceptable (<100ms for common queries)

**Documentation**
- [ ] Code comments for complex logic
- [ ] API documentation updated (if applicable)
- [ ] README updated (if applicable)

---

## Saving Engineering Plans

**Do NOT save the plan automatically.** Only save when the user explicitly approves.

**Wait for explicit approval signals:**
- "I approve"
- "Save this"
- "Save it"
- "This looks good, save to file"
- Or any clear approval statement

**When user approves, save automatically:**

1. **Generate filename:**
   - Format: `{feature-name}-implementation-plan.md`
   - Use descriptive but concise name (2-5 words max)
   - Use kebab-case
   - Example: `settings-page-implementation-plan.md`, `tracker-flow-implementation-plan.md`, `onboarding-implementation-plan.md`
   - Save to: `docs/technical/implementation/{filename}`

2. **Check for collisions:**
   - Use Glob tool to check if `docs/technical/implementation/{filename}` already exists
   - If file exists: Ask user "File `{filename}` already exists. What filename would you like to use instead?"
   - If no collision: Proceed to save directly (do NOT ask for confirmation)

3. **Save the file:**
   - Use Write tool to save the complete engineering plan
   - Include all 9 sections with full content
   - Confirm to user: "✅ Saved implementation plan to `docs/technical/implementation/{filename}`"

**During iteration (before approval):**
- Answer questions about the plan
- Revise specific sections when requested
- Explain technical decisions
- Do NOT offer to save or ask about saving
