/**
 * Onboarding E2E Tests
 *
 * Tests the user onboarding flow for setting up news preferences.
 */

import { test, expect } from "./fixtures";

test.describe.configure({ mode: "serial" });

test.describe("Onboarding", () => {
  test("should complete onboarding with topics", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to onboarding
    await page.goto("/onboarding");

    // Verify page loaded (CardTitle is a div, not a heading)
    await expect(
      page.getByText("Welcome to News Aggregator")
    ).toBeVisible({ timeout: 10000 });

    // Fill first topic
    await page.getByLabel("Topic 1").fill("Artificial Intelligence");

    // Fill second topic
    await page.getByLabel("Topic 2").fill("Climate Change");

    // Verify character counter works
    const topic1 = await page.getByLabel("Topic 1");
    await expect(topic1).toHaveValue("Artificial Intelligence");

    // Submit form
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Should redirect to trackers
    await page.waitForURL("/trackers", { timeout: 10000 });

    // Verify trackers page loaded
    await expect(
      page.getByRole("heading", { name: /my trackers/i })
    ).toBeVisible();

    // Verify preferences saved to localStorage
    const prefs = await page.evaluate(() => {
      const stored = localStorage.getItem("prefs");
      return stored ? JSON.parse(stored) : null;
    });

    expect(prefs).toBeTruthy();
    expect(prefs.topics).toContain("Artificial Intelligence");
    expect(prefs.topics).toContain("Climate Change");
    expect(prefs.locale).toBeTruthy();
    expect(prefs.timeframe).toBeTruthy();
  });

  test("should require at least one topic", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");

    // Leave all topics empty
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Should show error
    await expect(
      page.getByText(/at least one topic is required/i)
    ).toBeVisible();

    // Should still be on onboarding page
    await expect(page).toHaveURL("/onboarding");
  });

  test("should enforce 50 character limit on topics", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");

    const longTopic = "A".repeat(60);

    // Fill topic with more than 50 characters
    await page.getByLabel("Topic 1").fill(longTopic);

    // Input should be truncated to 50 characters
    const topic1Value = await page.getByLabel("Topic 1").inputValue();
    expect(topic1Value.length).toBeLessThanOrEqual(50);

    // Character counter should show 50/50
    await expect(page.getByText(/50\/50/)).toBeVisible();
  });

  test("should allow changing locale and timeframe", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");

    // Fill topic
    await page.getByLabel("Topic 1").fill("Tech News");

    // Change locale (select element)
    await page.locator("#locale-0").selectOption("es-ES");

    // Change timeframe
    await page.locator("#timeframe-0").selectOption("7d");

    // Submit
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Verify redirect
    await page.waitForURL("/trackers", { timeout: 10000 });

    // Verify preferences saved with custom locale and timeframe
    const prefs = await page.evaluate(() => {
      const stored = localStorage.getItem("prefs");
      return stored ? JSON.parse(stored) : null;
    });

    expect(prefs.locale.country).toBe("ES");
    expect(prefs.timeframe).toBe("7d");
  });

  test("should clear error when user starts typing", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");

    // Try to submit without topics
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Error should appear
    await expect(
      page.getByText(/at least one topic is required/i)
    ).toBeVisible();

    // Start typing in topic field
    await page.getByLabel("Topic 1").fill("T");

    // Error should disappear
    await expect(
      page.getByText(/at least one topic is required/i)
    ).not.toBeVisible();
  });

  test("should work with only one topic filled", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");

    // Fill only first topic
    await page.getByLabel("Topic 1").fill("Single Topic");

    // Submit
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Should succeed
    await page.waitForURL("/trackers", { timeout: 10000 });

    // Verify preferences
    const prefs = await page.evaluate(() => {
      const stored = localStorage.getItem("prefs");
      return stored ? JSON.parse(stored) : null;
    });

    expect(prefs.topics).toHaveLength(1);
    expect(prefs.topics[0]).toBe("Single Topic");
  });
});
