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
│   └── index.ts       # Custom fixtures (auth, db, stripe)
├── helpers/           # Test utilities
│   ├── auth.ts        # Authentication helpers
│   ├── database.ts    # Database query helpers
│   └── stripe.ts      # Stripe webhook simulation
└── *.spec.ts          # Test files
```

## Test Coverage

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

## Reference

- [Playwright Documentation](https://playwright.dev)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Stripe Testing Guide](https://stripe.com/docs/testing)
