# E2E Testing Reference

## Purpose

This document defines the E2E testing standards for all skills that write or plan E2E tests (`write-e2e`, `eng-design-*`, `imp-with-plan`, `imp-from-description`).

**The cardinal rule: E2E tests exercise real integrations. Mocks belong in unit tests only.**

---

## 1. Anti-Mocking Discipline

### The Rule

E2E tests must test the full system stack as close to production as possible. The moment you mock a service in an E2E test, you stop testing integration and start testing an assumption. This is the root cause of E2E tests that pass in CI but miss real bugs.

**NEVER add mocks to E2E tests for 3rd-party services.**

Instead: establish the service in a **real test environment** (sandbox account, dev instance, test project) and interact with it directly or via network interception.

The only acceptable interception is **Playwright network-level** (intercepting real HTTP requests before they hit the wire) — this is fundamentally different from replacing `window.posthog` with a fake object that short-circuits the real code paths.

### The Distinction: Interception vs Mocking

| Approach | What it does | Acceptable? |
|----------|-------------|-------------|
| `playwright-posthog` network interception | Lets real PostHog code run, captures the real HTTP request | ✅ Yes — real code path executes |
| `addInitScript` replacing `window.posthog` | Replaces PostHog with fake object before page loads | ❌ No — real code path is bypassed |
| `page.route()` returning fake Stripe response | Pretends Stripe responded; Stripe code never ran | ❌ No — skips real integration |
| Webhook simulation via signed request | Real webhook handler executes with real validation | ✅ Yes — real handler runs |
| `@clerk/testing` real sign-in | Actual Clerk auth flow, just bot-detection bypassed | ✅ Yes — real auth runs |
| Mock `useAuth()` to return fake user | Business logic runs, but auth layer was skipped | ❌ No — auth bypass |

---

## 2. Established Service Foundations

These services have real test environment setups. Use the documented approach — do not improvise mocks.

### Clerk Authentication

**E2E Approach:** Real Clerk dev instance via `@clerk/testing`

```typescript
import { clerk, clerkSetup } from "@clerk/testing/playwright";

// Global setup (playwright.config.ts → globalSetup)
await clerkSetup({ publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY });

// Per-test sign-in (bypasses bot detection via testing token)
await clerk.signIn({ page, signInParams: { strategy: "password", identifier: email, password } });

// User creation/deletion via Clerk Backend API
const user = await clerkClient.users.createUser({ emailAddress: [...], password: "..." });
await clerkClient.users.deleteUser(user.id);
```

**Required env vars:** `CLERK_TESTING_TOKEN`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`

**Anti-patterns to avoid:**
- ❌ `page.route("**/api/auth/**", ...)` to fake auth responses
- ❌ Setting `authenticatedUser` fixture to skip the real login flow
- ❌ Injecting a fake Clerk session token via `localStorage`

---

### Stripe Payments

**E2E Approach:** Stripe Sandbox keys + signed webhook simulation for tier changes; Test Clocks for billing lifecycle

```typescript
// Fast path: webhook simulation (preferred for tier changes)
await stripeHelpers.simulateCheckoutCompleted(baseURL, userId, "pro");

// Wait for DB state to reflect the webhook
const profile = await db.waitForProfileState(
  userId,
  (p) => p.subscription_tier === "pro",
  { timeout: 5000 }
);

// Lifecycle tests only: Stripe Test Clocks
const clock = await stripe.testHelpers.testClocks.create({ frozen_time: now });
await stripe.testHelpers.testClocks.advance(clockId, { frozen_time: nextMonth });
```

**Why webhook simulation is acceptable:** The signed webhook request hits the real `/api/webhooks/stripe` handler — the full Stripe event parsing, signature validation, and DB update logic all execute. This is not a mock.

**Anti-patterns to avoid:**
- ❌ `page.route("**/api/webhooks/stripe", ...)` to fake the webhook delivery
- ❌ Calling Stripe API directly to update subscription state without exercising the webhook handler
- ❌ Manually setting `subscription_tier` in the DB without testing the webhook path

---

### PostHog Analytics

**E2E Approach:** `playwright-posthog` for real HTTP request interception against a PostHog test project

```typescript
import { PostHog } from "playwright-posthog";

