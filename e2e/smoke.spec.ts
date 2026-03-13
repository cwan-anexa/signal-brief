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

  // Flow: A4 — Sign-in page is accessible
  test("sign-in page is accessible [A4]", async ({ page }) => {
    await page.goto("/sign-in");

    // Wait for custom sign-in page to load (Clerk Elements redesign)
    await expect(page.getByTestId("signin-loaded")).toBeVisible();
    await expect(page.getByTestId("auth-form-card")).toBeVisible();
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
