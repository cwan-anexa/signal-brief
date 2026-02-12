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

  test("login page is accessible", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.waitForSelector('input[id="email"]', { timeout: 10000 });

    // Verify login form elements exist
    await expect(page.getByRole("textbox", { name: /email/i })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /password/i })).toBeVisible();
  });

  test("pricing page is accessible", async ({ page }) => {
    await page.goto("/pricing", { waitUntil: "networkidle" });

    // Verify at least one pricing tier is visible
    await expect(
      page.getByText(/starter|pro|business/i).first()
    ).toBeVisible();
  });
});
