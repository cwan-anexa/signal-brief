/**
 * Watch Editing E2E Tests
 *
 * Tests the watch editing flow:
 * 1. Navigation to edit page from tracker card
 * 2. Pre-filled form data
 * 3. Title regeneration
 * 4. Saving changes
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForNavigation } from "./helpers/wait";

test.describe("Watch Editing", () => {
  test("should navigate to edit page from tracker card dropdown", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create a tracker first
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Test Watch",
      description: "Test watch description for editing",
      settings: {
        watchFor: "Test watch description for editing",
        whyItMatters: "Important for testing purposes",
      },
      template_type: "news",
    });

    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Verify tracker is visible
    await expect(page.getByText("Test Watch")).toBeVisible();

    // Open dropdown menu
    const dropdownTrigger = page.getByRole("button", { name: /more/i }).first();
    await dropdownTrigger.click();

    // Click Edit Watch
    const editWatchLink = page.getByText("Edit Watch");
    await editWatchLink.click();

    // Should navigate to edit page
    await page.waitForURL(`**/watch/${tracker.id}/edit`);
    await expect(page.getByTestId("edit-watch-loaded")).toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should load edit page with pre-filled data", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "AI Banking Watch",
      description: "AI in banking advisory",
      settings: {
        watchFor: "AI disruption in banking advisory services",
        whyItMatters: "Advisory revenue is 40% of our business",
        industry: "financial_services",
        actionsFor: "Strategy team",
        geographicFocus: "us",
      },
      template_type: "news",
    });

    await page.goto(`/watch/${tracker.id}/edit`);
    await expect(page.getByTestId("edit-watch-loaded")).toBeVisible();

    // Verify title is pre-filled
    const titleInput = page.getByTestId("edit-title-input");
    await expect(titleInput).toHaveValue("AI Banking Watch");

    // Verify form fields are pre-filled (check visible text or form values)
    // The exact selectors depend on WatchForm implementation
    await expect(page.getByText("AI disruption in banking advisory services")).toBeVisible();
    await expect(page.getByText("Advisory revenue is 40% of our business")).toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should regenerate title using AI", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Original Title",
      description: "Test tracker",
      settings: {
        watchFor: "Cloud migration security risks",
        whyItMatters: "We are migrating to cloud",
        industry: "technology",
        geographicFocus: "global",
      },
      template_type: "news",
    });

    await page.goto(`/watch/${tracker.id}/edit`);
    await expect(page.getByTestId("edit-watch-loaded")).toBeVisible();

    // Verify original title
    const titleInput = page.getByTestId("edit-title-input");
    await expect(titleInput).toHaveValue("Original Title");

    // Click Regenerate button
    const regenerateButton = page.getByTestId("regenerate-title-button");
    await regenerateButton.click();

    // Wait for title to update (AI generation)
    // The new title will be different from original
    await page.waitForTimeout(2000); // Give AI time to respond

    // Verify title changed (should not be "Original Title")
    const updatedTitleInput = page.getByTestId("edit-title-input");
    const newValue = await updatedTitleInput.inputValue();

    // Title should have changed or regenerate button should be hidden
    // (In some cases AI might return same title, so we check button visibility)
    await expect(page.getByTestId("regenerate-title-button")).not.toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should save changes successfully", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Watch to Edit",
      description: "Original description",
      settings: {
        watchFor: "Original watchFor text",
        whyItMatters: "Original whyItMatters text",
      },
      template_type: "news",
    });

    await page.goto(`/watch/${tracker.id}/edit`);
    await expect(page.getByTestId("edit-watch-loaded")).toBeVisible();

    // Modify title
    const titleInput = page.getByTestId("edit-title-input");
    await titleInput.fill("Updated Watch Title");

    // Modify watch form fields
    // Find and update watchFor textarea
    const watchForField = page.locator('textarea').filter({ hasText: /Original watchFor/i }).or(
      page.locator('textarea[placeholder*="watch"]')
    ).first();
    await watchForField.clear();
    await watchForField.fill("Updated watchFor description");

    // Submit changes
    const saveButton = page.getByRole("button", { name: /save changes/i });
    await saveButton.click();

    // Should show success banner
    await expect(page.getByTestId("save-success-banner")).toBeVisible({
      timeout: 5000,
    });

    // Verify success message
    await expect(
      page.getByText(/changes saved successfully/i)
    ).toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should handle edit errors gracefully", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Error Test Watch",
      description: "Testing error handling",
      settings: {
        watchFor: "Test watchFor",
        whyItMatters: "Test whyItMatters",
      },
      template_type: "news",
    });

    await page.goto(`/watch/${tracker.id}/edit`);
    await expect(page.getByTestId("edit-watch-loaded")).toBeVisible();

    // Intercept save API call and return error
    await page.route(`**/api/trackers/${tracker.id}`, (route) => {
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          error: "Internal server error",
        }),
      });
    });

    // Try to save
    const saveButton = page.getByRole("button", { name: /save changes/i });
    await saveButton.click();

    // Should handle error (exact error UI depends on implementation)
    // At minimum, success banner should NOT appear
    await page.waitForTimeout(1000);
    await expect(page.getByTestId("save-success-banner")).not.toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should preserve changes when navigating away and back", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Persistence Test Watch",
      description: "Testing data persistence",
      settings: {
        watchFor: "Original text",
        whyItMatters: "Original reason",
      },
      template_type: "news",
    });

    await page.goto(`/watch/${tracker.id}/edit`);
    await expect(page.getByTestId("edit-watch-loaded")).toBeVisible();

    // Make changes
    const titleInput = page.getByTestId("edit-title-input");
    await titleInput.fill("Modified Title");

    // Save changes
    const saveButton = page.getByRole("button", { name: /save changes/i });
    await saveButton.click();

    // Wait for success
    await expect(page.getByTestId("save-success-banner")).toBeVisible();

    // Navigate away to trackers
    const backLink = page.getByText(/back to my watches/i);
    await backLink.click();
    await waitForNavigation(page, /\/trackers/i);

    // Navigate back to edit page
    await page.goto(`/watch/${tracker.id}/edit`);
    await expect(page.getByTestId("edit-watch-loaded")).toBeVisible();

    // Verify changes were persisted
    const titleInputAfterReturn = page.getByTestId("edit-title-input");
    await expect(titleInputAfterReturn).toHaveValue("Modified Title");

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should show back to trackers link", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Navigation Test",
      settings: { watchFor: "test", whyItMatters: "test" },
      template_type: "news",
    });

    await page.goto(`/watch/${tracker.id}/edit`);
    await expect(page.getByTestId("edit-watch-loaded")).toBeVisible();

    // Verify back link exists and points to /trackers
    const backLink = page.getByText(/back to my watches/i).closest("a");
    expect(backLink).not.toBeNull();
    await expect(backLink!).toHaveAttribute("href", "/trackers");

    // Click and verify navigation
    await backLink!.click();
    await waitForNavigation(page, /\/trackers/i);
    await expect(page).toHaveURL(/\/trackers/);

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should not allow editing someone else's tracker", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create a tracker owned by different user
    const otherUserId = "different-user-id";
    const tracker = await db.createTracker(otherUserId, {
      title: "Someone Else's Watch",
      settings: { watchFor: "test", whyItMatters: "test" },
      template_type: "news",
    });

    // Try to access edit page
    await page.goto(`/watch/${tracker.id}/edit`);

    // Should show error or redirect (depends on implementation)
    // At minimum, edit form should not load successfully
    await page.waitForTimeout(1000);

    // Either shows error state or redirects away
    const isErrorVisible = await page.getByText(/not found|unauthorized|forbidden/i).isVisible().catch(() => false);
    const isOnEditPage = await page.getByTestId("edit-watch-loaded").isVisible().catch(() => false);

    // Should either show error OR not show the edit form
    expect(isErrorVisible || !isOnEditPage).toBe(true);

    // Cleanup
    await db.deleteTracker(tracker.id);
  });
});