// Fixture setup
const posthog = new PostHog(page);
await posthog.start();

// After test action
await posthog.assertEvent("tracker_followed", {
  tracker_id: expect.any(String),
  source: "explore_page",
});

await posthog.stop();
```

**Required env vars:** `NEXT_PUBLIC_POSTHOG_TEST_KEY`, `POSTHOG_TEST_HOST`

**Required PostHog config in test env** (allows real requests to be captured):
```typescript
posthog.init(key, {
  opt_out_useragent_filter: true,  // Disable bot detection
  request_batching: false,          // Send events immediately
});
```

**Anti-patterns to avoid:**
- ❌ `addInitScript` replacing `window.posthog` with a fake object
- ❌ Skipping analytics assertions entirely ("analytics doesn't matter in tests")

---

### Sentry Error Tracking

**E2E Approach:** Disabled entirely during E2E test runs via `CI_E2E=true` env var

```typescript
// sentry.client.config.ts and sentry.server.config.ts
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: process.env.NODE_ENV !== "test" && !process.env.CI_E2E,
});
```

**Why disabled (not mocked):** E2E tests cover user flows, not error capture infrastructure. Sentry working correctly is Sentry's concern. Disabling removes Sentry as a network dependency without pretending it works.

**Anti-patterns to avoid:**
- ❌ Using a "test DSN" (still real network calls to Sentry)
- ❌ Using Sentry Testkit in E2E tests (belongs in unit tests only)

---

### Inngest Background Jobs

**E2E Approach:** `inngest-cli dev` server started as a prerequisite; HTTP trigger via dev server API

```typescript
// e2e/helpers/inngest.ts
export async function triggerInngestEvent(eventName: string, data: Record<string, unknown>) {
  const devUrl = process.env.INNGEST_DEV_URL ?? "http://localhost:8288";
  await fetch(`${devUrl}/e/${process.env.INNGEST_EVENT_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: eventName, data }),
  });
}
```

**Required env vars:** `INNGEST_DEV_URL`, `INNGEST_EVENT_KEY`

**Anti-patterns to avoid:**
- ❌ Skipping background job tests entirely
- ❌ Directly calling job handler functions without exercising the Inngest event pipeline

---

## 3. Foundation Protocol for NEW 3rd-Party Services

When a new external service is introduced that needs E2E coverage, follow this protocol before writing any tests:

**Step 1 — Stop and document the foundation need:**
```
⚠️ New 3rd-party service detected: [ServiceName]

Before writing E2E tests for this service, a foundation must be established:
- What test environment exists? (sandbox, dev instance, test project?)
- What env vars are needed?
- What is the real-environment integration pattern?
- Is network interception needed or is a test instance sufficient?

This Foundation Task must be implemented BEFORE any E2E tests use this service.
```

**Step 2 — Output a Foundation Task** following the same format as engineering plan tasks:
```
**Task ID**: F-[ServiceName]
**Title**: Establish [ServiceName] E2E foundation
**Description**: Set up real test environment for [ServiceName]:
  - [Test account/sandbox/dev instance setup steps]
  - [Env vars to add to .env.local.example]
  - [Helper/fixture pattern to implement]
  - [README section to add]
**Dependencies**: None (must complete before any [ServiceName] E2E tests)
**Verification**: [ServiceName] test environment accessible, helper triggers real [ServiceName] call
```

**Step 3 — Write tests only after foundation is built.** Do not use a mock as a placeholder.

---

## 4. Gold Standard Wait Patterns

### Required Pattern (for ALL page loads)

```typescript
import { waitForComponentLoad } from "./helpers/wait";

// ✅ ALWAYS USE THIS
await page.goto("/trackers");
await waitForComponentLoad(page, "trackers");
```

`waitForComponentLoad` waits for `[data-testid="{name}-loading"]` to disappear and `[data-testid="{name}-loaded"]` to appear. This is deterministic — it waits for actual component state, not network timing.

### Wait Helper Reference

| Helper | Use case | Notes |
|--------|----------|-------|
| `waitForComponentLoad(page, name)` | Page/component loads | **Primary helper — use first** |
| `waitForDialog(page, "visible")` | Modal/dialog appears | For dialogs after button clicks |
| `waitForNavigation(page, urlPattern)` | URL change after action | Combines `waitForURL` + `networkidle` |
| `waitForApiResponse(page, urlPattern)` | Specific API call completes | Last resort; prefer component state |
| `waitForButtonState(btn, "enabled")` | Async button state changes | After operations that disable buttons |
| `waitForLocalStorage(page, key)` | Client state written | For preference/session storage |

### Forbidden Patterns

```typescript
// ❌ NEVER USE — causes flaky tests
await page.waitForTimeout(3000);
await page.waitForLoadState("networkidle");
await page.waitForLoadState("domcontentloaded");
```

These fail because they rely on network timing, which varies between machines, CI environments, and load conditions.

---

## 5. data-testid Conventions

### Required State Testids

Every component that is tested via E2E MUST expose exactly 3 state testids:

```typescript
// Format: {componentname}-{state}
// ALL THREE states required

export function TrackerList() {
  if (loading) return <div data-testid="trackers-loading">...</div>;
  if (error) return <div data-testid="trackers-error">...</div>;
  return <div data-testid="trackers-loaded">...</div>;
}
```

**Naming rules:**
- Lowercase only
- Hyphen-separated words
- No abbreviations (use `trackers`, not `trckrs`)
- Component name reflects what the component IS, not where it is (`tracker-form`, not `page-form`)
- States: exactly `loading`, `loaded`, `error` — no variations

**Interactive element testids** (for actions, not state):
```typescript
// Format: {action}-{element} or descriptive noun
<input data-testid="tracker-name-input" />
<button data-testid="create-tracker-button" />
<button data-testid="delete-confirm-button" />
```

---

## 6. Fixture Reference

All fixtures are defined in `e2e/fixtures/index.ts`. Import from there:

```typescript
import { test, expect } from "./fixtures";
```

| Fixture | When to use | What it provides |
|---------|------------|-----------------|
| `authenticatedUser` | Any test needing a logged-in user | `{ id, email, password }` — auto-cleanup on test end |
| `db` | Setting up test data or verifying DB state | All helpers from `e2e/helpers/database.ts` |
| `stripeHelpers` | Payment flow tests | `simulateCheckoutCompleted()`, webhook simulation |
| `posthog` | Analytics event assertions | `assertEvent()`, `getCapturedEvents()` |
| `baseURL` | Tests needing the app's base URL | String URL |

**Fixture usage pattern:**
```typescript
test("user can follow tracker [F3]", async ({ page, authenticatedUser, db, posthog }) => {
  // Setup: create curated tracker to follow
  const tracker = await db.createCuratedTracker({ title: "AI News" });

  await page.goto("/explore");
  await waitForComponentLoad(page, "explore");

  await page.getByTestId("follow-button").first().click();

  // Verify DB state
  const followed = await db.getFollowedTrackers(authenticatedUser.id);
  expect(followed).toContainEqual(expect.objectContaining({ id: tracker.id }));

  // Verify analytics
  await posthog.assertEvent("tracker_followed", { tracker_id: tracker.id });
});
```

---

## 7. User Type Coverage Matrix

Every E2E test must account for all 3 user types. For each test, explicitly document the coverage:

| User Type | Auth State | Tier | Key behaviors |
|-----------|-----------|------|---------------|
| **Anonymous** | Not signed in | N/A | CTAs redirect to `/sign-in`, content may be gated, share links show full content |
| **Free tier** | Signed in | Free | Core flows work, cadence picker grayed out, IA costs credits |
| **Paid tier** | Signed in | Pro+ | All features enabled, automated briefs, deep research |

**Coverage annotation** (add to test describe block):

```typescript
test.describe("Watch creation [F4]", () => {
  // Anonymous: N/A — protected route, redirected to /sign-in
  // Free tier: ✅ Can create watch, cadence picker disabled
  // Paid tier: ✅ Can create watch, cadence picker enabled

  test("free user can create watch [F4]", async ({ page, authenticatedUser }) => {
    // ...
  });

  test("paid user can create watch with cadence [P2]", async ({ page, authenticatedUser, stripeHelpers, baseURL }) => {
    await stripeHelpers.simulateCheckoutCompleted(baseURL, authenticatedUser.id, "pro");
    // ...
  });
});
```

**When a user type is N/A:** Document why (e.g., "Anonymous: N/A — protected route, redirect handled by auth.spec.ts").

---

## 8. Flow Coverage Decision Tree

Before writing any test, ask:

```
Does this change touch a user-facing interaction?
├─ NO → Not E2E worthy. Write unit tests instead.
│         (Examples: internal config, background job internals, utility functions)
│
└─ YES → Is it in user-flow-map.md (A1–A9, F1–F10, P1–P3)?
          ├─ YES → Does an existing test with // Flow: [ID] cover it?
          │         ├─ YES → Verify the existing test still passes. Update if needed.
          │         └─ NO → The existing test is missing coverage. Add it.
          │
          └─ NO → This is a NEW user flow.
                   1. Document the new flow
                   2. Prompt: "This flow isn't in user-flow-map.md — add it before writing tests"
                   3. Write tests for all 3 user types once flow is documented
```

---

## 9. Test Tagging Convention

### Test name format

```typescript
test("user can create watch [F4]", async (...) => { ... });
test("anonymous user sees signup overlay on IA click [A6]", async (...) => { ... });
test("paid user can select daily cadence [P2]", async (...) => { ... });
```

### Inline flow annotation

Add `// Flow: [ID]` as the first line inside every test:

```typescript
test("user can create watch [F4]", async ({ page, authenticatedUser }) => {
  // Flow: F4 — Watches → Create Watch → Fill form → Success → Back to Watches
  await page.goto("/trackers");
  // ...
});
```

### Running specific flows

```bash
pnpm test:e2e --grep "F4"   # Run all F4 tests
pnpm test:e2e --grep "A6"   # Run all A6 tests
pnpm test:e2e --grep "\[P"  # Run all paid tier tests
```

---

## 10. Common Anti-Patterns

### Waiting anti-patterns
```typescript
// ❌ Arbitrary timeout — will fail on slow CI
await page.waitForTimeout(3000);

// ❌ networkidle — unreliable, depends on all network to settle
await page.waitForLoadState("networkidle");

// ❌ Text content appearance — doesn't wait for data to load
await expect(page.getByText("Loading...")).not.toBeVisible();

// ✅ Correct — wait for explicit component state
await waitForComponentLoad(page, "trackers");
```

### Mocking anti-patterns
```typescript
// ❌ Replacing window.posthog — bypasses real code paths
await page.addInitScript(() => {
  window.posthog = { capture: () => {}, identify: () => {} };
});

// ❌ Faking auth state via localStorage
await page.evaluate(() => {
  localStorage.setItem("auth_token", "fake-token");
});

// ❌ Intercepting Stripe API to return fake response
await page.route("**/stripe.com/**", route => route.fulfill({ status: 200, body: "{}" }));

// ✅ Correct — use real Clerk auth
await clerk.signIn({ page, signInParams: { strategy: "password", ... } });

// ✅ Correct — use signed webhook simulation (real handler runs)
await stripeHelpers.simulateCheckoutCompleted(baseURL, userId, "pro");
```

### Coverage anti-patterns
```typescript
// ❌ Testing internal implementation details
test("digest repository returns correct SQL", async () => { ... });

// ❌ Testing non-user-facing behavior
test("cron job runs at 6am", async () => { ... });

// ✅ Correct — testing user-visible outcome of the cron job
test("status line shows new signals after cron generates brief [P1]", async () => { ... });
```

### New service anti-patterns
```typescript
// ❌ Using mock as placeholder for new service
// "We'll set up the real thing later" — this never happens
await page.route("**/api/new-service/**", route => route.fulfill({ ... }));

// ✅ Correct — stop, document foundation task, build it first
// Output Foundation Task F-[ServiceName] and don't write tests until it's built
```
