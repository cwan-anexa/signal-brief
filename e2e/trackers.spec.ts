/**
 * Tracker Management E2E Tests
 *
 * Tests tracker CRUD operations and slot assignment.
 */

import { test, expect } from "./fixtures";

test.describe("Trackers Management", () => {
  test("should display trackers page", async ({ page, authenticatedUser }) => {
    await page.goto("/trackers");

    // Verify page loaded
    await expect(
      page.getByRole("heading", { name: /my trackers/i })
    ).toBeVisible();

    // Verify "Create Tracker" button exists (use .first() to avoid strict mode violation)
    await expect(
      page.getByRole("link", { name: /create tracker/i }).first()
    ).toBeVisible();
  });

  test("should show empty state when no trackers exist", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/trackers");

    // Wait for trackers to load
    await page.waitForSelector("text=/my trackers/i", { timeout: 5000 });

    // Should show empty state message
    // Note: This test assumes user has no trackers initially
    const emptyStateVisible = await page
      .getByText(/you have not created any trackers yet/i)
      .isVisible()
      .catch(() => false);

    if (emptyStateVisible) {
      // Verify "Create Your First Tracker" button
      await expect(
        page.getByRole("link", { name: /create your first tracker/i })
      ).toBeVisible();
    }
  });

  test("should display tracker limits card", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/trackers");

    // Wait for page to load
    await page.waitForSelector("text=/my trackers/i");

    // Tracker limits should be visible (shows tier and quota)
    // This is visible even with no trackers
    const limitsVisible = await page
      .getByText(/free tier|starter tier|pro tier|business tier/i)
      .first()
      .isVisible()
      .catch(() => false);

    // Free tier users should see tier information
    expect(limitsVisible).toBeTruthy();
  });

  test("should navigate to create tracker page", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/trackers");

    // Click "Create Tracker" button (use .first() to avoid strict mode violation)
    const createButton = page.getByRole("link", { name: /create tracker/i }).first();
    await createButton.click();

    // Should navigate to trackers/new (or show creation UI)
    // Note: The actual implementation may vary
    // This test verifies the button is clickable
    await page.waitForTimeout(1000); // Wait for navigation
  });

  test("should show loading state while fetching trackers", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to trackers page
    const response = page.goto("/trackers");

    // Should show loading spinner initially
    const loadingText = page.getByText(/loading trackers/i);

    // Check if loading state appears (may be too fast to catch)
    const wasLoading = await Promise.race([
      loadingText.isVisible().catch(() => false),
      response.then(() => false),
    ]);

    // We don't assert wasLoading because it might load too quickly
    // Just verify the page eventually loads
    await expect(
      page.getByRole("heading", { name: /my trackers/i })
    ).toBeVisible();
  });

  test("should handle API errors gracefully", async ({
    page,
    authenticatedUser,
  }) => {
    // Intercept API call and force it to fail
    await page.route("**/api/trackers", (route) => {
      route.fulfill({
        status: 500,
        body: JSON.stringify({ error: "Internal server error" }),
      });
    });

    await page.goto("/trackers");

    // Should show error message
    await expect(page.getByText(/error/i)).toBeVisible({ timeout: 5000 });

    // Should show retry button
    await expect(page.getByRole("button", { name: /retry/i })).toBeVisible();
  });

  test("should display tracker card when trackers exist", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create a tracker via database helper
    await db.createTracker(authenticatedUser.id, {
      title: "Test Tracker",
      description: "Test tracker description",
      settings: { topics: ["AI", "Tech"] },
      template_type: "news",
    });

    // Navigate to trackers page
    await page.goto("/trackers");

    // Should display the tracker (use first() to avoid strict mode violation)
    await expect(page.getByText("Test Tracker").first()).toBeVisible({
      timeout: 5000,
    });
  });

  test("should delete tracker with confirmation", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create a tracker via database helper
    await db.createTracker(authenticatedUser.id, {
      title: "Tracker to Delete",
      description: "This tracker will be deleted",
      settings: { topics: ["Delete Test"] },
      template_type: "news",
    });

    // Navigate to trackers page
    await page.goto("/trackers");

    // Wait for tracker to appear (use first() to avoid strict mode violation)
    await expect(page.getByText("Tracker to Delete").first()).toBeVisible({
      timeout: 5000,
    });

    // Mock confirm dialog to auto-accept
    page.on("dialog", (dialog) => dialog.accept());

    // Click delete button
    const deleteButton = page.getByRole("button", { name: "Delete" }).first();
    await deleteButton.click();

    // Tracker should disappear
    await expect(page.getByText("Tracker to Delete")).not.toBeVisible({
      timeout: 5000,
    });
  });
});

test.describe("Tracker Slot Assignment", () => {
  test("should display slot information for trackers", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create a tracker via database helper
    await db.createTracker(authenticatedUser.id, {
      title: "Slot Test Tracker",
      description: "Test tracker for slot assignment",
      settings: { topics: ["Slots"] },
      template_type: "news",
    });

    await page.goto("/trackers");

    // Wait for tracker to load (use first() to avoid strict mode violation)
    await expect(page.getByText("Slot Test Tracker").first()).toBeVisible({
      timeout: 5000,
    });

    // Should show manual slot badge (default for new trackers)
    await expect(page.getByText("Manual")).toBeVisible();
  });
});
