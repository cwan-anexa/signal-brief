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
  await waitForComponentLoad(page, "curated-brief-detail");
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

    try {
      await navigateToTrackerDetail(page, tracker.id);

      // Wait for FollowButton to finish its idle/loading initialisation before asserting
      const followButton = page.getByRole("button", { name: /^follow$/i });
      await waitForButtonState(followButton, "enabled");
      await expect(followButton).toBeVisible();

      // Set up response listener BEFORE clicking to avoid race condition
      const followResponse = waitForApiResponse(page, `/api/explore/${tracker.id}/follow`);
      await followButton.click();
      await followResponse;

      // Move cursor away from button so hover state doesn't show "Unfollow"
      await page.mouse.move(0, 0);

      // React state update after API response may take a render cycle; explicit timeout
      await expect(
        page.getByRole("button", { name: /following/i })
      ).toBeVisible({ timeout: 10000 });

      const subscription = await db.getSubscription(
        authenticatedUser.id,
        tracker.id
      );
      expect(subscription).not.toBeNull();
      expect(subscription?.user_id).toBe(authenticatedUser.id);
      expect(subscription?.brief_id).toBe(tracker.id);

      // Flush PostHog (default 10s batch interval; flush immediately for test reliability)
      await page.evaluate(() => (window as any).posthog?.flush?.());
      await posthog.assertEvent("brief_followed", {
        brief_id: tracker.id,
        brief_title: tracker.title,
        category: tracker.template_category,
        source: "detail_page",
      });
    } finally {
      await db.deleteTracker(tracker.id);
    }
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

    try {
      // Navigate to tracker detail and follow via UI click (not db.followTracker).
      // This avoids relying on the browser-side Supabase subscription check which
      // requires the Clerk→Supabase JWT template to be configured correctly for
      // test users. Using the UI follow path matches the actual user flow and
      // ensures the component state reflects "following" via React state (not a DB re-query).
      await navigateToTrackerDetail(page, tracker.id);

      const followButton = page.getByRole("button", { name: /^follow$/i });
      await waitForButtonState(followButton, "enabled");

      // Set up response listener BEFORE clicking to avoid race condition
      const followResponsePromise = waitForApiResponse(page, `/api/explore/${tracker.id}/follow`);
      await followButton.click();
      await followResponsePromise;
      // Move cursor away so hover state doesn't show "Unfollow"
      await page.mouse.move(0, 0);
      const followingButton = page.getByRole("button", { name: /following/i });
      await expect(followingButton).toBeVisible({ timeout: 10000 });

      // Now unfollow: hover to reveal "Unfollow" text, then click
      await followingButton.hover();
      const unfollowButton = page.getByRole("button", { name: /unfollow/i });
      await expect(unfollowButton).toBeVisible();

      // Set up response listener BEFORE clicking to avoid race condition
      const unfollowResponsePromise = waitForApiResponse(page, `/api/explore/${tracker.id}/follow`);
      await unfollowButton.click();
      await unfollowResponsePromise;
      await expect(
        page.getByRole("button", { name: /^follow$/i })
      ).toBeVisible({ timeout: 10000 });

      const subscription = await db.getSubscription(
        authenticatedUser.id,
        tracker.id
      );
      expect(subscription).toBeNull();

      // Flush PostHog (default 10s batch interval; flush immediately for test reliability)
      await page.evaluate(() => (window as any).posthog?.flush?.());
      await posthog.assertEvent("brief_unfollowed", {
        brief_id: tracker.id,
        brief_title: tracker.title,
        category: tracker.template_category,
        source: "detail_page",
      });
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});
