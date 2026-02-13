# E2E Tests with Playwright

Automated end-to-end tests for the News Aggregator SaaS application, focusing on critical user flows including Stripe integration.

## Setup

### Prerequisites

1. **Environment Variables**: Ensure `.env.local` is configured with all required variables:
   ```bash
   # Supabase (for database access in tests)
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   SUPABASE_SECRET_KEY=your_service_role_key

   # Stripe (for webhook simulation)
   STRIPE_SECRET_KEY=sk_test_xxx
   STRIPE_WEBHOOK_SECRET=whsec_xxx

   # App URL
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

2. **Local Services**: Start required services before running tests:
   ```bash
   # Terminal 1: Start Supabase
   pnpm supabase start

   # Terminal 2: Dev server (started automatically by Playwright)
   # No need to run manually - Playwright handles this
   ```

3. **Install Browsers** (one-time setup):
   ```bash
   pnpm exec playwright install chromium
   ```

4. **Test should be ran against production build rather than dev server to avoid compile delay
  ```bash
  #Terminal 1: build project
  pnpm build 

  # same terminal: start server
  pnpm start
  ```

## Running Tests

### All Tests
```bash
pnpm test:e2e
```

### With UI Mode (Interactive)
```bash
pnpm test:e2e:ui
```

### Headed Mode (See browser)
```bash
pnpm test:e2e:headed
```

### Debug Mode
```bash
pnpm test:e2e:debug
```

### Specific Test File
```bash
pnpm test:e2e e2e/stripe-integration.spec.ts
```

### Watch Mode
```bash
pnpm test:e2e --watch
```

## Test Structure

```
e2e/
├── fixtures/           # Reusable test fixtures
│   ├── index.ts       # Custom fixtures (auth, db, stripe, posthog)
│   └── posthog.ts     # PostHog analytics mock
├── helpers/           # Test utilities
│   ├── auth.ts        # Authentication helpers
│   ├── database.ts    # Database query helpers
│   ├── posthog.ts     # PostHog helper functions
│   ├── stripe.ts      # Stripe webhook simulation
│   └── wait.ts        # State-based wait helpers (NEW!)
└── *.spec.ts          # Test files
    ├── smoke.spec.ts                   # Basic smoke tests
    ├── auth.spec.ts                    # Authentication flows
    ├── onboarding.spec.ts              # Onboarding flow
    ├── trackers.spec.ts                # Tracker management
    ├── stripe-integration.spec.ts      # Stripe integration
    ├── explore.spec.ts                 # Explore page & curated trackers
    ├── follow-unfollow.spec.ts         # Follow/unfollow operations
    ├── clone-tracker.spec.ts           # Tracker cloning
    └── share-curated-tracker.spec.ts   # Share functionality
