/**
 * Smoke Tests
 *
 * Basic tests to verify Playwright setup and core functionality.
 */

import { test, expect } from "@playwright/test";

test.describe("Smoke Tests", () => {
  test("app loads successfully", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    // Verify the page loaded
    await expect(page).toHaveTitle(/News Aggregator|Intelligence/i);
  });

  test("sign-in page is accessible", async ({ page }) => {
    // Updated from /login to /sign-in for Clerk migration
    await page.goto("/sign-in", { waitUntil: "networkidle" });

    // Wait for Clerk's sign-in component to load
    // Note: Clerk's component may use different selectors than custom form
    await page.waitForSelector('.cl-rootBox', { timeout: 10000 });

    // TODO: Verify Clerk sign-in form loaded
    // Clerk's <SignIn /> component has different DOM structure than old custom form
    // May need to update assertions based on Clerk's actual component structure
  });

  test("pricing page is accessible", async ({ page }) => {
    await page.goto("/pricing", { waitUntil: "networkidle" });

    // Verify at least one pricing tier is visible
    await expect(
      page.getByText(/starter|pro|business/i).first()
    ).toBeVisible();
  });
});
