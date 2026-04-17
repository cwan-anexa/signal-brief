/**
 * Explore Page E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * E4/F3: Explore + follow curated watch
 * A6: Anonymous deep drill (view brief config detail without auth)
 * A7: Follow → sign-in redirect
 *
 * NOTE: Run with --workers=1 to avoid race conditions with database cleanup:
 *   pnpm exec playwright test e2e/explore.spec.ts --workers=1
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { test as baseTest, expect as baseExpect } from "@playwright/test";
import { waitForComponentLoad } from "./helpers/wait";

// Flow: A6 — Anonymous deep drill (view explore page without auth)
baseTest.describe("Explore Page - Anonymous [A6]", () => {
  baseTest("should load page with core UI elements [A6]", async ({ page }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    await baseExpect(
      page.locator("[data-testid='explore-loaded']"),
    ).toBeVisible();

    const searchInput = page.locator("[data-testid='explore-search-input']");
    await baseExpect(searchInput).toBeVisible();

    const categoryPills = page.locator("[data-testid='category-pills']");
    await baseExpect(categoryPills).toBeVisible();

    const briefConfigGrid = page.locator("[data-testid='explore-brief-grid']");
    await baseExpect(briefConfigGrid).toBeVisible();
  });

  // Flow: A6 — Anonymous users see sign-up CTA banner
  baseTest("should show anonymous banner [A6]", async ({ page }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    const anonBanner = page.locator("[data-testid='explore-anon-banner']");
    await baseExpect(anonBanner).toBeVisible();

    const ctaLink = anonBanner.locator("a");
    await baseExpect(ctaLink).toHaveAttribute(
      "href",
      "/sign-up?redirect_url=%2Fexplore",
    );
  });

  // Flow: A7 — Follow → sign-in redirect (anonymous user tries to follow)
  baseTest(
    "should show anonymous variant in bottom CTA linking to sign-up [A7]",
    async ({ page }) => {
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      const bottomCta = page.locator("[data-testid='explore-bottom-cta']");
      await baseExpect(bottomCta).toBeVisible();

      const ctaButton = bottomCta.locator(
        "[data-testid='explore-bottom-cta-button']",
      );
      await baseExpect(ctaButton).toBeVisible();
      await baseExpect(ctaButton).toContainText("Get Started Free");
      await baseExpect(ctaButton).toHaveAttribute(
        "href",
        "/sign-up?redirect_url=%2Fexplore",
      );
    },
  );
});

// Flow: E4/F3 — Explore + follow curated watch (authenticated)
test.describe("Explore Page - Authenticated [E4][F3]", () => {
  // Flow: E4/F3 — Follow → following shelf visible
  test("should show following shelf with followed brief configs [E4][F3]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const briefConfig1 = await db.createCuratedBriefConfig({
      title: "E2E Followed Brief Config 1",
      description: "First followed brief config",
      settings: { topics: ["AI"] },
      template_type: "general_news",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    const briefConfig2 = await db.createCuratedBriefConfig({
      title: "E2E Followed Brief Config 2",
      description: "Second followed brief config",
      settings: { topics: ["Finance"] },
      template_type: "general_news",
      template_category: "Finance",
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

      const viewAllLink = followingShelf.locator(
        "[data-testid='following-shelf-view-all']",
      );
      await expect(viewAllLink).toBeVisible();
      await expect(viewAllLink).toHaveAttribute("href", "/briefs");

      await expect(
        followingShelf.getByText("E2E Followed Brief Config 1"),
      ).toBeVisible();
      await expect(
        followingShelf.getByText("E2E Followed Brief Config 2"),
      ).toBeVisible();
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

  // Flow: F3 — Authenticated bottom CTA links to create brief config
  test("should show authenticated variant in bottom CTA [F3]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    const bottomCta = page.locator("[data-testid='explore-bottom-cta']");
    await expect(bottomCta).toBeVisible();

    const ctaButton = bottomCta.locator(
      "[data-testid='explore-bottom-cta-button']",
    );
    await expect(ctaButton).toBeVisible();
    await expect(ctaButton).toContainText("Create Your Brief");
    await expect(ctaButton).toHaveAttribute("href", "/briefs");
  });
});
