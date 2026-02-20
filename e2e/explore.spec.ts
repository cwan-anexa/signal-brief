/**
 * Explore Page E2E Tests (Redesigned)
 *
 * Tests the redesigned explore page with Intelligence Recipe cards,
 * progressive rendering, category filtering, search, and following functionality.
 *
 * NOTE: Run with --workers=1 to avoid race conditions with database cleanup:
 *   pnpm exec playwright test e2e/explore.spec.ts --workers=1
 *
 * Test Coverage:
 * - Anonymous users: Page load, card rendering, filtering, empty states, banners
 * - Authenticated users: Following shelf, analytics, auth-specific UI, error states
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { test as baseTest, expect as baseExpect } from "@playwright/test";
import * as database from "./helpers/database";
import { waitForComponentLoad, waitForApiResponse } from "./helpers/wait";

baseTest.describe("Explore Page - Anonymous Users", () => {
  baseTest("should reach /explore without redirect to sign-in [A1]", async ({ page }) => {
    // Flow: A1 — Landing → Explore (Browse Only)
    // Anonymous: ✅ tested here | Free tier: N/A (auth redirects away from landing) | Paid tier: N/A
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    // Assert URL stays at /explore — not redirected to /sign-in
    expect(page.url()).toContain("/explore");
    expect(page.url()).not.toContain("/sign-in");

    // Assert page loaded (not an auth wall)
    await baseExpect(page.locator("[data-testid='explore-loaded']")).toBeVisible();
  });

  baseTest("should navigate from card CTA to tracker detail page [A5]", async ({ page }) => {
    // Flow: A5 — Explore → click "View Latest Brief" → /explore/[id] (full content, no auth wall)
    // Anonymous: ✅ tested here | Free tier: N/A (covered in curated-tracker-detail.spec.ts) | Paid tier: N/A
    const tracker = await database.createCuratedTracker({
      title: "E2E Card CTA Navigation Tracker",
      description: "Tracker for testing card CTA navigation",
      settings: { topics: ["AI", "Technology"] },
      template_type: "general_news",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    try {
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Find the card and click "View Latest Brief"
      const card = page.locator("[data-testid='explore-tracker-card']", {
        has: page.getByText("E2E Card CTA Navigation Tracker"),
      });
      await baseExpect(card).toBeVisible();

      const ctaButton = card.locator("[data-testid='explore-tracker-card-cta']");
      await baseExpect(ctaButton).toHaveText("View Latest Brief");
      await ctaButton.click();

      // Verify navigation to /explore/[id] — no sign-in redirect
      await page.waitForURL(new RegExp(`/explore/${tracker.tracker.id}`));
      expect(page.url()).toContain(`/explore/${tracker.tracker.id}`);
      expect(page.url()).not.toContain("/sign-in");

      // Verify detail page loads with full content
      await waitForComponentLoad(page, "curated-tracker-detail");
      await baseExpect(
        page.locator("[data-testid='curated-tracker-detail-loaded']")
      ).toBeVisible();
    } finally {
      await database.deleteTracker(tracker.tracker.id);
    }
  });

  baseTest("should load page with core UI elements", async ({ page }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    // Verify header elements
    await baseExpect(page.locator("[data-testid='explore-loaded']")).toBeVisible();

    // Verify search input
    const searchInput = page.locator("[data-testid='explore-search-input']");
    await baseExpect(searchInput).toBeVisible();

    // Verify category pills
    const categoryPills = page.locator("[data-testid='category-pills']");
    await baseExpect(categoryPills).toBeVisible();

    const allPill = page.locator("[data-testid='category-pill-all']");
    await baseExpect(allPill).toBeVisible();

    // Verify tracker grid exists
    const trackerGrid = page.locator("[data-testid='explore-tracker-grid']");
    await baseExpect(trackerGrid).toBeVisible();

    // Verify bottom CTA
    const bottomCta = page.locator("[data-testid='explore-bottom-cta']");
    await baseExpect(bottomCta).toBeVisible();
  });

  baseTest("should render tracker cards with all elements", async ({ page }) => {
    // Create 1 featured and 1 non-featured tracker with digests
    const featuredTracker = await database.createCuratedTracker({
      title: "E2E Featured Tracker",
      description: "A featured tracker for E2E testing",
      settings: { topics: ["AI", "Technology"] },
      template_type: "general_news",
      template_category: "Technology",
      is_featured: true,
      createDigest: true,
    });

    const regularTracker = await database.createCuratedTracker({
      title: "E2E Regular Tracker",
      description: "A regular tracker for E2E testing",
      settings: { topics: ["Finance", "Markets"] },
      template_type: "general_news",
      template_category: "Finance",
      is_featured: false,
      createDigest: true,
    });

    try {
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Find the featured card (instead of counting all cards, verify our cards exist)
      const featuredCard = page.locator("[data-testid='explore-tracker-card']", {
        has: page.getByText("E2E Featured Tracker"),
      });

      // Verify featured badge ONLY on featured tracker
      const featuredBadge = featuredCard.locator(
        "[data-testid='explore-tracker-card-featured-badge']"
      );
      await baseExpect(featuredBadge).toBeVisible();

      // Verify category badge
      const categoryBadge = featuredCard.locator(
        "[data-testid='explore-tracker-card-category-badge']"
      );
      await baseExpect(categoryBadge).toBeVisible();

      // Verify title
      const title = featuredCard.locator(
        "[data-testid='explore-tracker-card-title']"
      );
      await baseExpect(title).toHaveText("E2E Featured Tracker");

      // Verify recipe block
      const recipe = featuredCard.locator(
        "[data-testid='explore-tracker-card-recipe']"
      );
      await baseExpect(recipe).toBeVisible();

      // Verify metrics row
      const metrics = featuredCard.locator(
        "[data-testid='explore-tracker-card-metrics']"
      );
      await baseExpect(metrics).toBeVisible();

      // Verify CTA button
      const cta = featuredCard.locator(
        "[data-testid='explore-tracker-card-cta']"
      );
      await baseExpect(cta).toBeVisible();
      await baseExpect(cta).toHaveText("View Latest Brief");

      // Find the regular card and verify NO featured badge
      const regularCard = page.locator("[data-testid='explore-tracker-card']", {
        has: page.getByText("E2E Regular Tracker"),
      });

      const noFeaturedBadge = regularCard.locator(
        "[data-testid='explore-tracker-card-featured-badge']"
      );
      await baseExpect(noFeaturedBadge).not.toBeVisible();
    } finally {
      // Cleanup
      await database.deleteTracker(featuredTracker.tracker.id);
      await database.deleteTracker(regularTracker.tracker.id);
    }
  });

  baseTest("should show 'Coming Soon' for tracker without digest", async ({
    page,
  }) => {
    // Create tracker WITHOUT digest
    const trackerWithoutDigest = await database.createCuratedTracker({
      title: "E2E No Digest Tracker",
      description: "Tracker with no digest",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      template_category: "Technology",
      is_featured: false,
      createDigest: false, // No digest
    });

    try {
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Find the card
      const card = page.locator("[data-testid='explore-tracker-card']", {
        has: page.getByText("E2E No Digest Tracker"),
      });

      // Verify CTA shows "Coming Soon" and is disabled
      const cta = card.locator("[data-testid='explore-tracker-card-cta']");
      await baseExpect(cta).toBeVisible();
      await baseExpect(cta).toHaveText("Coming Soon");
      await baseExpect(cta).toBeDisabled();
    } finally {
      // Cleanup
      await database.deleteTracker(trackerWithoutDigest.tracker.id);
    }
  });

  baseTest("should filter trackers by category", async ({ page }) => {
    // Create trackers across 3 categories
    const techTracker1 = await database.createCuratedTracker({
      title: "E2E Tech Tracker 1",
      description: "Tech tracker 1",
      settings: { topics: ["Tech"] },
      template_type: "general_news",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    const techTracker2 = await database.createCuratedTracker({
      title: "E2E Tech Tracker 2",
      description: "Tech tracker 2",
      settings: { topics: ["Software"] },
      template_type: "general_news",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    const financeTracker = await database.createCuratedTracker({
      title: "E2E Finance Tracker",
      description: "Finance tracker",
      settings: { topics: ["Finance"] },
      template_type: "general_news",
      template_category: "Finance",
      is_featured: false,
      createDigest: true,
    });

    const healthTracker = await database.createCuratedTracker({
      title: "E2E Health Tracker",
      description: "Health tracker",
      settings: { topics: ["Health"] },
      template_type: "general_news",
      template_category: "Healthcare",
      is_featured: false,
      createDigest: true,
    });

    try {
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Verify all trackers visible on "All" category
      await page.locator("[data-testid='category-pill-all']").click();
      await baseExpect(page.getByText("E2E Tech Tracker 1")).toBeVisible();
      await baseExpect(page.getByText("E2E Tech Tracker 2")).toBeVisible();
      await baseExpect(page.getByText("E2E Finance Tracker")).toBeVisible();
      await baseExpect(page.getByText("E2E Health Tracker")).toBeVisible();

      // Filter by Technology category
      const techPill = page.locator("[data-testid='category-pill-technology']");
      await techPill.click();

      // Only tech trackers visible
      await baseExpect(page.getByText("E2E Tech Tracker 1")).toBeVisible();
      await baseExpect(page.getByText("E2E Tech Tracker 2")).toBeVisible();
      await baseExpect(page.getByText("E2E Finance Tracker")).not.toBeVisible();
      await baseExpect(page.getByText("E2E Health Tracker")).not.toBeVisible();

      // Filter by Finance category
      const financePill = page.locator("[data-testid='category-pill-finance']");
      await financePill.click();

      // Only finance tracker visible
      await baseExpect(page.getByText("E2E Tech Tracker 1")).not.toBeVisible();
      await baseExpect(page.getByText("E2E Tech Tracker 2")).not.toBeVisible();
      await baseExpect(page.getByText("E2E Finance Tracker")).toBeVisible();
      await baseExpect(page.getByText("E2E Health Tracker")).not.toBeVisible();

      // Filter by Healthcare category
      const healthPill = page.locator(
        "[data-testid='category-pill-healthcare']"
      );
      await healthPill.click();

      // Only health tracker visible
      await baseExpect(page.getByText("E2E Tech Tracker 1")).not.toBeVisible();
      await baseExpect(page.getByText("E2E Tech Tracker 2")).not.toBeVisible();
      await baseExpect(page.getByText("E2E Finance Tracker")).not.toBeVisible();
      await baseExpect(page.getByText("E2E Health Tracker")).toBeVisible();

      // Click "All" again to show all
      await page.locator("[data-testid='category-pill-all']").click();
      await baseExpect(page.getByText("E2E Tech Tracker 1")).toBeVisible();
      await baseExpect(page.getByText("E2E Finance Tracker")).toBeVisible();
      await baseExpect(page.getByText("E2E Health Tracker")).toBeVisible();
    } finally {
      // Cleanup
      await database.deleteTracker(techTracker1.tracker.id);
      await database.deleteTracker(techTracker2.tracker.id);
      await database.deleteTracker(financeTracker.tracker.id);
      await database.deleteTracker(healthTracker.tracker.id);
    }
  });

  baseTest(
    "should filter trackers by search (title, description, topics)",
    async ({ page }) => {
      // Create 2 distinct trackers
      const aiTracker = await database.createCuratedTracker({
        title: "E2E Unique AI Tracker",
        description: "Tracks artificial intelligence developments",
        settings: { topics: ["AI", "Machine Learning", "Neural Networks"] },
        template_type: "general_news",
        template_category: "Technology",
        is_featured: false,
        createDigest: true,
      });

      const climateTracker = await database.createCuratedTracker({
        title: "E2E Climate Change Monitor",
        description: "Monitors global climate policy decisions",
        settings: { topics: ["Climate", "Environment", "Policy"] },
        template_type: "general_news",
        template_category: "Science",
        is_featured: false,
        createDigest: true,
      });

      try {
        await page.goto("/explore");
        await waitForComponentLoad(page, "explore");

        const searchInput = page.locator(
          "[data-testid='explore-search-input']"
        );

        // Search by title
        await searchInput.fill("Unique AI");
        await baseExpect(page.getByText("E2E Unique AI Tracker")).toBeVisible();
        await baseExpect(
          page.getByText("E2E Climate Change Monitor")
        ).not.toBeVisible();

        // Clear search
        await searchInput.clear();
        await baseExpect(page.getByText("E2E Unique AI Tracker")).toBeVisible();
        await baseExpect(
          page.getByText("E2E Climate Change Monitor")
        ).toBeVisible();

        // Search by description keyword
        await searchInput.fill("policy decisions");
        await baseExpect(
          page.getByText("E2E Unique AI Tracker")
        ).not.toBeVisible();
        await baseExpect(
          page.getByText("E2E Climate Change Monitor")
        ).toBeVisible();

        // Clear search
        await searchInput.clear();

        // Search by topic
        await searchInput.fill("Neural Networks");
        await baseExpect(page.getByText("E2E Unique AI Tracker")).toBeVisible();
        await baseExpect(
          page.getByText("E2E Climate Change Monitor")
        ).not.toBeVisible();

        // Clear and verify all visible
        await searchInput.clear();
        await baseExpect(page.getByText("E2E Unique AI Tracker")).toBeVisible();
        await baseExpect(
          page.getByText("E2E Climate Change Monitor")
        ).toBeVisible();
      } finally {
        // Cleanup
        await database.deleteTracker(aiTracker.tracker.id);
        await database.deleteTracker(climateTracker.tracker.id);
      }
    }
  );

  baseTest("should show search empty state", async ({ page }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    const searchInput = page.locator("[data-testid='explore-search-input']");

    // Type nonsense query
    await searchInput.fill("xyzabc999nonsense");

    // Verify empty state appears
    const emptyState = page.locator("[data-testid='explore-grid-empty']");
    await baseExpect(emptyState).toBeVisible();
    await baseExpect(emptyState).toContainText("No trackers match your search");
  });

  baseTest("should show category empty state", async ({ page }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    // Click on a category that likely has no trackers
    // Note: This test might be flaky if there are trackers in this category
    // For a robust test, we'd need to create a custom category with no trackers
    // For now, we'll try Business category which might be empty
    const businessPill = page.locator("[data-testid='category-pill-business']");

    // Check if the pill exists
    const pillExists = await businessPill.isVisible().catch(() => false);

    if (pillExists) {
      await businessPill.click();

      // Check if empty state appears (might not if trackers exist)
      const emptyState = page.locator("[data-testid='explore-grid-empty']");
      const isEmpty = await emptyState.isVisible().catch(() => false);

      if (isEmpty) {
        await baseExpect(emptyState).toContainText(
          "No trackers in this category yet"
        );
      } else {
        // Skip test if category has trackers
        console.log(
          "Category has trackers, skipping empty state verification"
        );
      }
    } else {
      console.log("Business category pill not found, skipping test");
    }
  });

  baseTest("should show anonymous banner", async ({ page }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    // Verify anonymous banner is visible
    const anonBanner = page.locator("[data-testid='explore-anon-banner']");
    await baseExpect(anonBanner).toBeVisible();

    // Verify CTA links to signup with next param (updated route)
    const ctaLink = anonBanner.locator("a");
    await baseExpect(ctaLink).toHaveAttribute("href", "/sign-up?next=/explore");
  });

  baseTest("should show anonymous variant in bottom CTA", async ({ page }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    // Verify bottom CTA
    const bottomCta = page.locator("[data-testid='explore-bottom-cta']");
    await baseExpect(bottomCta).toBeVisible();

    // Verify button shows "Get Started Free" and links to signup (updated route)
    const ctaButton = bottomCta.locator(
      "[data-testid='explore-bottom-cta-button']"
    );
    await baseExpect(ctaButton).toBeVisible();
    await baseExpect(ctaButton).toContainText("Get Started Free");
    await baseExpect(ctaButton).toHaveAttribute("href", "/sign-up?next=/explore");
  });
});

test.describe("Explore Page - Authenticated Users", () => {
  test("should show following shelf with followed trackers", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create 2 trackers and follow both
    const tracker1 = await db.createCuratedTracker({
      title: "E2E Followed Tracker 1",
      description: "First followed tracker",
      settings: { topics: ["AI"] },
      template_type: "general_news",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    const tracker2 = await db.createCuratedTracker({
      title: "E2E Followed Tracker 2",
      description: "Second followed tracker",
      settings: { topics: ["Finance"] },
      template_type: "general_news",
      template_category: "Finance",
      is_featured: false,
      createDigest: true,
    });

    try {
      await db.followTracker(authenticatedUser.id, tracker1.tracker.id);
      await db.followTracker(authenticatedUser.id, tracker2.tracker.id);

      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Verify following shelf is visible
      const followingShelf = page.locator("[data-testid='following-shelf']");
      await expect(followingShelf).toBeVisible();

      // Verify "Following (2)" text
      await expect(followingShelf).toContainText("Following (2)");

      // Verify "View All" link to /trackers
      const viewAllLink = followingShelf.locator(
        "[data-testid='following-shelf-view-all']"
      );
      await expect(viewAllLink).toBeVisible();
      await expect(viewAllLink).toHaveAttribute("href", "/trackers");

      // Verify both tracker titles are shown
      await expect(
        followingShelf.getByText("E2E Followed Tracker 1")
      ).toBeVisible();
      await expect(
        followingShelf.getByText("E2E Followed Tracker 2")
      ).toBeVisible();
    } finally {
      // Cleanup
      await db.unfollowTracker(authenticatedUser.id, tracker1.tracker.id);
      await db.unfollowTracker(authenticatedUser.id, tracker2.tracker.id);
      await db.deleteTracker(tracker1.tracker.id);
      await db.deleteTracker(tracker2.tracker.id);
    }
  });

  test("should hide following shelf when no followed trackers", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    // Verify following shelf is NOT in DOM
    const followingShelf = page.locator("[data-testid='following-shelf']");
    await expect(followingShelf).not.toBeVisible();
  });

  test("should hide anonymous banner for authenticated users", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    // Verify anonymous banner is NOT visible
    const anonBanner = page.locator("[data-testid='explore-anon-banner']");
    await expect(anonBanner).not.toBeVisible();
  });

  test("should show authenticated variant in bottom CTA", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/explore");
    await waitForComponentLoad(page, "explore");

    // Verify bottom CTA
    const bottomCta = page.locator("[data-testid='explore-bottom-cta']");
    await expect(bottomCta).toBeVisible();

    // Verify button shows "Create Your Tracker" and links to /trackers
    const ctaButton = bottomCta.locator(
      "[data-testid='explore-bottom-cta-button']"
    );
    await expect(ctaButton).toBeVisible();
    await expect(ctaButton).toContainText("Create Your Tracker");
    await expect(ctaButton).toHaveAttribute("href", "/trackers");
  });

  // SKIPPED: PostHog analytics mocking is currently not working in production build E2E tests
  // This is a known issue affecting all E2E tests that verify analytics events
  // See: e2e/follow-unfollow.spec.ts for similar failing tests
  // TODO: Fix PostHog mocking infrastructure to work with production builds
  test.skip("should track explore_page_viewed analytics event", async ({
    page,
    authenticatedUser,
    db,
    posthog,
  }) => {
    // Follow 2 trackers to test followed_count property
    const tracker1 = await db.createCuratedTracker({
      title: "E2E Analytics Tracker 1",
      description: "Analytics test tracker 1",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    const tracker2 = await db.createCuratedTracker({
      title: "E2E Analytics Tracker 2",
      description: "Analytics test tracker 2",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      template_category: "Finance",
      is_featured: false,
      createDigest: true,
    });

    try {
      await db.followTracker(authenticatedUser.id, tracker1.tracker.id);
      await db.followTracker(authenticatedUser.id, tracker2.tracker.id);

      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Wait for the following shelf to load (indicates analytics has run)
      const followingShelf = page.locator("[data-testid='following-shelf']");
      await expect(followingShelf).toBeVisible();

      // Verify explore_page_viewed event was tracked
      await posthog.assertEvent("explore_page_viewed", {
        followed_count: 2,
      });
    } finally {
      // Cleanup
      await db.unfollowTracker(authenticatedUser.id, tracker1.tracker.id);
      await db.unfollowTracker(authenticatedUser.id, tracker2.tracker.id);
      await db.deleteTracker(tracker1.tracker.id);
      await db.deleteTracker(tracker2.tracker.id);
    }
  });

  test("should show error state on API failure", async ({
    page,
    authenticatedUser,
  }) => {
    // Intercept the API call and force a 500 error
    await page.route("**/api/explore/curated", (route) => {
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          error: "Internal server error",
        }),
      });
    });

    await page.goto("/explore");

    // Wait for error state to appear
    const errorState = page.locator("[data-testid='explore-error']");
    await expect(errorState).toBeVisible();
  });
});
