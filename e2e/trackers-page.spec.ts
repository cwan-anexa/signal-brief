/**
 * Trackers Page E2E Tests (Day 3)
 *
 * Smoke tests for the new status-focused trackers page.
 * Tests page load, navigation, and basic interactions.
 *
 * @group e2e
 *
 * Prerequisites:
 * - Dev server running (`pnpm dev`)
 * - Supabase credentials in .env.local
 *
 * Run tests:
 * ```bash
 * # All tests in this file
 * pnpm playwright test e2e/trackers-page.spec.ts
 *
 * # Single test
 * pnpm playwright test e2e/trackers-page.spec.ts --grep "should load trackers page"
 *
 * # With UI
 * pnpm playwright test e2e/trackers-page.spec.ts --ui
 * ```
 */

import { test, expect } from "./fixtures";
import {
  waitForComponentLoad,
  waitForNavigation,
  waitForApiResponse,
  waitForDialog,
} from "./helpers/wait";

test.describe("Trackers Page - Smoke Tests", () => {
  test("should load trackers page without errors", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to trackers page
    await page.goto("/trackers");

    // Wait for component to load (state-based, not timeout-based)
    await waitForComponentLoad(page, "trackers");

    // Verify page title
    await expect(
      page.getByRole("heading", { name: /my trackers/i })
    ).toBeVisible();

    // Verify no error messages
    await expect(page.getByText(/error/i)).not.toBeVisible();
  });

  test("should display overview stats", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create a tracker
    await db.createTracker(authenticatedUser.id, {
      title: "Test Tracker for Stats",
      description: "Testing overview stats",
      settings: { topics: ["Technology"] },
      template_type: "news",
    });

    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Verify overview stats cards are present
    await expect(page.getByText(/custom trackers/i).first()).toBeVisible();
    await expect(page.getByText(/daily automation/i).first()).toBeVisible();
    await expect(page.getByText(/weekly automation/i).first()).toBeVisible();
    await expect(page.getByText(/flex credits/i).first()).toBeVisible();
  });

  test("should display custom trackers section", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create custom trackers
    const tracker1 = await db.createTracker(authenticatedUser.id, {
      title: "Custom Tracker 1",
      description: "First custom tracker",
      settings: { topics: ["AI"] },
      template_type: "news",
    });

    const tracker2 = await db.createTracker(authenticatedUser.id, {
      title: "Custom Tracker 2",
      description: "Second custom tracker",
      settings: { topics: ["Tech"] },
      template_type: "news",
    });

    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Verify section title
    await expect(
      page.getByRole("heading", { name: /my custom trackers/i })
    ).toBeVisible();

    // Verify tracker count
    await expect(page.getByText(/2 trackers/i)).toBeVisible();

    // Verify both trackers are displayed
    await expect(page.getByText("Custom Tracker 1")).toBeVisible();
    await expect(page.getByText("Custom Tracker 2")).toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker1.id);
    await db.deleteTracker(tracker2.id);
  });

  test("should display empty state when no custom trackers", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to trackers page (user has no trackers)
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Verify empty state message
    await expect(page.getByText(/no custom trackers yet/i)).toBeVisible();
    await expect(
      page.getByText(/create a custom tracker to stay updated/i)
    ).toBeVisible();

    // Verify "Create Tracker" link in empty state
    await expect(
      page.getByRole("link", { name: /create tracker/i }).first()
    ).toBeVisible();
  });

  test("should display followed curated trackers section", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create curated tracker and follow it
    const { tracker } = await db.createCuratedTracker({
      title: "Curated Tracker Test",
      description: "Testing followed trackers section",
      settings: { topics: ["Technology"] },
      template_type: "general_news",
      template_category: "Technology",
      createDigest: false,
    });

    await db.followTracker(authenticatedUser.id, tracker.id);

    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Verify section title
    await expect(
      page.getByRole("heading", { name: /following curated trackers/i })
    ).toBeVisible();

    // Verify tracker is displayed
    await expect(page.getByText("Curated Tracker Test")).toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should show empty state for followed trackers when none followed", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Verify empty state message
    await expect(
      page.getByText(/not following any curated trackers/i)
    ).toBeVisible();
    await expect(
      page.getByText(/browse expert-curated trackers/i)
    ).toBeVisible();

    // Verify "Browse Curated Trackers" link
    await expect(
      page.getByRole("link", { name: /browse curated trackers/i }).first()
    ).toBeVisible();
  });
});

test.describe("Trackers Page - Navigation", () => {
  test("should navigate to create tracker page", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Click "Create Tracker" link
    const createButton = page
      .getByRole("link", { name: /create tracker/i })
      .first();
    await createButton.click();

    // Wait for navigation (state-based: URL change + network idle)
    await waitForNavigation(page, /\/tracker\/create/i);
    await expect(page).toHaveURL(/\/tracker\/create/i);
  });

  test("should navigate to explore page", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Click "Browse Curated Trackers" link
    const browseButton = page
      .getByRole("link", {
        name: /browse curated trackers/i,
      })
      .first();
    await browseButton.click();

    // Wait for navigation (no hardcoded timeout - uses network idle state)
    await waitForNavigation(page, /\/explore/i);
    await expect(page).toHaveURL(/\/explore/i);
  });

  test("should navigate to digest when clicking View Latest Brief", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create tracker with digest
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Tracker with Digest",
      description: "Has a digest",
      settings: { topics: ["Tech"] },
      template_type: "news",
    });

    const digest = await db.createDigestForTracker(tracker.id, {
      status: "completed",
      content: {
        summary: "Test digest",
        developments: [],
      },
    });

    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Wait for tracker card to be visible
    await expect(page.getByText("Tracker with Digest")).toBeVisible();

    // Click "View Latest Brief" button
    const viewButton = page.getByRole("button", {
      name: /view latest brief/i,
    });
    await viewButton.click();

    // Wait for navigation to digest page
    await waitForNavigation(page, new RegExp(`/digest/${digest.id}`));
    await expect(page).toHaveURL(new RegExp(`/digest/${digest.id}`));

    // Cleanup
    await db.deleteTracker(tracker.id);
  });
});