```

## Test Coverage

### Authentication (`auth.spec.ts`)

**Signup:**
- ✅ Create new account with email/password
- ✅ Show error for weak password
- ✅ Show error for duplicate email
- ✅ Redirect to onboarding after signup
- ✅ Auto-create profile with free tier defaults

**Login:**
- ✅ Login with valid credentials
- ✅ Show error for invalid credentials
- ✅ Redirect to trackers after login

**Navigation:**
- ✅ Navigate between login and signup pages

### Onboarding (`onboarding.spec.ts`)

**Topic Configuration:**
- ✅ Complete onboarding with topics
- ✅ Save preferences to localStorage
- ✅ Require at least one topic
- ✅ Enforce 50 character limit on topics
- ✅ Allow changing locale and timeframe
- ✅ Clear error when user starts typing
- ✅ Work with only one topic filled

### Tracker Management (`trackers.spec.ts`)

**Tracker Display:**
- ✅ Display trackers page
- ✅ Show empty state when no trackers exist
- ✅ Display tracker limits card
- ✅ Show loading state while fetching trackers
- ✅ Handle API errors gracefully
- ✅ Display tracker card when trackers exist

**Tracker Operations:**
- ✅ Navigate to create tracker page
- ✅ Delete tracker with confirmation

**Slot Assignment:**
- ✅ Display slot information for trackers

### Stripe Integration (`stripe-integration.spec.ts`)

**Pricing Page:**
- ✅ Display all subscription tiers
- ✅ Show CTA buttons
- ✅ Redirect unauthenticated users to login

**Checkout Flow:**
- ✅ Upgrade to Starter tier via webhook
- ✅ Upgrade to Pro tier via webhook
- ✅ Upgrade to Business tier via webhook
- ✅ Verify tier limits provisioned correctly

**Settings Page:**
- ✅ Display free tier for new users
- ✅ Display upgraded tier after checkout
- ✅ Show correct tier limits

**Subscription Cancellation:**
- ✅ Downgrade to free tier on cancellation
- ✅ Reset tier limits to free tier defaults

**Feature Gating:**
- ✅ Free tier sees upgrade prompts
- ✅ Paid tier has full access

### Smoke Tests (`smoke.spec.ts`)

**Basic Functionality:**
- ✅ App loads successfully
- ✅ Login page is accessible
- ✅ Pricing page is accessible

## How It Works

### Authentication
Tests use the `authenticatedUser` fixture which:
1. Creates a fresh test user before each test
2. Logs them in via API (fast, no UI interaction)
3. Deletes the user after test completes (cleanup)

```typescript
test("my test", async ({ page, authenticatedUser }) => {
  // authenticatedUser is already logged in
  console.log(authenticatedUser.id, authenticatedUser.email);
});
```

### Database Verification
Tests use the `db` fixture to verify database state:

```typescript
test("verify upgrade", async ({ db, authenticatedUser }) => {
  const profile = await db.getProfile(authenticatedUser.id);
  expect(profile?.subscription_tier).toBe("pro");
});
```

### PostHog Analytics Testing
Tests use the `posthog` fixture to verify analytics events are tracked correctly:

```typescript
test("should track event", async ({ page, posthog }) => {
  await page.goto("/explore");
  await page.getByRole("button", { name: "Follow" }).click();

  // Verify analytics event was captured
  await posthog.assertEvent("tracker_followed", {
    tracker_id: "tracker-123",
    source: "detail_page",
  });
});
```

**Key Features:**
- ✅ No network requests to PostHog (fully mocked)
- ✅ Synchronous event capture (no timeouts)
- ✅ Type-safe event verification
- ✅ Property matching with `expect.any()` support

**See [E2E Testing Guide](../docs/technical/E2E_TESTING.md#posthog-analytics-testing) for complete API reference and examples.**

### Stripe Webhooks
Instead of going through actual Stripe checkout UI, tests simulate webhooks:

```typescript
test("upgrade flow", async ({ stripeHelpers, baseURL, authenticatedUser, db }) => {
  // Simulate successful checkout
  await stripeHelpers.simulateCheckoutCompleted(
    baseURL,
    authenticatedUser.id,
    "starter"
  );

  // Wait for webhook to process
  await db.waitForProfileState(
    authenticatedUser.id,
    (profile) => profile.subscription_tier === "starter"
  );
});
```

**Why simulate webhooks?**
- ✅ Faster (no UI navigation through Stripe checkout)
- ✅ Deterministic (no flaky Stripe test mode issues)
- ✅ Tests webhook handler logic directly
- ✅ No dependency on external Stripe services

## Writing New Tests

### Basic Test Template

```typescript
import { test, expect } from "./fixtures";

test("my test", async ({ page, authenticatedUser }) => {
  await page.goto("/my-page");

  // Your test logic here
  await expect(page.getByText("Hello")).toBeVisible();
});
```

### With Database Verification

```typescript
test("verify data", async ({ page, authenticatedUser, db }) => {
  // Perform action
  await page.click("button");

  // Verify database state
  const profile = await db.getProfile(authenticatedUser.id);
  expect(profile?.some_field).toBe("expected_value");
});
```

### With Webhook Simulation

```typescript
test("test upgrade", async ({
  authenticatedUser,
  db,
  stripeHelpers,
  baseURL
}) => {
  // Simulate checkout
  await stripeHelpers.simulateCheckoutCompleted(
    baseURL,
    authenticatedUser.id,
    "pro"
  );

  // Wait for processing
  await db.waitForProfileState(
    authenticatedUser.id,
    (profile) => profile.subscription_tier === "pro",
    { timeout: 5000 }
  );
});
```

## Debugging Tests

### Visual Debugging with UI Mode
```bash
pnpm test:e2e:ui
```
- See test execution in real-time
- Time travel through test steps
- Inspect DOM at each step

### Debug with Playwright Inspector
```bash
pnpm test:e2e:debug
```
- Step through test line by line
- Interact with the page manually
- Inspect selectors

### Check Test Output
After running tests, view reports:
```bash
pnpm exec playwright show-report
```

### Common Issues

**"Timeout waiting for profile state"**
- Webhook may not have processed
- Check webhook handler logs
- Verify STRIPE_WEBHOOK_SECRET is set correctly

**"Failed to create test user"**
- Check SUPABASE_SECRET_KEY is set
- Ensure Supabase is running (`pnpm supabase start`)

**"Port 3000 already in use"**
- Close other dev servers
- Or change port in `playwright.config.ts`

## CI/CD Integration

Tests are configured for CI environments:
- Automatic retries (2x on CI)
- JSON reporter for test results
- Screenshots/videos on failure

GitHub Actions example:
```yaml
- name: Run E2E tests
  run: pnpm test:e2e
  env:
    CI: true
