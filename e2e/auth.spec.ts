/**
 * Authentication E2E Tests
 *
 * Tests authentication and onboarding entry flows mapped to user-flow-map.md:
 * E1: New user signup + onboarding
 * E2: Returning user auto-redirect
 * A2: Landing → Sign Up → Onboarding → Watches
 * A4: Landing → Sign In
 *
 * TODO: Tests marked with [SKIPPED] require Clerk testing setup.
 * See: https://clerk.com/docs/testing/playwright
 */

import { test, expect } from "@playwright/test";
import { test as _authedTest } from "./fixtures";
import { waitForComponentLoad, waitForNavigation } from "./helpers/wait";

// Skip all Clerk-dependent auth tests until Clerk testing setup is complete
test.skip();

test.describe("Authentication - Sign Up [E1][A2]", () => {
  // Flow: E1 — New user signup + onboarding
  // Flow: A2 — Landing → Sign Up → Onboarding → Watches
  test("should create new account and redirect to onboarding [E1][A2]", async ({
    page,
  }) => {
    const testEmail = `test-${Date.now()}@example.com`;
    const testPassword = "SecurePassword123!";

    await page.goto("/sign-up");

    await expect(page.getByText("Create an account")).toBeVisible({
      timeout: 10000,
    });

    await page.getByLabel("Email").fill(testEmail);
    await page.locator("#password").fill(testPassword);

    await page.getByRole("button", { name: /create account/i }).click();

    // Should redirect to tracker creation (onboarding entry)
    await page.waitForURL(/\/tracker\/create/, { timeout: 30000 });
    expect(page.url()).toContain("/tracker/create");
  });
});

test.describe("Authentication - Sign In [A4]", () => {
  // Flow: A4 — Landing → Sign In
  test("should login with valid credentials [A4]", async ({ page }) => {
    await page.goto("/sign-in");

    await expect(page.getByText("Sign in to continue")).toBeVisible({
      timeout: 10000,
    });

    // Fill login form (test user must exist)
    await page.getByLabel("Email").fill("test@example.com");
    await page.locator("#password").fill("SecurePassword123!");

    await page.getByRole("button", { name: /sign in with email/i }).click();

    // Should redirect to authenticated page
    await page.waitForURL(/\/(trackers|tracker\/create)/, { timeout: 15000 });
    await expect(page.url()).not.toContain("/sign-in");
  });

  // Flow: A4 — Sign in error handling
  test("should show error for invalid credentials [A4]", async ({ page }) => {
    await page.goto("/sign-in");

    await page.getByLabel("Email").fill("nonexistent@example.com");
    await page.locator("#password").fill("WrongPassword123!");
    await page.getByRole("button", { name: /sign in with email/i }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: /invalid|credentials|wrong/i })
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe("Authentication - Returning User [E2]", () => {
  // Flow: E2 — Returning user auto-redirect (tested via user-journey navigation)
  test("should handle navigation to tracker creation from trackers page [E2]", async ({
    page,
  }) => {
    // This test requires Clerk auth fixture - uses authedTest
    // Documented here as a placeholder for Clerk setup
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    const createButton = page.getByRole("link", { name: /create watch/i });
    await expect(createButton).toBeVisible();
    await createButton.click();

    await waitForNavigation(page, /\/tracker\/create/);
    await waitForComponentLoad(page, "tracker-create");

    await expect(page.getByText("Create Watch")).toBeVisible();
    await expect(page.getByLabel("Topic")).toBeVisible();
  });
});
