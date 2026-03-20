/**
 * Curated Watches E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * E4/F3: Explore → Follow path (followed curated watches on explore shelf)
 *
 * @group e2e
 *
 * IMPORTANT: Must use --workers=1 to avoid race conditions with database cleanup
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

test.describe("Curated Watches - Explore Follow Path [E4][F3]", () => {
  // Flow: E4/F3 — Explore → Follow path (followed brief configs in following shelf)
  test("followed curated brief configs appear in following shelf [E4][F3]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const briefConfig1 = await db.createCuratedBriefConfig({
      title: "E2E Curated Watch - Shelf Test 1",
      description: "Watch for AI policy changes in California",
      settings: {
        watchFor: "Watch for AI policy changes in California",
        whyItMatters: "We operate in California and must comply",
        industry: "Technology",
        actionsFor: "Legal Team",
        geographicFocus: "California",
      },
      template_type: "curated_watch",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    const briefConfig2 = await db.createCuratedBriefConfig({
      title: "E2E Curated Watch - Shelf Test 2",
      description: "Monitor EU GDPR updates and enforcement actions",
      settings: {
        watchFor: "Monitor EU GDPR updates and enforcement actions",
        whyItMatters: "Our company processes EU customer data",
        industry: "Technology",
        actionsFor: "Data Protection Officer",
        geographicFocus: "EU",
      },
      template_type: "curated_watch",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    try {
      await db.followBriefConfig(
        authenticatedUser.id,
        briefConfig1.briefConfig.id,
      );
      await db.followBriefConfig(
        authenticatedUser.id,
        briefConfig2.briefConfig.id,
      );

      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      const followingShelf = page.locator("[data-testid='following-shelf']");
      await expect(followingShelf).toBeVisible();

      await expect(followingShelf).toContainText("Following (2)");

      await expect(
        followingShelf.getByText("E2E Curated Watch - Shelf Test 1"),
      ).toBeVisible();
      await expect(
        followingShelf.getByText("E2E Curated Watch - Shelf Test 2"),
      ).toBeVisible();

      const viewAllLink = followingShelf.locator(
        "[data-testid='following-shelf-view-all']",
      );
      await expect(viewAllLink).toBeVisible();
      await expect(viewAllLink).toHaveAttribute("href", "/briefs");
    } finally {
      await db.unfollowBriefConfig(
        authenticatedUser.id,
        briefConfig1.briefConfig.id,
      );
      await db.unfollowBriefConfig(
        authenticatedUser.id,
        briefConfig2.briefConfig.id,
      );
      await db.deleteBriefConfig(briefConfig1.briefConfig.id);
      await db.deleteBriefConfig(briefConfig2.briefConfig.id);
    }
  });
});