test.describe("Trackers Page - Actions", () => {
  test("should open schedule dialog when clicking Change Schedule", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create tracker
    await db.createTracker(authenticatedUser.id, {
      title: "Schedule Test Tracker",
      description: "Testing schedule dialog",
      settings: { topics: ["Tech"] },
      template_type: "news",
    });

    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Click "Change Schedule" button
    const scheduleButton = page.getByRole("button", {
      name: /change schedule/i,
    });
    await scheduleButton.click();

    // Wait for dialog to open (state-based)
    await waitForDialog(page, "visible");
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify dialog title contains tracker name
    await expect(
      page.getByText(/schedule.*schedule test tracker/i)
    ).toBeVisible();

    // Verify schedule options are visible
    await expect(page.getByText(/daily/i).first()).toBeVisible();
    await expect(page.getByText(/weekly/i).first()).toBeVisible();
    await expect(page.getByText(/manual/i).first()).toBeVisible();
  });

  test("should show confirmation when clicking Delete", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create tracker
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Delete Test Tracker",
      description: "Will be deleted",
      settings: { topics: ["Test"] },
      template_type: "news",
    });

    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Get the "Delete" button
    const deleteButton = page.getByRole("button", { name: /^delete$/i });

    // Setup dialog handler BEFORE clicking (critical for avoiding race conditions)
    page.once("dialog", async (dialog) => {
      expect(dialog.type()).toBe("confirm");
      expect(dialog.message()).toContain("Delete Test Tracker");
      await dialog.dismiss(); // Dismiss to avoid actually deleting
    });

    // Click delete button - dialog will be handled by the listener above
    await deleteButton.click();

    // Verify tracker still exists (wasn't deleted since we dismissed the dialog)
    await page.reload();
    await waitForComponentLoad(page, "trackers");
    await expect(page.getByText("Delete Test Tracker")).toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should show confirmation when clicking Unfollow", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create and follow curated tracker
    const { tracker } = await db.createCuratedTracker({
      title: "Unfollow Test Tracker",
      description: "Will be unfollowed",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      template_category: "Technology",
      createDigest: false,
    });

    await db.followTracker(authenticatedUser.id, tracker.id);

    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Get the "Unfollow" button
    const unfollowButton = page.getByRole("button", { name: /unfollow/i });

    // Setup dialog handler BEFORE clicking (critical for avoiding race conditions)
    page.once("dialog", async (dialog) => {
      expect(dialog.type()).toBe("confirm");
      expect(dialog.message()).toContain("Unfollow Test Tracker");
      await dialog.dismiss(); // Dismiss to avoid actually unfollowing
    });

    // Click unfollow button - dialog will be handled by the listener above
    await unfollowButton.click();

    // Verify tracker is still followed (wasn't unfollowed since we dismissed the dialog)
    await page.reload();
    await waitForComponentLoad(page, "trackers");
    await expect(page.getByText("Unfollow Test Tracker")).toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });
});

test.describe("Trackers Page - Responsive Design", () => {
  test("should display correctly on mobile viewport", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE

    // Create a tracker
    await db.createTracker(authenticatedUser.id, {
      title: "Mobile Test Tracker",
      description: "Testing mobile layout",
      settings: { topics: ["Mobile"] },
      template_type: "news",
    });

    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Verify page loads
    await expect(
      page.getByRole("heading", { name: /my trackers/i })
    ).toBeVisible();

    // Verify tracker is visible
    await expect(page.getByText("Mobile Test Tracker")).toBeVisible();

    // Verify no horizontal scroll
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth
    );
    const clientWidth = await page.evaluate(
      () => document.documentElement.clientWidth
    );
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1); // Allow 1px tolerance
  });

  test("should display stats cards in single column on mobile", async ({
    page,
    authenticatedUser,
  }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Get the stats container by finding the grid with stat cards
    const statsContainer = page.locator(
      'div.grid:has([role="progressbar"])'
    ).first();

    // Stats should stack vertically on mobile (grid-cols-1)
    const containerClass = await statsContainer.getAttribute("class");
    expect(containerClass).toMatch(/grid-cols-1/);
  });
});

test.describe("Trackers Page - Error Handling", () => {
  test("should handle API errors gracefully", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to trackers page
    await page.goto("/trackers");

    // Intercept API call and return error
    await page.route("**/api/trackers/status", (route) => {
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          error: "Internal server error",
        }),
      });
    });

    // Reload page to trigger error
    await page.reload();
    await page.waitForLoadState("networkidle");

    // Verify error message is displayed
    await expect(
      page.getByText(/error.*failed to fetch trackers/i)
    ).toBeVisible({ timeout: 5000 });

    // Verify retry button is available
    await expect(page.getByRole("button", { name: /retry/i })).toBeVisible();
  });

  test("should redirect to login when unauthenticated", async ({ page }) => {
    // Navigate to home page first to establish context
    await page.goto("/");

    // Clear any existing sessions
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());

    // Try to navigate to trackers page
    await page.goto("/trackers");

    // Should redirect to login
    await page.waitForURL(/\/login/i, { timeout: 5000 });
    await expect(page).toHaveURL(/\/login/i);
  });
});
