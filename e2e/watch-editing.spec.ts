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

    try {
      await page.goto("/briefs");
      await waitForComponentLoad(page, "briefs");

      await expect(page.getByText("Test Watch", { exact: true }).first()).toBeVisible();

      const dropdownTrigger = page.getByRole("button", { name: /brief actions/i }).first();
      await dropdownTrigger.click();

      const editWatchLink = page.getByText("Edit Brief");
      await editWatchLink.click();

      await page.waitForURL(`**/brief/${tracker.id}/edit`);
      await expect(page.getByTestId("edit-watch-loaded").first()).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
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

    try {
      await page.goto(`/brief/${tracker.id}/edit`);
      await expect(page.getByTestId("edit-watch-loaded").first()).toBeVisible();

      const titleInput = page.getByTestId("edit-title-input");
      await expect(titleInput).toHaveValue("AI Banking Watch");

      await expect(page.getByText("AI disruption in banking advisory services")).toBeVisible();
      await expect(page.getByText("Advisory revenue is 40% of our business")).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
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
        watchFor: "Original watchFor text here",
        whyItMatters: "Original whyItMatters text here",
      },
      template_type: "news",
    });

    try {
      await page.goto(`/brief/${tracker.id}/edit`);
      const main = page.getByRole("main");
      await expect(main.getByTestId("edit-watch-loaded")).toBeVisible();

      const titleInput = main.getByTestId("edit-title-input");
      await titleInput.fill("Updated Watch Title");

      const watchForField = main.getByTestId("watch-for-textarea");
      await watchForField.clear();
      await watchForField.fill("Updated watchFor description text");

      const saveButton = main.getByRole("button", { name: /save changes/i });
      await saveButton.click();

      await expect(main.getByTestId("save-success-banner")).toBeVisible({
        timeout: 5000,
      });

      await expect(
        main.getByText(/changes saved successfully/i)
      ).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});
