/**
 * Follow/Unfollow E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * E4: Follow curated watch
 * E20: Unfollow curated watch
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { Page } from "@playwright/test";
import {
  waitForComponentLoad,
  waitForApiResponse,
  waitForButtonState,
} from "./helpers/wait";

async function navigateToTrackerDetail(
  page: Page,
  trackerId: string
): Promise<void> {
  await page.goto(`/explore/${trackerId}`);
  await waitForComponentLoad(page, "curated-tracker-detail");
}

test.describe("Follow Operations [E4]", () => {
  // Flow: E4 — Follow curated watch
  test("should follow tracker from detail page [E4]", async ({
    page,
    authenticatedUser,
    db,
    posthog,
  }) => {
    const { tracker } = await db.createCuratedTracker({
      title: "AI Safety Research",
      description: "Latest developments in AI safety and alignment",
      settings: { topics: ["AI", "Safety", "Research"] },
      template_type: "general_news",
      template_category: "Technology",
      createDigest: true,
    });

    await navigateToTrackerDetail(page, tracker.id);

    const followButton = page.getByRole("button", { name: /^follow$/i });
    await expect(followButton).toBeVisible();

    await followButton.click();

    await waitForApiResponse(page, `/api/explore/${tracker.id}/follow`);

    await expect(
      page.getByRole("button", { name: /following/i })
    ).toBeVisible();

    const subscription = await db.getSubscription(
      authenticatedUser.id,
      tracker.id
    );
    expect(subscription).not.toBeNull();
    expect(subscription?.user_id).toBe(authenticatedUser.id);
    expect(subscription?.tracker_id).toBe(tracker.id);

    // Flush PostHog (default 10s batch interval; flush immediately for test reliability)
    await page.evaluate(() => (window as any).posthog?.flush?.());
    await posthog.assertEvent("tracker_followed", {
      tracker_id: tracker.id,
      tracker_title: tracker.title,
      category: tracker.template_category,
      source: "detail_page",
    });

    await db.deleteTracker(tracker.id);
  });
});

test.describe("Unfollow Operations [E20]", () => {
  // Flow: E20 — Unfollow curated watch
  test("should unfollow tracker from detail page [E20]", async ({
    page,
    authenticatedUser,
    db,
    posthog,
  }) => {
    const { tracker } = await db.createCuratedTracker({
      title: "Climate Tech Innovations",
      description: "Breakthrough technologies addressing climate change",
      settings: { topics: ["Climate", "Technology", "Innovation"] },
      template_type: "general_news",
      template_category: "Science",
      createDigest: true,
    });

    await db.followTracker(authenticatedUser.id, tracker.id);

    await navigateToTrackerDetail(page, tracker.id);

    await waitForButtonState(
      page.getByRole("button", { name: /following/i }),
      "enabled"
    );

    const followingButton = page.getByRole("button", { name: /following/i });
    await expect(followingButton).toBeVisible();

    await followingButton.hover();
    await expect(
      page.getByRole("button", { name: /unfollow/i })
    ).toBeVisible();

    await followingButton.click();

    await expect(
      page.getByRole("button", { name: /^follow$/i })
    ).toBeVisible();

    await waitForApiResponse(page, `/api/explore/${tracker.id}/follow`);

    const subscription = await db.getSubscription(
      authenticatedUser.id,
      tracker.id
    );
    expect(subscription).toBeNull();

    // Flush PostHog (default 10s batch interval; flush immediately for test reliability)
    await page.evaluate(() => (window as any).posthog?.flush?.());
    await posthog.assertEvent("tracker_unfollowed", {
      tracker_id: tracker.id,
      tracker_title: tracker.title,
      category: tracker.template_category,
      source: "detail_page",
    });

    await db.deleteTracker(tracker.id);
  });
});
