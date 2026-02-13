/**
 * Tracker Creation E2E Tests
 *
 * Tests the tracker creation form flow and validation.
 * Replaces deprecated onboarding.spec.ts (M5+).
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForNavigation } from "./helpers/wait";

test.describe.configure({ mode: "serial" });

test.describe("Tracker Creation", () => {
  test("should create tracker with valid input", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to create tracker page
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    // Verify page loaded (CardTitle is rendered as div, not heading)
    await expect(page.getByTestId("tracker-create-loaded")).toBeVisible();

    // Fill topic
    await page.getByLabel("Topic").fill("Artificial Intelligence");

    // Verify character counter works
    await expect(page.getByText(/24\/50/)).toBeVisible();

    // Submit form
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Should redirect to trackers
    await waitForNavigation(page, /\/trackers/);
    await expect(page).toHaveURL("/trackers");

    // Verify trackers page loaded
    await expect(
      page.getByRole("heading", { name: /my trackers/i })
    ).toBeVisible();

    // Verify tracker was created
    await expect(page.getByText("Artificial Intelligence").first()).toBeVisible();
  });

  test("should require topic", async ({ page, authenticatedUser }) => {
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    // Leave topic empty
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Should show error
    await expect(page.getByText(/topic is required/i)).toBeVisible();

    // Should still be on create page
    await expect(page).toHaveURL("/tracker/create");
  });

  test("should enforce 50 character limit on topic", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    const longTopic = "A".repeat(60);

    // Fill topic with more than 50 characters
    await page.getByLabel("Topic").fill(longTopic);

    // Input should be truncated to 50 characters
    const topicValue = await page.getByLabel("Topic").inputValue();
    expect(topicValue.length).toBeLessThanOrEqual(50);

    // Character counter should show 50/50
    await expect(page.getByText(/50\/50/)).toBeVisible();
  });

  test("should allow changing locale and timeframe", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    // Fill topic
    await page.getByLabel("Topic").fill("Tech News");

    // Change locale (select element)
    await page.locator("#locale").selectOption("es-ES");

    // Change timeframe
    await page.locator("#timeframe").selectOption("7d");

    // Submit
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Verify redirect
    await waitForNavigation(page, /\/trackers/);
    await expect(page).toHaveURL("/trackers");

    // Verify tracker was created
    await expect(page.getByText("Tech News").first()).toBeVisible();
  });

  test("should clear error when user starts typing", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    // Try to submit without topic
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Error should appear
    await expect(page.getByText(/topic is required/i)).toBeVisible();

    // Start typing in topic field
    await page.getByLabel("Topic").fill("T");

    // Error should disappear
    await expect(page.getByText(/topic is required/i)).not.toBeVisible();
  });

  test("should show loading state during submission", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    // Fill topic
    await page.getByLabel("Topic").fill("Test Topic");

    // Click submit
    const submitButton = page.getByRole("button", { name: /^continue$/i });
    await submitButton.click();

    // Button should show loading state
    await expect(page.getByRole("button", { name: /saving/i })).toBeVisible();
  });

  test("should handle tracker limit error (403)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create 3 trackers to reach free tier limit
    await db.createTracker(authenticatedUser.id, {
      title: "Tracker 1",
      description: "Test tracker 1",
      settings: { topics: ["Test 1"] },
      template_type: "daily_digest",
    });
    await db.createTracker(authenticatedUser.id, {
      title: "Tracker 2",
      description: "Test tracker 2",
      settings: { topics: ["Test 2"] },
      template_type: "daily_digest",
    });
    await db.createTracker(authenticatedUser.id, {
      title: "Tracker 3",
      description: "Test tracker 3",
      settings: { topics: ["Test 3"] },
      template_type: "daily_digest",
    });

    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    // Fill topic
    await page.getByLabel("Topic").fill("Fourth Tracker");

    // Submit
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Should show limit error
    await expect(
      page.getByText(/you've reached your tracker limit/i)
    ).toBeVisible();

    // Should still be on create page
    await expect(page).toHaveURL("/tracker/create");
  });

  test("should handle API errors gracefully", async ({
    page,
    authenticatedUser,
  }) => {
    // Intercept API call and force it to fail
    await page.route("**/api/trackers", (route) => {
      if (route.request().method() === "POST") {
        route.fulfill({
          status: 500,
          body: JSON.stringify({ error: "Internal server error" }),
        });
      } else {
        route.continue();
      }
    });

    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    // Fill topic
    await page.getByLabel("Topic").fill("Test Topic");

    // Submit
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Should show error message
    await expect(page.getByText(/failed to create tracker/i)).toBeVisible();

    // Should still be on create page
    await expect(page).toHaveURL("/tracker/create");
  });
});
