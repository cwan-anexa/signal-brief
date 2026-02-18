/**
 * Smoke Tests
 *
 * Tests mapped to user-flow-map.md:
 * A1: Landing page loads (sanity check)
 * A2: Sign-in page accessible
 * A3: Pricing page accessible
 *
 * Basic tests to verify Playwright setup and core app accessibility.
 */

import { test, expect } from "@playwright/test";

test.describe("Smoke Tests", () => {
  // Flow: A1 — Landing page loads successfully
  test("app loads successfully [A1]", async ({ page }) => {
    await page.goto("/");

    // Verify the page loaded
    await expect(page).toHaveTitle(/SignalBrief/i);
  });

  // Flow: A2 — Sign-in page is accessible
  test("sign-in page is accessible [A2]", async ({ page }) => {
    // Updated from /login to /sign-in for Clerk migration
    await page.goto("/sign-in");

    // Wait for Clerk's sign-in component to load
    // Note: Clerk's component may use different selectors than custom form
    await page.waitForSelector('.cl-rootBox', { timeout: 10000 });

    // TODO: Verify Clerk sign-in form loaded
    // Clerk's <SignIn /> component has different DOM structure than old custom form
    // May need to update assertions based on Clerk's actual component structure
  });

  // Flow: A3 — Pricing page accessible
  test("pricing page is accessible [A3]", async ({ page }) => {
    await page.goto("/pricing");

    // Verify at least one pricing tier is visible
    await expect(
      page.getByText(/starter|pro|business/i).first()
    ).toBeVisible();
  });
});
