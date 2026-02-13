# E2E Testing Guide

Comprehensive guide for writing and running end-to-end tests in the News Aggregator project.

## Table of Contents

- [Overview](#overview)
- [Setup](#setup)
- [Running Tests](#running-tests)
- [Test Fixtures](#test-fixtures)
- [PostHog Analytics Testing](#posthog-analytics-testing)
- [Database Helpers](#database-helpers)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

## Overview

Our E2E tests use:
- **Playwright** - Modern, reliable browser automation
- **TypeScript** - Type-safe test code
- **Custom Fixtures** - Reusable test utilities (auth, database, analytics)
- **Supabase** - Real database integration for data verification

## Setup

### Prerequisites

1. Install dependencies:
```bash
pnpm install
pnpm exec playwright install
```

2. Configure environment:
```bash
cp .env.example .env.local
```

Required environment variables:
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# PostHog (optional - tests mock analytics)
NEXT_PUBLIC_POSTHOG_KEY=your_key
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
```

3. Start dev server:
```bash
pnpm dev
```

## Running Tests

### All Tests
```bash
pnpm test:e2e
```

### Specific Test File
```bash
pnpm playwright test e2e/follow-unfollow.spec.ts
```

### Single Test
```bash
pnpm playwright test e2e/follow-unfollow.spec.ts --grep "should follow tracker"
```

### Interactive Mode (UI)
```bash
pnpm playwright test --ui
```

### Debug Mode
```bash
pnpm playwright test --debug
```

### Run with Specific Browser
```bash
pnpm playwright test --project=chromium
pnpm playwright test --project=firefox
pnpm playwright test --project=webkit
```

## Test Fixtures

Custom fixtures provide reusable test utilities. Import from `./fixtures`:

```typescript
import { test, expect } from "./fixtures";

test("my test", async ({
  page,
  authenticatedUser,
  db,
  posthog,
  stripeHelpers,
  baseURL
}) => {
  // Test code here
});
```

### Available Fixtures

#### `authenticatedUser`
Automatically creates and authenticates a test user before each test.

```typescript
test("should access protected page", async ({ page, authenticatedUser }) => {
  // User is already logged in
  await page.goto("/trackers");

  // User data available
  console.log(authenticatedUser.email);
  console.log(authenticatedUser.id);
});
```

**Auto-cleanup:** User is deleted after test completes.

#### `db`
Database helper methods for test data setup and verification.

See [Database Helpers](#database-helpers) section below.

#### `posthog`
PostHog analytics mock with event capture and verification.

See [PostHog Analytics Testing](#posthog-analytics-testing) section below.

#### `stripeHelpers`
Stripe webhook simulation and subscription helpers.

```typescript
test("should handle subscription", async ({ stripeHelpers, db, authenticatedUser }) => {
  await stripeHelpers.simulateCheckoutCompleted(
    authenticatedUser.id,
    "starter"
  );

  const profile = await db.getProfile(authenticatedUser.id);
  expect(profile.subscription_tier).toBe("starter");
});
```

#### `baseURL`
Base URL for API calls (defaults to `http://localhost:3000`).

```typescript
test("should call API", async ({ page, baseURL }) => {
  const response = await page.request.get(`${baseURL}/api/health`);
  expect(response.ok()).toBeTruthy();
});
```

## PostHog Analytics Testing

### Overview

The PostHog fixture provides a mock that captures analytics events without sending them to the real PostHog service. This makes tests faster, more reliable, and isolated.

### Setup

The `posthog` fixture is automatically injected before page loads using Playwright's `addInitScript`. No manual setup required.

```typescript
test("should track event", async ({ page, posthog }) => {
  // PostHog mock is already active
  await page.goto("/explore");

  // Analytics events are captured automatically
});
```

### API Reference

#### `assertEvent(eventName, properties?)`

Asserts that an event was captured with matching properties.

```typescript
await posthog.assertEvent("tracker_followed", {
  tracker_id: "tracker-123",
  tracker_title: "AI News",
  category: "Technology",
  source: "detail_page",
});
```

**Throws** if:
- Event was not captured
- Properties don't match

**Property Matching:**
- Uses exact match for primitives (string, number, boolean)
- Supports `expect.any(Type)` matchers
- Only checks specified properties (allows extra properties)

#### `findEvent(eventName)`

Returns the first captured event with the given name, or `undefined`.

```typescript
const event = await posthog.findEvent("tracker_cloned");

if (event) {
  expect(event.properties.customized_title).toBe(true);
  expect(event.timestamp).toBeDefined();
}
```

#### `getCapturedEvents()`

Returns all captured events.

```typescript
const events = await posthog.getCapturedEvents();

// Verify multiple events
expect(events).toHaveLength(2);
expect(events.map(e => e.eventName)).toEqual([
  "explore_page_viewed",
  "tracker_followed"
]);
```

**Event Structure:**
```typescript
interface CapturedEvent {
  eventName: string;
  properties: Record<string, any>;
  timestamp: number;
}
```

#### `clearEvents()`

Clears all captured events (useful for testing sequences).

```typescript
test("should track events in sequence", async ({ page, posthog }) => {
  await page.goto("/explore");
  await posthog.assertEvent("explore_page_viewed");

  // Clear events for next action
  await posthog.clearEvents();

  await page.getByRole("button", { name: "Follow" }).click();
  await posthog.assertEvent("tracker_followed");

  // Only tracker_followed event should be present
  const events = await posthog.getCapturedEvents();
  expect(events).toHaveLength(1);
});
```

### Examples

#### Basic Event Verification

```typescript
test("should track share creation", async ({
  page,
  authenticatedUser,
  db,
  posthog
}) => {
  const { tracker, digest } = await db.createCuratedTracker({
    title: "Tech News",
    createDigest: true,
  });

  await page.goto(`/explore/${tracker.id}`);
  await page.getByRole("button", { name: "Share" }).click();

  // Wait for modal
  await expect(page.getByText("Share Link Created")).toBeVisible();

  // Verify analytics
  await posthog.assertEvent("share_created", {
    digest_id: digest.id,
    story_count: expect.any(Number),
  });

  // Verify share_token property exists
  const event = await posthog.findEvent("share_created");
  expect(event?.properties.share_token).toBeTruthy();
});
```

#### Multiple Events

```typescript
test("should track page navigation flow", async ({ page, posthog }) => {
  // Navigate through multiple pages
  await page.goto("/explore");
  await page.getByText("AI News").click();
  await page.getByRole("button", { name: "Follow" }).click();

  // Verify all events captured
  const events = await posthog.getCapturedEvents();

  expect(events.map(e => e.eventName)).toEqual([
    "explore_page_viewed",
    "tracker_detail_viewed",
    "tracker_followed",
  ]);
});
```

#### Event Properties with Matchers

```typescript
test("should track clone with metadata", async ({ page, posthog }) => {
  // ... clone action ...

  await posthog.assertEvent("tracker_cloned", {
    tracker_id: expect.any(String),
    tracker_title: "AI Industry Tracker",
    category: "Technology",
    customized_title: false,
    customized_topics: false,
    is_replacement: false,
    story_count: expect.any(Number),
    timestamp: expect.any(Number),
  });
});
```

### Best Practices

#### DO:

✅ **Use `posthog` fixture for all analytics tests**
```typescript
test("my test", async ({ page, posthog }) => {
  // posthog is automatically available
});
```

✅ **Verify critical events are tracked**
```typescript
await posthog.assertEvent("purchase_completed", {
  amount: 29.99,
  tier: "starter",
});
```

✅ **Use `expect.any()` for dynamic values**
```typescript
await posthog.assertEvent("digest_generated", {
  digest_id: expect.any(String),
  timestamp: expect.any(Number),
});
```

✅ **Test event properties, not just event names**
```typescript
// Good - verifies event data quality
await posthog.assertEvent("tracker_followed", {
  tracker_id: tracker.id,
  source: "detail_page",
});

// Bad - only checks event fired
const event = await posthog.findEvent("tracker_followed");
expect(event).toBeTruthy();
```

#### DON'T:

❌ **Don't use manual PostHog mocks**
```typescript
// Bad - duplicates fixture logic
await page.addInitScript(() => {
  window.posthog = { capture: () => {} };
});

// Good - use fixture
test("my test", async ({ posthog }) => { ... });
```

❌ **Don't wait for analytics with `waitForTimeout`**
```typescript
// Bad - flaky and slow
await page.waitForTimeout(2000);
const events = await posthog.getCapturedEvents();

// Good - events captured synchronously
await posthog.assertEvent("event_name");
```

❌ **Don't intercept PostHog network requests**
```typescript
// Bad - unnecessary complexity
await page.route("**/posthog/**", route => {
  // capture logic...
});

// Good - fixture handles this
await posthog.assertEvent("event_name");
```

❌ **Don't check only that event exists**
```typescript
// Bad - incomplete verification
const event = await posthog.findEvent("tracker_cloned");
expect(event).toBeDefined();

// Good - verify event properties
await posthog.assertEvent("tracker_cloned", {
  tracker_id: tracker.id,
  customized_title: true,
});
```

## Database Helpers

The `db` fixture provides methods for test data setup and verification.

### Creating Test Data

#### Create Curated Tracker
```typescript
const { tracker, digest } = await db.createCuratedTracker({
  title: "AI Industry News",
  description: "Latest AI developments",
  settings: { topics: ["AI", "Machine Learning"] },
  template_type: "tech_news",
  template_category: "Technology",
  is_featured: true,
  createDigest: true, // Optional: creates a digest
});
```

#### Create User Tracker
```typescript
const tracker = await db.createTracker(authenticatedUser.id, {
  title: "My Custom Tracker",
  settings: { topics: ["Custom Topic"] },
  template_type: "general_news",
});
```

#### Bulk Create Trackers
```typescript
// Create 5 trackers for testing tier limits
await db.createTrackersBulk(authenticatedUser.id, 5, {
  titlePrefix: "Test Tracker",
  template_type: "general_news",
});
```

### User Subscriptions

#### Follow Tracker
```typescript
await db.followTracker(authenticatedUser.id, tracker.id);
```

#### Unfollow Tracker
```typescript
await db.unfollowTracker(authenticatedUser.id, tracker.id);
```

#### Get Subscription
```typescript
const subscription = await db.getSubscription(
  authenticatedUser.id,
  tracker.id
);

if (subscription) {
  expect(subscription.user_id).toBe(authenticatedUser.id);
}
```

### Queries

#### Get User Trackers
```typescript
const trackers = await db.getTrackers(authenticatedUser.id);
expect(trackers).toHaveLength(3);
```

#### Get User Profile
```typescript
const profile = await db.getProfile(authenticatedUser.id);
expect(profile.subscription_tier).toBe("starter");
```

#### Update Profile
```typescript
await db.updateProfile(authenticatedUser.id, {
  subscription_tier: "pro",
  email_delivery_enabled: true,
});
```

### Cleanup

#### Delete Tracker
```typescript
// Auto-cleans related data (digests, subscriptions, etc.)
await db.deleteTracker(tracker.id);
```

**Note:** Always clean up test data in `finally` blocks or after test assertions to prevent database pollution.

## Best Practices

### 🎯 GOLD STANDARD: Explicit Component State Waiting (REQUIRED FIRST)

**ALL E2E tests MUST use explicit component state identification via `data-testid` attributes. This is the ONLY reliable way to write deterministic, non-flaky tests.**

#### ⚠️ Why Indirect Observation is FLAKY (NEVER USE)

**❌ FLAKY - Network-based waiting:**
```typescript
// FLAKY - Network timing varies, doesn't guarantee component is ready
await page.goto("/trackers");
await page.waitForLoadState("networkidle");  // ❌ UNRELIABLE
await page.waitForLoadState("domcontentloaded"); // ❌ UNRELIABLE
```

**❌ FLAKY - Arbitrary timeouts:**
```typescript
// FLAKY - Arbitrary wait times break when app slows down
await page.waitForTimeout(3000); // ❌ NEVER USE
await expect(element).toBeVisible({ timeout: 5000 }); // ❌ FLAKY
```

**Why are these flaky?**
- Network timing varies between runs (local vs CI, fast vs slow connections)
- DOM elements can exist before data is loaded (shows empty state)
- Arbitrary timeouts are either too short (failures) or too long (slow tests)
- Component rendering is async - wait for ACTUAL STATE, not indirect signals

#### ✅ GOLD STANDARD - Direct Component State Observation

**Step 1: Add `data-testid` to your component:**

```typescript
// Component: TrackersContent.tsx
export function TrackersContent() {
  if (loading) return <div data-testid="trackers-loading">Loading...</div>;
  if (error) return <div data-testid="trackers-error">Error occurred</div>;
  return <div data-testid="trackers-loaded">{content}</div>;
}
```

**Step 2: Use wait helper in test:**

```typescript
// Test: trackers.spec.ts
import { waitForComponentLoad } from "./helpers/wait";

await page.goto("/trackers");
await waitForComponentLoad(page, "trackers"); // ✅ Waits for ACTUAL loaded state
```

**Benefits:**
- ✅ Deterministic - same result every time, local and CI
- ✅ Fast - waits exactly as long as needed, no more
- ✅ Self-documenting - test explicitly shows what state it's waiting for
- ✅ Clear failures - "waiting for trackers-loaded" vs "timeout 5000ms"

**Naming Convention (STRICT):** `{componentname}-{state}`
- States: `loading`, `loaded`, `error`
- Lowercase, hyphen-separated
- Examples: `trackers-loaded`, `login-form-loaded`, `signup-form-error`

**See `e2e/README.md` for complete wait helper API and examples.**

### Test Structure

#### 1. Setup → Action → Assert → Cleanup

```typescript
test("should follow tracker", async ({ page, authenticatedUser, db }) => {
  // Setup: Create test data
  const { tracker } = await db.createCuratedTracker({
    title: "Test Tracker",
    createDigest: true,
  });

  // Action: Perform user action
  await page.goto(`/explore/${tracker.id}`);
  await page.getByRole("button", { name: "Follow" }).click();

  // Assert: Verify results
  await expect(
    page.getByRole("button", { name: "Following" })
  ).toBeVisible();

  const subscription = await db.getSubscription(
    authenticatedUser.id,
    tracker.id
  );
  expect(subscription).not.toBeNull();

  // Cleanup: Delete test data
  await db.deleteTracker(tracker.id);
});
```

#### 2. Use `try/finally` for cleanup

```typescript
test("my test", async ({ db }) => {
  const { tracker } = await db.createCuratedTracker({ ... });

  try {
    // Test code
  } finally {
    // Cleanup always runs, even if test fails
    await db.deleteTracker(tracker.id);
  }
});
```

### Waiting for Operations (Use Gold Standard First)

**PRIMARY PATTERN - Use for ALL page loads:**

```typescript
import { waitForComponentLoad } from "./helpers/wait";

await page.goto("/trackers");
await waitForComponentLoad(page, "trackers"); // ✅ GOLD STANDARD
```

**SECONDARY PATTERNS - Only when component loading isn't applicable:**

#### ✅ DO: Wait for dialog state changes

```typescript
import { waitForDialog } from "./helpers/wait";

await button.click();
await waitForDialog(page, "visible"); // ✅ Direct state observation
```

#### ✅ DO: Wait for API responses (rare - last resort)

```typescript
import { waitForApiResponse } from "./helpers/wait";

await button.click();
await waitForApiResponse(page, "/api/explore/follow"); // ✅ Specific API completion
```

#### ❌ DON'T: Use indirect observation methods

```typescript
// ❌ NEVER USE - FLAKY
await page.waitForTimeout(1000);
await page.waitForLoadState("networkidle");
await expect(element).toBeVisible({ timeout: 5000 });

// ✅ ALWAYS USE - GOLD STANDARD
await waitForComponentLoad(page, "component-name");
```

### Test Isolation

#### ✅ DO: Create fresh data per test

```typescript
test("test 1", async ({ db }) => {
  const tracker1 = await db.createCuratedTracker({ title: "Tracker 1" });
  // Use tracker1
  await db.deleteTracker(tracker1.id);
});

test("test 2", async ({ db }) => {
  const tracker2 = await db.createCuratedTracker({ title: "Tracker 2" });
  // Use tracker2
  await db.deleteTracker(tracker2.id);
});
```

#### ❌ DON'T: Share data between tests

```typescript
// Bad - tests can interfere with each other
let sharedTracker;

test.beforeAll(async ({ db }) => {
  sharedTracker = await db.createCuratedTracker({ ... });
});

test("test 1", async () => {
  // Uses sharedTracker
});

test("test 2", async () => {
  // Also uses sharedTracker - can cause race conditions
});
```

### Error Messages

#### ✅ DO: Add descriptive error context

```typescript
const subscription = await db.getSubscription(userId, trackerId);
expect(subscription).not.toBeNull();
expect(subscription?.user_id).toBe(userId);
expect(subscription?.tracker_id).toBe(trackerId);
```

#### ✅ DO: Use specific assertions

```typescript
// Good - clear error message
await expect(page.getByText("Error: Tracker not found")).toBeVisible();

// Better - verify error details
const errorMessage = await page.getByRole("alert").textContent();
expect(errorMessage).toContain("Tracker not found");
```

## Troubleshooting

### Common Issues

#### Tests Timing Out

**Problem:** Tests hang or timeout waiting for elements.

**Solutions:**
1. Check dev server is running (`pnpm dev`)
2. Increase timeout for slow operations:
   ```typescript
   await expect(element).toBeVisible({ timeout: 10000 });
   ```
3. Use `--debug` mode to step through test
4. Check for missing `await` keywords

#### Database State Issues

**Problem:** Tests fail due to leftover data from previous runs.

**Solutions:**
1. Always clean up test data in `finally` blocks
2. Use unique titles/emails for test data
3. Reset database between test runs (if needed)

#### Authentication Failures

**Problem:** Tests fail with "Not authenticated" errors.

**Solutions:**
1. Verify `.env.local` has correct Supabase credentials
2. Check `authenticatedUser` fixture is being used
3. Ensure test waits for login to complete before navigation

#### Analytics Events Not Captured

**Problem:** `posthog.assertEvent()` fails but event should be tracked.

**Solutions:**
1. Verify `posthog` fixture is in test parameters
2. Check event is actually triggered in the app code
3. Use `getCapturedEvents()` to debug:
   ```typescript
   const events = await posthog.getCapturedEvents();
   console.log("Captured events:", events);
   ```

### Debug Commands

```bash
# Run test with debug UI
pnpm playwright test --debug e2e/my-test.spec.ts

# Run test with headed browser (see what's happening)
pnpm playwright test --headed e2e/my-test.spec.ts

# Run test with trace recording
pnpm playwright test --trace on e2e/my-test.spec.ts

# View trace in Playwright UI
pnpm playwright show-trace trace.zip
```

### Useful Flags

```bash
# Run tests in parallel
pnpm playwright test --workers=4

# Run tests serially (avoid race conditions)
pnpm playwright test --workers=1

# Update snapshots
pnpm playwright test --update-snapshots

# Only run tests matching pattern
pnpm playwright test --grep "should follow"

# Skip tests matching pattern
pnpm playwright test --grep-invert "slow test"
```

## Additional Resources

- [Playwright Documentation](https://playwright.dev/)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Playwright Test Fixtures](https://playwright.dev/docs/test-fixtures)
- [Project E2E README](../../e2e/README.md)
