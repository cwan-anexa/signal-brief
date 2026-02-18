# E2E Test Suite Refactor — Engineering Plan

## Context

The current E2E test suite (28 files, ~250 tests, ~11,652 lines) is bloated, partially broken, and not aligned with actual user flows. The Clerk auth migration was left incomplete — meaning the `authenticatedUser` fixture is broken and 3 test files are permanently skipped. Many tests were written for feature-specific behavior rather than user journeys, causing an unmaintainable backlog of low-signal tests.

The goal is to rebuild the E2E foundation from the ground up using real test environments (no mocking), then aggressively trim the test suite to only what maps to documented user flows in `docs/design/ux/user-flow-map.md`.

**Phased delivery:**
- **Phase 1**: Fix the foundation — real 3rd-party integrations, Clerk auth, eliminate flaky patterns
- **Phase 2**: Aggressive audit — delete all tests not mapping to user-flow-map.md flows
- **Phase 3**: New user-flow tests — build a clean, lean set covering all E1–E20 flows

---

## 1. Implementation Overview

**What's being built:**
A rebuilt E2E test infrastructure that uses real test environments for all 3rd-party services, followed by a full audit to replace 28 ad-hoc spec files with a focused set of user-flow tests.

**Key technical challenges:**
- Clerk `authenticatedUser` fixture is completely broken → must implement `@clerk/testing`
- Stripe subscription testing currently uses manual webhook simulation → upgrade to Stripe Test Clocks for lifecycle accuracy
- PostHog uses a client-side script mock → replace with `playwright-posthog` network interception against a real test project
- Sentry has no E2E test isolation → disable entirely in E2E (3-line change; Sentry doesn't need E2E testing)
- Inngest jobs are not tested at all → add `inngest-cli dev` server integration
- 8 known flaky patterns across helpers (`waitForLoadState("networkidle")`, arbitrary timeouts)

**Dependencies on existing systems:**
- [e2e/fixtures/index.ts](../../e2e/fixtures/index.ts) — fixture definitions to be rewritten
- [e2e/helpers/auth.ts](../../e2e/helpers/auth.ts) — Clerk migration incomplete, to be replaced
- [e2e/helpers/stripe.ts](../../e2e/helpers/stripe.ts) — upgrade with Test Clocks support
- [e2e/helpers/wait.ts](../../e2e/helpers/wait.ts) — keep, but enforce in all tests
- [playwright.config.ts](../../playwright.config.ts) — add globalSetup for Clerk + Inngest
- [e2e/global-teardown.ts](../../e2e/global-teardown.ts) — extend for Clerk user deletion via Backend API

**Reference flows:** [docs/design/ux/user-flow-map.md](../../../design/ux/user-flow-map.md) — the canonical source for which E2E scenarios to keep

---

## 2. Architecture: Third-Party Test Environments

### 2.1 Clerk Authentication — Real Test Environment

**Approach:** `@clerk/testing` package with a dedicated Clerk development instance

**How it works:**
1. `clerkSetup()` in `globalSetup` obtains a Testing Token from Clerk API
2. Each test calls `clerk.signIn({ username, password })` — real sign-in, bot detection bypassed via token
3. Test users created/deleted via Clerk Backend API (`clerkClient.users.createUser()` / `deleteUser()`)
4. Tests run in a **separate Clerk dev instance** (isolated from production, capped at 500 users)

**Sources:**
- https://clerk.com/docs/guides/development/testing/playwright/overview
- https://www.npmjs.com/package/@clerk/testing

**New env vars needed:**
```
CLERK_TESTING_TOKEN=<from clerk dashboard>
E2E_CLERK_INSTANCE_URL=https://<test-instance>.clerk.accounts.dev
```

**Pattern for fixtures:**
```typescript
// e2e/fixtures/auth.ts
import { clerk, clerkSetup } from "@clerk/testing/playwright";

export async function createTestUser() {
  const user = await clerkClient.users.createUser({
    emailAddress: [`test+${Date.now()}@test.com`],
    password: "TestPassword123!",
  });
  return { id: user.id, email: user.emailAddresses[0].emailAddress };
}

export async function loginViaClerk(page: Page, email: string, password: string) {
  await clerkSetup({ publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY });
  await clerk.signIn({ page, signInParams: { strategy: "password", identifier: email, password } });
}

export async function deleteTestUser(clerkUserId: string) {
  await clerkClient.users.deleteUser(clerkUserId);
}
```

---

### 2.2 Stripe Payments — Real Test Environment

**Approach:** Stripe Sandbox keys (`sk_test_xxx`) + Stripe Test Clocks for subscription lifecycle

**What changes:**
- Current webhook simulation still valid (and fast) — keep for simple tier changes
- Add Test Clocks for subscription lifecycle scenarios (upgrade → invoice → cancellation)

**Sources:**
- https://docs.stripe.com/billing/testing/test-clocks
- https://docs.stripe.com/sandboxes

**Test Clock pattern (new helper method to add to `e2e/helpers/stripe.ts`):**
```typescript
export async function createTestClock(stripe: Stripe, label: string) {
  return await stripe.testHelpers.testClocks.create({
    frozen_time: Math.floor(Date.now() / 1000),
    name: label,
  });
}

export async function advanceTestClock(stripe: Stripe, clockId: string, targetTime: number) {
  await stripe.testHelpers.testClocks.advance(clockId, { frozen_time: targetTime });
  // Poll until clock reaches target (Stripe processes async)
  await waitForClockAdvance(stripe, clockId, targetTime);
}
```

**Existing webhook simulation:** Keep `simulateCheckoutCompleted()` and `simulateSubscriptionDeleted()` — they remain the fast path for tier-change tests. Test Clocks are only needed for billing lifecycle edge cases.

---

### 2.3 PostHog Analytics — Real Test Project

**Approach:** Replace client-side mock script with `playwright-posthog` network interception against a dedicated PostHog test project

**Sources:**
- https://github.com/sampennington/playwright-posthog
- PostHog Environments (Feb 2025): separate environment within same project

**Why replace the current mock:**
- Current: `addInitScript` replaces `window.posthog` before page load (prevents real code paths from running)
- Better: `playwright-posthog` intercepts the real PostHog HTTP requests — code paths execute, network call is captured locally

**New config (required by playwright-posthog):**
```typescript
// In PostHog initialization for test environment
posthog.init(key, {
  opt_out_useragent_filter: true,  // Disable bot detection
  request_batching: false,          // Send events immediately (no batching)
});
```

**Updated fixture:**
```typescript
// e2e/fixtures/posthog.ts - replace current mock with interception
import { PostHog } from "playwright-posthog";

export const posthogFixture = base.extend<{ posthog: PostHog }>({
  posthog: async ({ page }, use) => {
    const posthog = new PostHog(page);
    await posthog.start();
    await use(posthog);
    await posthog.stop();
  },
});
```

**New env var needed:**
```
NEXT_PUBLIC_POSTHOG_TEST_KEY=<test project key>
POSTHOG_TEST_HOST=https://us.i.posthog.com
```

---

### 2.4 Sentry Error Tracking — Disabled in Test Environment

**Approach:** Disable Sentry entirely during E2E test runs

**Why not a test DSN or Sentry Testkit:**
- A "test DSN" just points to a different Sentry project in your account — still real network calls to Sentry, still external service dependency during tests
- Sentry Testkit intercepts events before they hit the network (useful for unit tests asserting "did we capture X error") — but E2E tests don't need to assert on Sentry internals
- E2E tests cover user flows, not error capture infrastructure. Sentry working correctly is Sentry's concern.

**Implementation (3-line change):**
```typescript
// sentry.client.config.ts
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: process.env.NODE_ENV !== "test" && !process.env.CI_E2E,
});

// sentry.server.config.ts — same change
```

**No new env vars needed.** Set `CI_E2E=true` in the E2E test runner environment.

**If you ever want to assert "app calls Sentry when X happens":** That belongs in a unit test using `sentry-testkit`, not E2E.

---

### 2.5 Inngest Background Jobs — Dev Server

**Approach:** Run `inngest-cli dev` as a global setup step; trigger and verify jobs via HTTP API

**Sources:**
- https://www.inngest.com/docs/dev-server
- https://www.inngest.com/docs/local-development

**Integration in `playwright.config.ts`:**
```typescript
globalSetup: "./e2e/global-setup.ts",  // New file
```

```typescript
// e2e/global-setup.ts
export default async function globalSetup() {
  await clerkSetup({ publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY });
  // Inngest dev server started separately via process.env check
  // Tests check INNGEST_DEV_URL env var to trigger events
}
```

**Job triggering in tests:**
```typescript
// e2e/helpers/inngest.ts (new file)
export async function triggerInngestEvent(eventName: string, data: Record<string, unknown>) {
  const devUrl = process.env.INNGEST_DEV_URL ?? "http://localhost:8288";
  await fetch(`${devUrl}/e/${process.env.INNGEST_EVENT_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: eventName, data }),
  });
}
```

---

## 3. Code Reuse Analysis

**Keep (with fixes):**
- [e2e/helpers/wait.ts](../../e2e/helpers/wait.ts) — gold standard, keep as-is
- [e2e/helpers/database.ts](../../e2e/helpers/database.ts) — comprehensive, keep as-is
- [e2e/helpers/stripe.ts](../../e2e/helpers/stripe.ts) — keep webhook simulation, add Test Clocks
- [e2e/global-teardown.ts](../../e2e/global-teardown.ts) — extend for Clerk user deletion

**Replace:**
- [e2e/helpers/auth.ts](../../e2e/helpers/auth.ts) — rewrite for `@clerk/testing`
- [e2e/fixtures/posthog.ts](../../e2e/fixtures/posthog.ts) — replace mock with network interception
- [e2e/fixtures/index.ts](../../e2e/fixtures/index.ts) — update `authenticatedUser` fixture

**New files:**
- `e2e/global-setup.ts` — Clerk setup + env validation
- `e2e/helpers/inngest.ts` — Inngest dev server trigger helper

**Test files — what to delete vs. keep (Phase 2 audit):**

| File | Decision | Reason |
|------|----------|--------|
| `theme-switching.spec.ts` | **DELETE** | Not a user flow; UI preference, no business logic |
| `marketing-pages.spec.ts` | **DELETE** | Static content, not in user-flow-map.md |
| `contact.spec.ts` | **DELETE** | No user flow coverage |
| `auth-smoke.spec.ts` | **DELETE** | Merge into auth.spec.ts |
| `enriched-watch-integration.spec.ts` | **DELETE** | Overlaps with trackers + digest specs |
| `curated-tracker-qa.spec.ts` | **DELETE** | Intelligence Assist coverage moved to development-detail.spec.ts |
| `settings-email.spec.ts` | **DELETE** | Settings email is a config page, not a user flow |
| `auth.spec.ts` | **REWRITE** | Maps to E1, E2 flows; needs Clerk testing |
| `user-journey.spec.ts` | **REWRITE** | Maps to E1, E3; merge with auth.spec.ts |
| `onboarding.spec.ts` | **TRIM** | Keep E1 (signup+onboarding), E11 (escape to explore), E18 (inspiration card) |
| `smoke.spec.ts` | **FIX** | Fix networkidle, keep as sanity check |
| `landing-page.spec.ts` | **TRIM** | Keep only CTA navigation assertions (A1-A5) |
| `trackers.spec.ts` | **MERGE** | Merge with trackers-page.spec.ts → single file |
| `trackers-page.spec.ts` | **MERGE** | Merge with trackers.spec.ts |
| `tracker-create.spec.ts` | **TRIM** | Reduce to F4, F5 flows only |
| `watch-editing.spec.ts` | **TRIM** | Reduce to F15 only |
| `stripe-integration.spec.ts` | **KEEP** | Maps to E6 (manual gen), P3 (deep research upgrade path) |
| `tracker-limits.spec.ts` | **TRIM** | Keep only P2 (cadence picker), free/paid gating |
| `explore.spec.ts` | **TRIM** | Keep E4, F3, A6, A7 |
| `follow-unfollow.spec.ts` | **TRIM** | Keep E4, E20 |
| `clone-tracker.spec.ts` | **TRIM** | Keep clone flow from F3 |
| `curated-watches.spec.ts` | **TRIM** | Keep E4, F3 from explore → follow path |
| `curated-tracker-detail.spec.ts` | **TRIM** | Keep F10 |
| `digest-page.spec.ts` | **TRIM** | Keep E3, F2, F8 |
| `development-detail.spec.ts` | **TRIM** | Keep E3 signal drill-down, E12, E14, E16 |
| `share-page.spec.ts` | **TRIM** | Keep E9, E10, E16, E17 |
| `share-curated-tracker.spec.ts` | **TRIM** | Keep F8 brief sharing only |
| `automation-slots.spec.ts` | **TRIM** | Keep P1, P2 |

**Target after audit:** ~10-12 files, ~80-100 tests

---

## 4. Database Performance Assessment

Not applicable — this plan does not touch the production database schema.

Test isolation is handled by:
- Clerk dev instance (separate user space)
- Stripe sandbox (separate payment environment)
- PostHog test project (separate analytics project)
- Sentry disabled (no external calls)
- Supabase: tests already use service-role client with per-test data cleanup via `db` fixture

---

## 5. Workstream Breakdown

### Phase 1: Foundation (All independent, can run in parallel)

---

**Task ID**: T1
**Title**: Implement Clerk auth via `@clerk/testing`
**Description**:
- Install `@clerk/testing` package
- Create `e2e/global-setup.ts` with `clerkSetup()` call
- Rewrite `e2e/helpers/auth.ts`: `createTestUser()` via Clerk Backend API, `loginViaClerk()` via `clerk.signIn()`, `deleteTestUser()` via `clerkClient.users.deleteUser()`
- Update `e2e/fixtures/index.ts` `authenticatedUser` fixture to use new auth helpers
- Update `e2e/global-teardown.ts` to delete Clerk users (not just DB entries)
- Update `playwright.config.ts` to reference `globalSetup`
- Add env vars: `CLERK_TESTING_TOKEN`, `E2E_CLERK_INSTANCE_URL`
- Re-enable skipped tests in `auth.spec.ts`, `auth-smoke.spec.ts`, `user-journey.spec.ts`
**Dependencies**: None
**Estimated Complexity**: Large
**Files**:
- `e2e/global-setup.ts` (create)
- `e2e/helpers/auth.ts` (rewrite)
- `e2e/fixtures/index.ts` (update)
- `e2e/global-teardown.ts` (extend)
- `playwright.config.ts` (update globalSetup ref)
- `.env.local.example` (add new vars)
- `e2e/README.md` (update Clerk migration status)
**Verification**: `auth.spec.ts`, `auth-smoke.spec.ts`, `user-journey.spec.ts` all pass; test users appear/disappear in Clerk dev dashboard per test run

---

**Task ID**: T2
**Title**: Eliminate all flaky waiting patterns in helpers
**Description**:
- Replace `waitForLoadState("networkidle")` in `smoke.spec.ts`, `stripe-integration.spec.ts` with `waitForComponentLoad()`
- Replace 15s arbitrary timeouts in `auth.ts` with proper `waitForNavigation()`
- Replace `waitForLoadState("networkidle")` in `stripe.ts` `fillStripeCheckout()` with component state wait
- Remove `waitForTimeout()` in `curated-tracker-detail.spec.ts`
- Audit all remaining spec files for any indirect observation patterns
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
- `e2e/helpers/auth.ts`
- `e2e/helpers/stripe.ts`
- `e2e/smoke.spec.ts`
- `e2e/stripe-integration.spec.ts`
- `e2e/curated-tracker-detail.spec.ts`
**Verification**: Zero `waitForLoadState`, `waitForTimeout`, or hardcoded timeout occurrences in e2e/ (grep check)

---

**Task ID**: T3
**Title**: Add Stripe Test Clocks support to stripe helpers
**Description**:
- Add `createTestClock()`, `advanceTestClock()`, `deleteTestClock()` helpers to `e2e/helpers/stripe.ts`
- Add `waitForClockAdvance()` polling helper
- Keep existing `simulateCheckoutCompleted()` and `simulateSubscriptionDeleted()` for fast tests
- Update `stripe-integration.spec.ts` subscription lifecycle tests to use Test Clocks for billing cycle scenarios
**Dependencies**: None
**Estimated Complexity**: Medium
**Files**:
- `e2e/helpers/stripe.ts` (extend)
- `e2e/stripe-integration.spec.ts` (update lifecycle tests)
**Verification**: Subscription lifecycle test (upgrade → invoice → cancellation) passes via Test Clock advancement

---

**Task ID**: T4
**Title**: Replace PostHog client mock with `playwright-posthog` network interception
**Description**:
- Install `playwright-posthog` package
- Create a PostHog test project (or environment) — document setup steps in README
- Add env vars `NEXT_PUBLIC_POSTHOG_TEST_KEY`, `POSTHOG_TEST_HOST`
- Update PostHog initialization to use test key in test environment (`NODE_ENV=test`)
- Update PostHog config to set `opt_out_useragent_filter: true`, `request_batching: false` in test
- Rewrite `e2e/fixtures/posthog.ts` to use `playwright-posthog` instead of `addInitScript` mock
- Update any tests using old `posthog.assertEvent()` API to new `playwright-posthog` API
**Dependencies**: None
**Estimated Complexity**: Medium
**Files**:
- `e2e/fixtures/posthog.ts` (rewrite)
- `e2e/helpers/posthog.ts` (update)
- `src/lib/analytics/posthog.ts` (add test env detection)
- `.env.local.example` (add new vars)
**Verification**: `follow-unfollow.spec.ts` analytics assertions pass using real PostHog network interception (no mock script)

---

**Task ID**: T5
**Title**: Disable Sentry during E2E test runs
**Description**:
- Add `enabled: process.env.NODE_ENV !== "test" && !process.env.CI_E2E` to `sentry.client.config.ts` and `sentry.server.config.ts`
- This prevents test errors from appearing in production Sentry and removes Sentry as a network dependency during tests
- No new env vars or projects needed
**Dependencies**: None
**Estimated Complexity**: Small (3-line change)
**Files**:
- `sentry.client.config.ts`
- `sentry.server.config.ts`
**Verification**: Run E2E suite with `CI_E2E=true`; confirm Sentry receives zero events from test run (check Sentry dashboard shows no spike during test execution)

---

**Task ID**: T6
**Title**: Add Inngest dev server helper for background job testing
**Description**:
- Create `e2e/helpers/inngest.ts` with `triggerInngestEvent()` and `waitForInngestJob()` helpers
- Add `INNGEST_DEV_URL` and `INNGEST_EVENT_KEY` to `.env.local.example`
- Update E2E README with Inngest dev server setup instructions (`inngest-cli dev`)
- Note: Inngest dev server must be started manually (like Supabase) before running E2E
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
- `e2e/helpers/inngest.ts` (create)
- `.env.local.example`
- `e2e/README.md`
**Verification**: Helper can trigger a test Inngest event and verify it completed via polling

---

### Phase 2: Audit & Trim (Requires Phase 1 complete for accurate test execution)

**Dependencies**: T1, T2

---

**Task ID**: T7
**Title**: Delete all non-user-flow test files
**Description**:
- Delete: `theme-switching.spec.ts`, `marketing-pages.spec.ts`, `contact.spec.ts`, `auth-smoke.spec.ts`, `enriched-watch-integration.spec.ts`, `curated-tracker-qa.spec.ts`, `settings-email.spec.ts`
- Merge: `trackers.spec.ts` + `trackers-page.spec.ts` → single `trackers.spec.ts`
- Merge: `user-journey.spec.ts` tests into `auth.spec.ts`
- Trim all remaining spec files to only tests that map to flows in `user-flow-map.md` (annotate each remaining test with flow ID: E1, F2, P3, etc.)
- For every trimmed test, add a comment: `// Flow: [ID] — [flow name]`
**Dependencies**: T1, T2
**Estimated Complexity**: Large
**Files**: All spec files in `e2e/`
**Verification**: Test count drops from ~250 to ~80-100. Every remaining test has a `// Flow:` annotation. No test files exist outside the approved list.