```

## Best Practices

1. **Isolate tests**: Each test should be independent
2. **Use fixtures**: Leverage `authenticatedUser`, `db`, `stripeHelpers`
3. **Clean up**: Fixtures handle cleanup automatically
4. **Wait for state**: Use `waitForProfileState` for async operations
5. **Simulate webhooks**: Prefer webhook simulation over UI interaction
6. **Test real flows**: Still include some UI-based tests for critical paths
7. **State-based waiting**: Use wait helpers instead of hardcoded timeouts (see below)

## State-Based Waiting Patterns (Recommended)

**❌ Avoid hardcoded timeouts:**
```typescript
// Bad - arbitrary wait times
await page.waitForTimeout(3000);
await page.waitForURL("/explore", { timeout: 15000 });
await expect(element).toBeVisible({ timeout: 5000 });
```

**✅ Use state-based waiting:**

### 1. Component Loading States

Add `data-testid` attributes to components for loading/loaded states:

```typescript
// Component: TrackersContent.tsx
if (loading) {
  return <div data-testid="trackers-loading">Loading...</div>;
}
return <div data-testid="trackers-loaded">{content}</div>;

// Test: trackers-page.spec.ts
import { waitForComponentLoad } from "./helpers/wait";

await page.goto("/trackers");
await waitForComponentLoad(page, "trackers"); // Waits for loading to finish
```

### 2. Navigation with Network Idle

```typescript
import { waitForNavigation } from "./helpers/wait";

await button.click();
await waitForNavigation(page, /\/explore/i);
// Automatically waits for URL change + network idle state
```

### 3. API Response Waiting

```typescript
import { waitForApiResponse } from "./helpers/wait";

await button.click();
await waitForApiResponse(page, "/api/trackers/status");
// Waits for specific API call to complete
```

### 4. Dialog State Changes

```typescript
import { waitForDialog } from "./helpers/wait";

await button.click();
await waitForDialog(page, "visible");
// Waits for dialog to appear
```

### 5. Button State Changes

```typescript
import { waitForButtonState } from "./helpers/wait";

await followButton.click();
await waitForButtonState(followButton, "disabled"); // Loading
await waitForButtonState(followButton, "enabled");  // Loaded
```

### Wait Helpers Reference

All helpers are in `e2e/helpers/wait.ts`:

| Helper | Purpose | Example |
|--------|---------|---------|
| `waitForComponentLoad` | Wait for component to finish loading | `await waitForComponentLoad(page, "trackers")` |
| `waitForNavigation` | Wait for URL change + network idle | `await waitForNavigation(page, /\/explore/)` |
| `waitForApiResponse` | Wait for specific API response | `await waitForApiResponse(page, "/api/trackers")` |
| `waitForDialog` | Wait for dialog visibility | `await waitForDialog(page, "visible")` |
| `waitForButtonState` | Wait for button enabled/disabled | `await waitForButtonState(btn, "enabled")` |
| `waitForLocalStorage` | Wait for localStorage update | `await waitForLocalStorage(page, "prefs.v1")` |

### Adding data-testid to Components

When creating new components, add loading/loaded/error states:

```typescript
export function MyComponent() {
  if (loading) return <div data-testid="mycomponent-loading">...</div>;
  if (error) return <div data-testid="mycomponent-error">...</div>;
  return <div data-testid="mycomponent-loaded">...</div>;
}
```

**Naming convention**: `{componentname}-{state}`
- States: `loading`, `loaded`, `error`
- Lowercase, hyphen-separated

### Benefits

1. **Reliability**: Tests wait for actual state changes, not arbitrary time
2. **Speed**: No unnecessary waiting beyond what's needed
3. **Maintainability**: Changes to timing don't break tests
4. **Debugging**: Clearer failure messages (waiting for specific state vs timeout)

**See `e2e/trackers-page.spec.ts` for complete examples of these patterns in action.**

## Performance

**Fast tests (~2-5s each):**
- Use webhook simulation
- Login via API instead of UI
- Parallel execution (multiple tests run simultaneously)

**Slower tests (~10-20s each):**
- Full UI navigation through checkout
- Waiting for external redirects
- Complex multi-step flows

Aim for 80% fast tests, 20% comprehensive UI tests.

## Future Test Coverage (Phase 6+)

The following test suites will be added as features are implemented:

- **Explore & Curated Trackers** (Phase 6)
  - Browse curated tracker catalog
  - Follow/unfollow curated trackers
  - Clone curated trackers to custom
  - Tier-based access to curated trackers

- **Email Delivery** (Phase 7)
  - Daily digest email bundling
  - Email delivery preferences
  - Email opt-in/opt-out flows

## Reference

- [Playwright Documentation](https://playwright.dev)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Stripe Testing Guide](https://stripe.com/docs/testing)
