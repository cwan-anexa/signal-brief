/**
 * Curated Watches E2E Tests (WS5)
 *
 * Tests for the enriched curated watch system with settings format:
 * {
 *   "watchFor": "Let me know when any US state passes a new AI law...",
 *   "whyItMatters": "We're spending money complying...",
 *   "industry": "Technology",
 *   "actionsFor": "Chief Compliance Officer",
 *   "geographicFocus": "US"
 * }
 *
 * Test Coverage (7 tests):
 * 1. Explore page displays curated trackers with enriched watchFor descriptions
 * 2. Curated tracker detail page shows enriched settings (outcome, category)
 * 3. Followed curated trackers appear in following shelf
 * 4. Curated tracker without digest shows "Coming Soon" CTA
 * 5. Featured curated tracker shows Featured badge
 * 6. Category filtering works with curated trackers
 * 7. Search works with curated tracker watchFor descriptions
 *
 * NOTE: Follow/unfollow functionality is tested in follow-unfollow.spec.ts
 *
 * Usage:
 *   pnpm build && pnpm start  # (one-time build, if not already built)
 *   pnpm exec playwright test e2e/curated-watches.spec.ts --workers=1
 *
 * IMPORTANT: Must use --workers=1 to avoid race conditions with database cleanup
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

test.describe("Curated Watches - Enriched Settings", () => {
  test("explore page shows curated trackers", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Create a curated tracker with enriched settings format
    const curatedTracker = await db.createCuratedTracker({
      title: "E2E Curated Watch - AI Laws",
      description:
        "Let me know when any US state passes a new AI law or regulation that affects how businesses can use AI systems",
      settings: {
        watchFor:
          "Let me know when any US state passes a new AI law or regulation that affects how businesses can use AI systems",
        whyItMatters:
          "We're spending money complying with different state AI laws and need to track changes",
        industry: "Technology",
        actionsFor: "Chief Compliance Officer",
        geographicFocus: "US",
      },
      template_type: "curated_watch",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    try {
      // Navigate to explore page
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Verify the curated tracker is visible
      const trackerCard = page.locator("[data-testid='explore-tracker-card']", {
        has: page.getByText("E2E Curated Watch - AI Laws"),
      });

      await expect(trackerCard).toBeVisible();

      // Verify the tracker title
      const title = trackerCard.locator(
        "[data-testid='explore-tracker-card-title']"
      );
      await expect(title).toHaveText("E2E Curated Watch - AI Laws");

      // Verify the category badge shows Technology
      const categoryBadge = trackerCard.locator(
        "[data-testid='explore-tracker-card-category-badge']"
      );
      await expect(categoryBadge).toBeVisible();
      await expect(categoryBadge).toHaveText("Technology");

      // Verify the Intelligence Recipe block shows the watchFor description
      const recipe = trackerCard.locator(
        "[data-testid='explore-tracker-card-recipe']"
      );
      await expect(recipe).toBeVisible();
      await expect(recipe).toContainText(
        "Let me know when any US state passes a new AI law"
      );

      // Verify the CTA button is visible and says "View Latest Brief"
      const cta = trackerCard.locator(
        "[data-testid='explore-tracker-card-cta']"
      );
      await expect(cta).toBeVisible();
      await expect(cta).toHaveText("View Latest Brief");
    } finally {
      // Cleanup
      await db.deleteTracker(curatedTracker.tracker.id);
    }
  });

  test("curated tracker detail shows watch description and enriched settings", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Create a curated tracker with enriched settings
    const curatedTracker = await db.createCuratedTracker({
      title: "E2E Curated Watch - Healthcare Regulations",
      description:
        "Track new federal healthcare data privacy regulations affecting patient records",
      settings: {
        watchFor:
          "Track new federal healthcare data privacy regulations affecting patient records",
        whyItMatters:
          "Our hospital network needs to ensure compliance with all patient data privacy rules",
        industry: "Healthcare",
        actionsFor: "Chief Information Security Officer",
        geographicFocus: "US Federal",
      },
      template_type: "curated_watch",
      template_category: "Healthcare",
      template_outcome: "Stay ahead of healthcare privacy compliance requirements",
      is_featured: false,
      createDigest: true,
    });

    try {
      // Navigate directly to the detail page
      await page.goto(`/explore/${curatedTracker.tracker.id}`);
      await waitForComponentLoad(page, "curated-tracker-detail");

      // Verify the detail page shows the title
      const title = page.locator("h1");
      await expect(title).toHaveText(
        "E2E Curated Watch - Healthcare Regulations"
      );

      // Verify the outcome/description is visible
      const outcome = page.getByText(
        "Stay ahead of healthcare privacy compliance requirements"
      );
      await expect(outcome).toBeVisible();

      // Verify the category badge is visible
      const categoryBadge = page.locator("text=Healthcare").first();
      await expect(categoryBadge).toBeVisible();

      // Verify the Follow button exists (don't test follow functionality here, it's tested in follow-unfollow.spec.ts)
      const followButton = page.getByRole("button", { name: /follow/i }).first();
      await expect(followButton).toBeVisible();
    } finally {
      // Cleanup
      await db.deleteTracker(curatedTracker.tracker.id);
    }
  });

  // NOTE: Follow/unfollow functionality is comprehensively tested in follow-unfollow.spec.ts
  // These curated watches tests focus on the enriched settings display

  test("followed curated trackers appear in following shelf", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create 2 curated trackers
    const tracker1 = await db.createCuratedTracker({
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

    const tracker2 = await db.createCuratedTracker({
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
      // Follow both trackers
      await db.followTracker(authenticatedUser.id, tracker1.tracker.id);
      await db.followTracker(authenticatedUser.id, tracker2.tracker.id);

      // Navigate to explore page
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Verify the following shelf is visible
      const followingShelf = page.locator("[data-testid='following-shelf']");
      await expect(followingShelf).toBeVisible();

      // Verify the count shows "Following (2)"
      await expect(followingShelf).toContainText("Following (2)");

      // Verify both tracker titles are visible in the shelf
      await expect(
        followingShelf.getByText("E2E Curated Watch - Shelf Test 1")
      ).toBeVisible();
      await expect(
        followingShelf.getByText("E2E Curated Watch - Shelf Test 2")
      ).toBeVisible();

      // Verify "View All" link is present
      const viewAllLink = followingShelf.locator(
        "[data-testid='following-shelf-view-all']"
      );
      await expect(viewAllLink).toBeVisible();
      await expect(viewAllLink).toHaveAttribute("href", "/trackers");
    } finally {
      // Cleanup
      await db.unfollowTracker(authenticatedUser.id, tracker1.tracker.id);
      await db.unfollowTracker(authenticatedUser.id, tracker2.tracker.id);
      await db.deleteTracker(tracker1.tracker.id);
      await db.deleteTracker(tracker2.tracker.id);
    }
  });

  test("curated tracker without digest shows Coming Soon", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Create a curated tracker WITHOUT a digest
    const curatedTracker = await db.createCuratedTracker({
      title: "E2E Curated Watch - No Digest",
      description: "Track renewable energy policy updates globally",
      settings: {
        watchFor: "Track renewable energy policy updates globally",
        whyItMatters: "Our energy company needs to track regulatory changes",
        industry: "Energy",
        actionsFor: "Government Relations",
        geographicFocus: "Global",
      },
      template_type: "curated_watch",
      template_category: "Science",
      is_featured: false,
      createDigest: false, // No digest
    });

    try {
      // Navigate to explore page
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Find the tracker card
      const trackerCard = page.locator("[data-testid='explore-tracker-card']", {
        has: page.getByText("E2E Curated Watch - No Digest"),
      });

      // Verify the CTA button shows "Coming Soon" and is disabled
      const cta = trackerCard.locator(
        "[data-testid='explore-tracker-card-cta']"
      );
      await expect(cta).toBeVisible();
      await expect(cta).toHaveText("Coming Soon");
      await expect(cta).toBeDisabled();

      // Verify metrics show "Awaiting first brief"
      const metrics = trackerCard.locator(
        "[data-testid='explore-tracker-card-metrics']"
      );
      await expect(metrics).toContainText("Awaiting first brief");
    } finally {
      // Cleanup
      await db.deleteTracker(curatedTracker.tracker.id);
    }
  });

  test("featured curated tracker shows Featured badge", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Create a FEATURED curated tracker
    const featuredTracker = await db.createCuratedTracker({
      title: "E2E Featured Curated Watch",
      description: "Critical: Monitor federal AI executive orders and legislation",
      settings: {
        watchFor: "Monitor federal AI executive orders and legislation",
        whyItMatters:
          "Federal AI policy will impact our business operations nationwide",
        industry: "Technology",
        actionsFor: "CEO, Legal Team",
        geographicFocus: "US Federal",
      },
      template_type: "curated_watch",
      template_category: "Technology",
      is_featured: true, // Featured
      createDigest: true,
    });

    try {
      // Navigate to explore page
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Find the featured tracker card
      const trackerCard = page.locator("[data-testid='explore-tracker-card']", {
        has: page.getByText("E2E Featured Curated Watch"),
      });

      // Verify the Featured badge is visible
      const featuredBadge = trackerCard.locator(
        "[data-testid='explore-tracker-card-featured-badge']"
      );
      await expect(featuredBadge).toBeVisible();
      await expect(featuredBadge).toHaveText("Featured");
    } finally {
      // Cleanup
      await db.deleteTracker(featuredTracker.tracker.id);
    }
  });

  test("category filter works with curated trackers", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Create curated trackers in different categories
    const techTracker = await db.createCuratedTracker({
      title: "E2E Curated Watch - Tech Category",
      description: "Monitor AI chip export restrictions",
      settings: {
        watchFor: "Monitor AI chip export restrictions",
        whyItMatters: "We manufacture AI hardware globally",
        industry: "Technology",
        actionsFor: "Supply Chain Director",
        geographicFocus: "Global",
      },
      template_type: "curated_watch",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    const financeTracker = await db.createCuratedTracker({
      title: "E2E Curated Watch - Finance Category",
      description: "Track changes to cryptocurrency regulations",
      settings: {
        watchFor: "Track changes to cryptocurrency regulations",
        whyItMatters: "Our fintech platform handles crypto transactions",
        industry: "Finance",
        actionsFor: "Chief Compliance Officer",
        geographicFocus: "US",
      },
      template_type: "curated_watch",
      template_category: "Finance",
      is_featured: false,
      createDigest: true,
    });

    try {
      // Navigate to explore page
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Verify both trackers are visible with "All" category
      await expect(
        page.getByText("E2E Curated Watch - Tech Category")
      ).toBeVisible();
      await expect(
        page.getByText("E2E Curated Watch - Finance Category")
      ).toBeVisible();

      // Filter by Technology
      const techPill = page.locator("[data-testid='category-pill-technology']");
      await techPill.click();

      // Only tech tracker visible
      await expect(
        page.getByText("E2E Curated Watch - Tech Category")
      ).toBeVisible();
      await expect(
        page.getByText("E2E Curated Watch - Finance Category")
      ).not.toBeVisible();

      // Filter by Finance
      const financePill = page.locator("[data-testid='category-pill-finance']");
      await financePill.click();

      // Only finance tracker visible
      await expect(
        page.getByText("E2E Curated Watch - Tech Category")
      ).not.toBeVisible();
      await expect(
        page.getByText("E2E Curated Watch - Finance Category")
      ).toBeVisible();

      // Back to All
      await page.locator("[data-testid='category-pill-all']").click();
      await expect(
        page.getByText("E2E Curated Watch - Tech Category")
      ).toBeVisible();
      await expect(
        page.getByText("E2E Curated Watch - Finance Category")
      ).toBeVisible();
    } finally {
      // Cleanup
      await db.deleteTracker(techTracker.tracker.id);
      await db.deleteTracker(financeTracker.tracker.id);
    }
  });

  test("search works with curated tracker watchFor description", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Create curated trackers with distinct descriptions
    const tracker1 = await db.createCuratedTracker({
      title: "E2E Curated Watch - Search Test 1",
      description:
        "Monitor breakthrough developments in quantum computing research",
      settings: {
        watchFor: "Monitor breakthrough developments in quantum computing research",
        whyItMatters: "Quantum computing will disrupt our industry",
        industry: "Technology",
        actionsFor: "CTO",
        geographicFocus: "Global",
      },
      template_type: "curated_watch",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    const tracker2 = await db.createCuratedTracker({
      title: "E2E Curated Watch - Search Test 2",
      description:
        "Track new carbon emissions reporting requirements for manufacturers",
      settings: {
        watchFor:
          "Track new carbon emissions reporting requirements for manufacturers",
        whyItMatters: "We must comply with environmental regulations",
        industry: "Manufacturing",
        actionsFor: "Sustainability Officer",
        geographicFocus: "EU, US",
      },
      template_type: "curated_watch",
      template_category: "Science",
      is_featured: false,
      createDigest: true,
    });

    try {
      // Navigate to explore page
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Search for "quantum computing"
      const searchInput = page.locator("[data-testid='explore-search-input']");
      await searchInput.fill("quantum computing");

      // Only tracker1 should be visible
      await expect(
        page.getByText("E2E Curated Watch - Search Test 1")
      ).toBeVisible();
      await expect(
        page.getByText("E2E Curated Watch - Search Test 2")
      ).not.toBeVisible();

      // Clear and search for "carbon emissions"
      await searchInput.clear();
      await searchInput.fill("carbon emissions");

      // Only tracker2 should be visible
      await expect(
        page.getByText("E2E Curated Watch - Search Test 1")
      ).not.toBeVisible();
      await expect(
        page.getByText("E2E Curated Watch - Search Test 2")
      ).toBeVisible();

      // Clear search to show all
      await searchInput.clear();
      await expect(
        page.getByText("E2E Curated Watch - Search Test 1")
      ).toBeVisible();
      await expect(
        page.getByText("E2E Curated Watch - Search Test 2")
      ).toBeVisible();
    } finally {
      // Cleanup
      await db.deleteTracker(tracker1.tracker.id);
      await db.deleteTracker(tracker2.tracker.id);
    }
  });
});