---

**Task ID**: T8
**Title**: Update global teardown for Clerk
**Description**:
- Extend `e2e/global-teardown.ts` to also query Clerk for test users and delete them
- Add fallback: if Clerk deletion fails, log warning (don't break teardown)
- Ensure teardown deletes both: Supabase profile + Clerk user (both directions)
**Dependencies**: T1
**Estimated Complexity**: Small
**Files**:
- `e2e/global-teardown.ts`
**Verification**: After test run, no orphaned test users in Clerk dev dashboard or Supabase

---

### Phase 3: User Flow Tests (Requires Phase 2 complete)

**Dependencies**: T7, T8

---

**Task ID**: T9
**Title**: Build anonymous user flow tests (A1–A9)
**Description**: Write new tests covering all anonymous flows from `user-flow-map.md` §2.1

| Flow | Test | Key assertions |
|------|------|----------------|
| A1 | Landing → Explore | CTA routes to /explore |
| A2 | Landing → Sign Up → Onboarding → Watches | Full signup + onboarding journey |
| A3 | Landing → Sign Up with description | URL param pre-fills watch form |
| A4 | Landing → Sign In → Watches | Returning user redirect |
| A5 | Landing → Explore → View Brief | Recipe card links to /explore/[id] |
| A6 | Explore → Brief → Signal → IA prompt → Signup overlay | Anonymous IA gate |
| A7 | Explore → Follow → Sign-In Redirect | Follow button redirects |
| A8 | Shared link → Signal Detail | 100% content visible, anon header |
| A9 | Shared link → Brief Page | Full brief visible, anon header |

**Note**: A2 requires Clerk (T1). All others are anonymous (no auth needed).
**Dependencies**: T7, T8
**Estimated Complexity**: Large
**Files**: `e2e/anonymous-flows.spec.ts` (new)
**Verification**: All A1–A9 flows pass; each annotated with flow ID

---

**Task ID**: T10
**Title**: Build free tier user flow tests (F1–F10)
**Description**: Write new tests covering all free tier flows from `user-flow-map.md` §2.2

| Flow | Test | Key assertions |
|------|------|----------------|
| F1 | Returning user → Watches | Auto-redirect from / |
| F2 | Watches → View Brief → Signal Detail | Full drill-down + Back to Brief |
| F3 | Watches → Explore → Follow Curated | Follow + verify in Following shelf |
| F4 | Watches → Create Watch | Creation form → success |
| F5 | Watches → Generate Brief (manual) | Generate Now → brief appears |
| F6 | Signal → IA → Profile Collection | 3-dropdown form → response |
| F7 | Signal Detail → Share | Share button generates link |
| F8 | Brief → Share | Share brief generates link |
| F9 | Onboarding → Escape to Explore | "Browse watches first" → /explore |
| F10 | Explore → View Brief → Signal Detail | Curated path |

**Dependencies**: T7, T8
**Estimated Complexity**: Large
**Files**: `e2e/free-tier-flows.spec.ts` (new)
**Verification**: All F1–F10 flows pass; each annotated with flow ID

---

**Task ID**: T11
**Title**: Build paid tier user flow tests (P1–P3)
**Description**: Write new tests covering paid flows from `user-flow-map.md` §2.3

| Flow | Test | Key assertions |
|------|------|----------------|
| P1 | Automated Brief Delivery | Status line shows new signals (requires brief pre-seeded) |
| P2 | Create Watch with Cadence | Daily/Weekly not grayed out; cadence saved |
| P3 | Deep Research in Intelligence Assist | Instant → Deepen → Deep Research response |

**Requires Stripe upgrade** via `simulateCheckoutCompleted()` to Pro tier before paid assertions.
**Dependencies**: T7, T8
**Estimated Complexity**: Medium
**Files**: `e2e/paid-tier-flows.spec.ts` (new)
**Verification**: All P1–P3 flows pass; each annotated with flow ID

---

### Dependency Graph

```
[T1, T2, T3, T4, T5, T6] (parallel, Phase 1)
         ↓
      [T7, T8] (parallel, Phase 2)
         ↓
  [T9, T10, T11] (parallel, Phase 3)
```

---

## 6. Testing Strategy

### E2E Gold Standard (enforced across ALL tests)

```typescript
// EVERY page load must use:
await page.goto("/trackers");
await waitForComponentLoad(page, "trackers"); // ✅ REQUIRED

// NEVER use:
// await page.waitForLoadState("networkidle"); ❌
// await page.waitForTimeout(3000);           ❌
```

### data-testid Requirements

Every page tested must expose state testids:
```typescript
// Required for every tested component:
<div data-testid="trackers-loading">...</div>   // loading state
<div data-testid="trackers-loaded">...</div>    // loaded state
<div data-testid="trackers-error">...</div>     // error state
```

Before writing new user-flow tests (T9–T11), verify each tested page/component has these testids. If missing, add them as part of the test task.

### Test Tagging Convention

Every test must have a flow annotation:
```typescript
test("user can create tracker [F4]", async ({ page, authenticatedUser }) => {
  // ...
});
```

This enables filtering: `pnpm test:e2e --grep "F4"` to run only specific flow tests.

### Target Metrics After Refactor

| Metric | Before | Target |
|--------|--------|--------|
| Test files | 28 | ~12 |
| Total tests | ~250 | ~80-100 |
| Skipped tests | 3 files | 0 |
| Flaky patterns | 8 | 0 |
| Tests with flow annotation | 0% | 100% |
| Tests using gold standard wait | ~60% | 100% |

---

## 7. Migration & Rollout Plan

### Phase 1 PR (Foundation)
- Tasks T1–T6 can all be done in one PR
- CI gates: all existing non-skipped tests must still pass
- `pnpm test:e2e` must succeed with zero skipped, zero flaky (on 3 consecutive runs)
- New env vars documented and added to CI secrets

### Phase 2 PR (Audit & Trim)
- Tasks T7–T8
- PR reviewer checklist: every deleted test mapped to user-flow-map.md or documented as duplicate
- PR should show net reduction in test count
- All remaining tests must pass

### Phase 3 PR (User Flow Tests)
- Tasks T9–T11
- Three separate PRs (one per task group) or one combined PR
- New tests must achieve >95% pass rate across 5 CI runs before merge

### Breaking Changes
- None to production code
- `e2e/fixtures/posthog.ts` API changes will break existing PostHog assertions → update callsites in T4

---

## 8. Risk Assessment

### Technical Risks

| Risk | Severity | Mitigation |
|------|----------|-----------|
| Clerk dev instance rate limits (500 users) | Medium | Aggressive teardown; parallel tests share auth state via `storageState` |
| Stripe Test Clocks are async (polling required) | Medium | `waitForClockAdvance()` with 30s timeout; test retry config already in place |
| `playwright-posthog` not receiving events | Medium | Ensure `request_batching: false` set; test against known event (tracker_followed) |
| Inngest dev server not running | Low | Fail fast with descriptive error; document in README as prerequisite |
| Clerk `deleteUser()` failures leaving orphaned users | Low | `global-teardown.ts` catches and logs; manual cleanup procedure documented |
| Phase 2 deletes test that was catching real bugs | Medium | Git history preserved; 2-week review period before final deletion |

### Scope Risk
- Phase 3 new user-flow tests require verified `data-testid` presence on all pages → may reveal missing testids requiring component changes. These are small fixes but can be numerous.

---

## 9. Verification Checklist

### Phase 1 Complete When:
- [ ] `@clerk/testing` installed; `clerkSetup()` in globalSetup
- [ ] `createTestUser()` creates real Clerk users, confirmed in Clerk dashboard
- [ ] `loginViaClerk()` signs in without UI (programmatic via clerk.signIn)
- [ ] `deleteTestUser()` removes user from Clerk + Supabase
- [ ] `auth.spec.ts`, `auth-smoke.spec.ts`, `user-journey.spec.ts` re-enabled and passing
- [ ] Zero `waitForLoadState("networkidle")` or `waitForTimeout` in e2e/ (grep confirms)
- [ ] Stripe Test Clock helpers implemented and at least one lifecycle test uses them
- [ ] `playwright-posthog` installed; `follow-unfollow.spec.ts` analytics assertions pass via interception
- [ ] Sentry disabled in E2E: `sentry.client.config.ts` and `sentry.server.config.ts` have `enabled: !process.env.CI_E2E`
- [ ] `e2e/helpers/inngest.ts` created; dev server instructions in README
- [ ] `pnpm test:e2e` green on 3 consecutive CI runs with zero flaky tests

### Phase 2 Complete When:
- [ ] Deleted 7 test files (theme-switching, marketing-pages, contact, auth-smoke, enriched-watch-integration, curated-tracker-qa, settings-email)
- [ ] `trackers.spec.ts` and `trackers-page.spec.ts` merged
- [ ] Every remaining test has a `// Flow: [ID]` annotation
- [ ] Test count is ≤100
- [ ] `global-teardown.ts` handles Clerk user deletion
- [ ] `pnpm test:e2e` green with zero skipped tests

### Phase 3 Complete When:
- [ ] `anonymous-flows.spec.ts`: A1–A9 all passing
- [ ] `free-tier-flows.spec.ts`: F1–F10 all passing
- [ ] `paid-tier-flows.spec.ts`: P1–P3 all passing
- [ ] All new tests use gold standard wait helpers (no indirect observation)
- [ ] All new tests have `data-testid` state coverage in tested components
- [ ] `pnpm test:e2e` green with >95% pass rate across 5 CI runs

---

## Key File Reference

| File | Role | Phase |
|------|------|-------|
| `e2e/global-setup.ts` | New: Clerk setup + env validation | T1 |
| `e2e/helpers/auth.ts` | Rewrite: Clerk Backend API auth | T1 |
| `e2e/fixtures/index.ts` | Update: authenticatedUser fixture | T1 |
| `e2e/global-teardown.ts` | Extend: Clerk user deletion | T1, T8 |
| `e2e/helpers/stripe.ts` | Extend: Test Clocks support | T3 |
| `e2e/fixtures/posthog.ts` | Rewrite: network interception | T4 |
| `e2e/helpers/inngest.ts` | New: Inngest dev trigger helper | T6 |
| `playwright.config.ts` | Update: globalSetup reference | T1 |
| `e2e/anonymous-flows.spec.ts` | New: A1–A9 flows | T9 |
| `e2e/free-tier-flows.spec.ts` | New: F1–F10 flows | T10 |
| `e2e/paid-tier-flows.spec.ts` | New: P1–P3 flows | T11 |
