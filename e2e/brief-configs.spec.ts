/**
 * Trackers Page E2E Tests
 *
 * Tests tracker management and navigation flows mapped to user-flow-map.md:
 * F1: Returning user → Watches (auto-redirect)
 * F2: Watches → View Brief → Signal Detail
 * F3: Watches → Explore → Follow Curated Watch
 * F4: Watches → Create Watch
 * F5: Watches → Generate Brief (manual)
 * E5: Watch creation (post-onboarding)
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import {
  waitForComponentLoad,
  waitForNavigation,
  waitForDialog,
} from "./helpers/wait";

test.describe("Trackers Page - Core Load [F1]", () => {
  // Flow: F1 — Returning user → Watches
  test("should load trackers page without errors [F1]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    await expect(
      page.getByRole("heading", { name: /my briefs/i }),
    ).toBeVisible();

    await expect(page.getByText(/error/i)).not.toBeVisible();
  });

  // Flow: F1 — Returning user → Watches (empty state)
  test("should display empty state when no custom trackers [F1]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    await expect(page.getByText(/no custom briefs yet/i)).toBeVisible();
    await expect(
      page.getByText(/create a custom brief to stay updated/i),
    ).toBeVisible();

    const customSectionHeader = page.getByTestId(
      "custom-briefs-section-header",
    );
    await expect(
      customSectionHeader.getByRole("link", { name: /create brief/i }),
    ).toBeVisible();
  });

  // Flow: F1 — Empty followed shelf state
  test("should show empty state for followed trackers when none followed [F1]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    await expect(
      page.getByText(/not following any curated briefs/i),
    ).toBeVisible();
    await expect(page.getByText(/browse expert-curated briefs/i)).toBeVisible();

    const followedSectionHeader = page.getByTestId(
      "followed-briefs-section-header",
    );
    await expect(
      followedSectionHeader.getByRole("link", { name: /browse briefs/i }),
    ).toBeVisible();
  });

  // Flow: F1 — Redirect to sign-in when unauthenticated
  test("should redirect to login when unauthenticated [F1]", async ({
    page,
  }) => {
    await page.goto("/");
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());

    await page.goto("/briefs");
    await page.waitForURL(/\/sign-in/i, { timeout: 5000 });
    await expect(page).toHaveURL(/\/sign-in/i);
  });
});

test.describe("Trackers Page - Navigation [F2][F3][F4]", () => {
  // Flow: F4 — Watches → Create Watch
  test("should navigate to create watch page [F4]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    const customSectionHeader = page.getByTestId(
      "custom-briefs-section-header",
    );
    const createButton = customSectionHeader.getByRole("link", {
      name: /create brief/i,
    });
    await createButton.click();

    await waitForNavigation(page, /\/brief\/create/i);
    await expect(page).toHaveURL(/\/brief\/create/i);
  });

  // Flow: F3 — Watches → Explore → Follow Curated Watch
  test("should navigate to explore page [F3]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    const followedSectionHeader = page.getByTestId(
      "followed-briefs-section-header",
    );
    const browseButton = followedSectionHeader.getByRole("link", {
      name: /browse briefs/i,
    });
    await browseButton.click();

    await waitForNavigation(page, /\/explore/i);
    await expect(page).toHaveURL(/\/explore/i);
  });

  // Flow: F2 — Watches → View Brief → Signal Detail
  test("should navigate to digest when clicking View Latest Brief [F2]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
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
        signals: [],
      },
    });

    try {
      await page.goto("/briefs");
      await waitForComponentLoad(page, "briefs");

      await expect(page.getByText("Tracker with Digest")).toBeVisible();

      const viewButton = page.getByRole("button", { name: /view brief/i });
      await viewButton.click();

      await waitForNavigation(page, new RegExp(`/brief/${digest.id}`));
      await expect(page).toHaveURL(new RegExp(`/brief/${digest.id}`));
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

test.describe("Trackers Page - Watch Display [E5]", () => {
  // Flow: E5 — Watch creation (post-onboarding)
  test("should display custom trackers section with created watches [E5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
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

    try {
      await page.goto("/briefs");
      await waitForComponentLoad(page, "briefs");

      await expect(
        page.getByRole("heading", { name: /my custom briefs/i }),
      ).toBeVisible();

      await expect(page.getByText("Custom Tracker 1")).toBeVisible();
      await expect(page.getByText("Custom Tracker 2")).toBeVisible();
    } finally {
      await db.deleteTracker(tracker1.id);
      await db.deleteTracker(tracker2.id);
    }
  });

  // Flow: E5 — Followed curated trackers appear on watches page
  test("should display followed curated trackers section [E5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const { tracker } = await db.createCuratedTracker({
      title: "Curated Tracker Test",
      description: "Testing followed trackers section",
      settings: { topics: ["Technology"] },
      template_type: "general_news",
      template_category: "Technology",
      createDigest: false,
    });

    await db.followTracker(authenticatedUser.id, tracker.id);

    try {
      await page.goto("/briefs");
      await waitForComponentLoad(page, "briefs");

      await expect(
        page.getByRole("heading", { name: /following curated briefs/i }),
      ).toBeVisible();

      await expect(page.getByText("Curated Tracker Test")).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

test.describe("Trackers Page - Schedule Dialog [F5]", () => {
  // Flow: F5 — Watches → Generate Brief (manual) via schedule dialog
  // TODO: "Change Schedule" button was removed from StatusTrackerCard. Now handled via SlotAssignmentDialog in automation-slots flow.
  test.skip("should open schedule dialog when clicking Change Schedule [F5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    await db.createTracker(authenticatedUser.id, {
      title: "Schedule Test Tracker",
      description: "Testing schedule dialog",
      settings: { topics: ["Tech"] },
      template_type: "news",
    });

    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    const scheduleButton = page.getByRole("button", {
      name: /change schedule/i,
    });
    await scheduleButton.click();

    await waitForDialog(page, "visible");
    await expect(page.getByRole("dialog")).toBeVisible();

    await expect(page.getByText(/daily/i).first()).toBeVisible();
    await expect(page.getByText(/weekly/i).first()).toBeVisible();
    await expect(page.getByText(/manual/i).first()).toBeVisible();
  });
});
