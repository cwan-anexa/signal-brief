/**
 * Watch Editing E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * E15: Watch edit flow
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForNavigation, waitForApiResponse } from "./helpers/wait";

test.describe("Watch Editing [E15]", () => {
  // Flow: E15 — Watch edit flow (navigate to edit page)
  test("should navigate to edit page from tracker card dropdown [E15]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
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

    await expect(page.getByText("Test Watch")).toBeVisible();

    const dropdownTrigger = page.getByRole("button", { name: /more/i }).first();
    await dropdownTrigger.click();

    const editWatchLink = page.getByText("Edit Watch");
    await editWatchLink.click();

    await page.waitForURL(`**/watch/${tracker.id}/edit`);
    await expect(page.getByTestId("edit-watch-loaded")).toBeVisible();

    await db.deleteTracker(tracker.id);
  });

  // Flow: E15 — Watch edit flow (pre-filled form)
  test("should load edit page with pre-filled data [E15]", async ({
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

    const titleInput = page.getByTestId("edit-title-input");
    await expect(titleInput).toHaveValue("AI Banking Watch");

    await expect(page.getByText("AI disruption in banking advisory services")).toBeVisible();
    await expect(page.getByText("Advisory revenue is 40% of our business")).toBeVisible();

    await db.deleteTracker(tracker.id);
  });

  // Flow: E15 — Watch edit flow (save changes)
  test("should save changes successfully [E15]", async ({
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

    const titleInput = page.getByTestId("edit-title-input");
    await titleInput.fill("Updated Watch Title");

    const watchForField = page.locator('textarea').filter({ hasText: /Original watchFor/i }).or(
      page.locator('textarea[placeholder*="watch"]')
    ).first();
    await watchForField.clear();
    await watchForField.fill("Updated watchFor description");

    const saveButton = page.getByRole("button", { name: /save changes/i });
    await saveButton.click();

    await expect(page.getByTestId("save-success-banner")).toBeVisible({
      timeout: 5000,
    });

    await expect(
      page.getByText(/changes saved successfully/i)
    ).toBeVisible();

    await db.deleteTracker(tracker.id);
  });
});
