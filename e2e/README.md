# E2E Tests with Playwright

Automated end-to-end tests for the News Aggregator SaaS application, focusing on critical user flows including Stripe integration.

## ⚠️ Clerk Auth Migration Status (In Progress)

**IMPORTANT:** Several E2E tests are currently **SKIPPED** due to the ongoing Clerk auth migration:

- **SKIPPED Tests:**
  - `e2e/auth.spec.ts` - All authentication flow tests (signup, login, navigation)
  - `e2e/auth-smoke.spec.ts` - Auth infrastructure smoke tests
  - `e2e/user-journey.spec.ts` - Complete user journey from signup to brief config creation

- **Updated Routes:**
  - `/login` → `/sign-in` (Clerk's SignIn component)
  - `/signup` → `/sign-up` (Clerk's SignUp component)
  - `/auth/callback` → Removed (handled by Clerk)
  - `/api/auth/signup` → Removed (Clerk handles auth)
  - `/api/auth/signout` → Removed (Clerk handles auth)

- **TODO - Required Work:**
  1. Implement Clerk E2E testing setup using `@clerk/testing` package
  2. Update `createTestUser()` to use Clerk Backend API or Testing Tokens
  3. Update `loginViaUI()` to work with Clerk's `<SignIn />` component selectors
  4. Update `deleteTestUser()` to delete Clerk users via Backend API
  5. Re-enable skipped tests once Clerk testing infrastructure is ready

- **Recommended Approach:**
  - Use Clerk's Testing Tokens: https://clerk.com/docs/testing/playwright
  - Or use `setupClerkTestingToken()` from `@clerk/testing/playwright`
  - See Clerk's Playwright testing documentation for complete setup

- **Working Tests:**
  - Tests using `authenticatedUser` fixture will fail until Clerk setup is complete
  - Other non-auth tests (pricing, landing page elements, etc.) should work

## Setup

### Prerequisites

1. **Environment Variables**: Ensure `.env.local` is configured with all required variables:

   ```bash
   # Supabase (for database access in tests)
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   SUPABASE_SECRET_KEY=your_service_role_key

   # Clerk (for auth - TODO: add testing token)
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
   CLERK_SECRET_KEY=sk_test_xxx
   # TODO: Add CLERK_TESTING_TOKEN for E2E tests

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

4. \*\*Test should be ran against production build rather than dev server to avoid compile delay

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
│   └── wait.ts        # State-based wait helpers
└── *.spec.ts          # Test files
    ├── smoke.spec.ts                       # Basic smoke tests
    ├── auth.spec.ts                        # Authentication flows
    ├── onboarding.spec.ts                  # Onboarding flow
    ├── brief-configs.spec.ts               # Brief config management
    ├── stripe-integration.spec.ts          # Stripe integration
    ├── explore.spec.ts                     # Explore page & curated brief configs
    ├── follow-unfollow.spec.ts             # Follow/unfollow operations
    ├── clone-brief-config.spec.ts          # Brief config cloning
    └── share-curated-brief-config.spec.ts  # Share functionality
```

## Test Coverage

### Authentication (`auth.spec.ts`)

**⚠️ ALL TESTS SKIPPED - Clerk Migration In Progress**

**Signup (SKIPPED - needs Clerk testing setup):**

- ⏭️ Create new account with email/password
- ⏭️ Show error for weak password
- ⏭️ Show error for duplicate email
- ⏭️ Redirect to brief config creation after signup
- ⏭️ Auto-create profile with free tier defaults

**Login (SKIPPED - needs Clerk testing setup):**

- ⏭️ Login with valid credentials
- ⏭️ Show error for invalid credentials
- ⏭️ Redirect to trackers after login

**Navigation (SKIPPED - needs Clerk testing setup):**

- ⏭️ Navigate between sign-in and sign-up pages

**TODO:** Re-enable tests after implementing Clerk E2E testing setup

### Onboarding (`onboarding.spec.ts`)

**Topic Configuration:**

- ✅ Complete onboarding with topics
- ✅ Save preferences to localStorage
- ✅ Require at least one topic
- ✅ Enforce 50 character limit on topics
- ✅ Allow changing locale and timeframe
- ✅ Clear error when user starts typing
- ✅ Work with only one topic filled

### Brief Config Management (`brief-configs.spec.ts`)

**Brief Config Display:**

- ✅ Display brief configs page
- ✅ Show empty state when no brief configs exist
- ✅ Display brief config limits card
- ✅ Show loading state while fetching brief configs
- ✅ Handle API errors gracefully
- ✅ Display brief card when brief configs exist

**Brief Config Operations:**

- ✅ Navigate to create brief config page
- ✅ Delete brief config with confirmation

**Slot Assignment:**

- ✅ Display slot information for brief configs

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
- ✅ Sign-in page is accessible (updated route: /sign-in)
- ✅ Pricing page is accessible

## How It Works

### Authentication

**⚠️ DEPRECATED - Clerk Migration In Progress**

The `authenticatedUser` fixture is currently **not working** due to Clerk auth migration. Tests using this fixture will fail until Clerk testing setup is implemented.

**Old Behavior (Supabase Auth):**

```typescript
test("my test", async ({ page, authenticatedUser }) => {
  // authenticatedUser is already logged in
  console.log(authenticatedUser.id, authenticatedUser.email);
});
```

**TODO - New Behavior (Clerk Auth):**
Need to implement Clerk test user creation using:

- `@clerk/testing` package
- Clerk Backend API for user creation
- Testing Tokens for session management

See Clerk testing docs: https://clerk.com/docs/testing/playwright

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
  await posthog.assertEvent("brief_config_followed", {
    brief_config_id: "brief-config-123",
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
test("upgrade flow", async ({
  stripeHelpers,
  baseURL,
  authenticatedUser,
  db,
}) => {
  // Simulate successful checkout
  await stripeHelpers.simulateCheckoutCompleted(
    baseURL,
    authenticatedUser.id,
    "starter",
  );

  // Wait for webhook to process
  await db.waitForProfileState(
    authenticatedUser.id,
    (profile) => profile.subscription_tier === "starter",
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
  baseURL,
}) => {
  // Simulate checkout
  await stripeHelpers.simulateCheckoutCompleted(
    baseURL,
    authenticatedUser.id,
    "pro",
  );

  // Wait for processing
  await db.waitForProfileState(
    authenticatedUser.id,
    (profile) => profile.subscription_tier === "pro",
    { timeout: 5000 },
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
7. **🎯 GOLD STANDARD - Explicit State Waiting**: Use `data-testid` + wait helpers for deterministic tests (see below)

## 🎯 GOLD STANDARD: Explicit Component State Waiting (REQUIRED)

**ALL E2E tests MUST use explicit component state identification via `data-testid` attributes. This is the ONLY reliable way to write deterministic, non-flaky tests.**

### ⚠️ Why Indirect Observation is FLAKY (NEVER USE THESE)

**❌ FLAKY - Network-based waiting:**

```typescript
// FLAKY - Network timing varies, doesn't guarantee component is ready
await page.goto("/briefs");
await page.waitForLoadState("networkidle"); // ❌ UNRELIABLE
await page.waitForLoadState("domcontentloaded"); // ❌ UNRELIABLE
```

**❌ FLAKY - Arbitrary timeouts:**

```typescript
// FLAKY - Arbitrary wait times, will break when app slows down
await page.waitForTimeout(3000); // ❌ NEVER USE
await page.waitForURL("/explore", { timeout: 15000 }); // ❌ FLAKY
await expect(element).toBeVisible({ timeout: 5000 }); // ❌ FLAKY
```

**❌ FLAKY - Direct selector waiting without state:**

```typescript
// FLAKY - Element might exist but data isn't loaded yet
await page.waitForSelector(".brief-card"); // ❌ UNRELIABLE
```

**Why are these flaky?**

- Network timing varies between runs (local vs CI, fast vs slow connections)
- DOM elements can exist before data is loaded (shows empty state)
- Arbitrary timeouts are either too short (failures) or too long (slow tests)
- Component rendering is async - you need to wait for ACTUAL STATE, not indirect signals

### ✅ GOLD STANDARD - Direct Component State Observation

**✅ RELIABLE - Explicit component states with data-testid:**

**Step 1: Add `data-testid` to your component** (loading/loaded/error states):

```typescript
// Component: BriefConfigsContent.tsx
export function BriefConfigsContent() {
  if (loading) return <div data-testid="briefs-loading">Loading...</div>;
  if (error) return <div data-testid="briefs-error">Error occurred</div>;
  return <div data-testid="briefs-loaded">{content}</div>;
}
```

**Step 2: Use wait helper in test** to wait for ACTUAL component state:

```typescript
// Test: brief-configs.spec.ts
import { waitForComponentLoad } from "./helpers/wait";

await page.goto("/briefs");
await waitForComponentLoad(page, "briefs"); // ✅ Waits for ACTUAL loaded state
// Now you know component is loaded with data, not just DOM rendered
```

**This is RELIABLE because:**

- ✅ You wait for the component's ACTUAL state (loaded)
- ✅ Component controls when it's ready (not network timing)
- ✅ Deterministic - same result every time
- ✅ Fast - waits exactly as long as needed, no more

### Required Patterns for All Tests

**1. Component Loading (PRIMARY PATTERN - Use for ALL page loads)**

```typescript
import { waitForComponentLoad } from "./helpers/wait";

await page.goto("/briefs");
await waitForComponentLoad(page, "briefs"); // ✅ PRIMARY PATTERN
```

**2. Dialog State Changes**

```typescript
import { waitForDialog } from "./helpers/wait";

await button.click();
await waitForDialog(page, "visible"); // ✅ Waits for dialog to appear
```

**3. Navigation (only when component loading isn't applicable)**

```typescript
import { waitForNavigation } from "./helpers/wait";

await button.click();
await waitForNavigation(page, /\/explore/i); // ✅ URL change + network idle
// Note: Prefer waitForComponentLoad if target page has testid
```

**4. Button State Changes (for async operations)**

```typescript
import { waitForButtonState } from "./helpers/wait";

await followButton.click();
await waitForButtonState(followButton, "disabled"); // ✅ Loading
await waitForButtonState(followButton, "enabled"); // ✅ Loaded
```

**5. API Response (rare - only when component state unavailable)**

```typescript
import { waitForApiResponse } from "./helpers/wait";

await button.click();
await waitForApiResponse(page, "/api/briefs/status"); // ✅ Last resort
// Note: Prefer waitForComponentLoad when possible
```

### Wait Helpers Reference

All helpers are in `e2e/helpers/wait.ts`:

| Helper                 | Purpose                              | Example                                         |
| ---------------------- | ------------------------------------ | ----------------------------------------------- |
| `waitForComponentLoad` | Wait for component to finish loading | `await waitForComponentLoad(page, "briefs")`    |
| `waitForNavigation`    | Wait for URL change + network idle   | `await waitForNavigation(page, /\/explore/)`    |
| `waitForApiResponse`   | Wait for specific API response       | `await waitForApiResponse(page, "/api/briefs")` |
| `waitForDialog`        | Wait for dialog visibility           | `await waitForDialog(page, "visible")`          |
| `waitForButtonState`   | Wait for button enabled/disabled     | `await waitForButtonState(btn, "enabled")`      |
| `waitForLocalStorage`  | Wait for localStorage update         | `await waitForLocalStorage(page, "prefs.v1")`   |

### Adding data-testid to Components (REQUIRED for all tested pages)

**EVERY component that is tested in E2E MUST have explicit state testids:**

```typescript
export function MyComponent() {
  if (loading) return <div data-testid="mycomponent-loading">Loading...</div>;
  if (error) return <div data-testid="mycomponent-error">Error message</div>;
  return <div data-testid="mycomponent-loaded">{content}</div>;
}
```

**Naming convention (STRICT)**: `{componentname}-{state}`

- States: `loading`, `loaded`, `error`
- Lowercase, hyphen-separated
- Examples: `briefs-loaded`, `login-form-loaded`, `signup-form-error`

**If you forget to add testids:**

- ❌ Tests will be flaky (rely on networkidle/timeouts)
- ❌ Tests will be slow (unnecessary waiting)
- ❌ Tests will break when timing changes
- ❌ Debugging will be painful ("timeout 5000ms" vs "waiting for briefs-loaded")

### Why This is the GOLD STANDARD

**Reliability (Primary Benefit):**

- ✅ Tests wait for ACTUAL component state, not indirect signals
- ✅ Deterministic - same result every time, local and CI
- ✅ Self-documenting - test explicitly shows what state it's waiting for

**Speed:**

- ✅ No unnecessary waiting beyond what's needed
- ✅ Faster than networkidle (which waits for ALL network activity)

**Maintainability:**

- ✅ Changes to network timing don't break tests
- ✅ Changes to API response times don't break tests
- ✅ Component controls when it's ready

**Debugging:**

- ✅ Clear failure messages: "Waiting for briefs-loaded" vs "Timeout 5000ms"
- ✅ Know exactly which component state failed to load

### Examples

**✅ GOOD - Explicit state waiting:**

```typescript
// auth.spec.ts (updated for Clerk)
await page.goto("/sign-in");
// TODO: Update testid for Clerk's <SignIn /> component
// await waitForComponentLoad(page, "clerk-signin-form");
await page.fill('input[name="identifier"]', "test@example.com");
```

**❌ BAD - Indirect observation:**

```typescript
// DON'T DO THIS
await page.goto("/sign-in");
await page.waitForLoadState("networkidle"); // ❌ FLAKY
await page.fill('input[name="identifier"]', "test@example.com");
```

**See `e2e/auth.spec.ts` and `e2e/brief-configs.spec.ts` for complete examples of these patterns in action.**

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

- **Explore & Curated Brief Configs** (Phase 6)
  - Browse curated brief config catalog
  - Follow/unfollow curated brief configs
  - Clone curated brief configs to custom
  - Tier-based access to curated brief configs

- **Email Delivery** (Phase 7)
  - Daily digest email bundling
  - Email delivery preferences
  - Email opt-in/opt-out flows

## Reference

- [Playwright Documentation](https://playwright.dev)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Stripe Testing Guide](https://stripe.com/docs/testing)
