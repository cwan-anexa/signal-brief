/**
 * Digest Page E2E Tests (Authenticated Flow)
 *
 * Tests the authenticated digest page flow including:
 * - Page load with all UI elements
 * - Navigation: back to trackers
 * - Development card click → development detail
 * - Share button functionality
 * - Importance grouping (HIGH IMPACT / UPDATES sections)
 *
 * NOTE: Run with --workers=1 to avoid race conditions:
 *   pnpm exec playwright test e2e/digest-page.spec.ts --workers=1
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { test as baseTest, expect as baseExpect } from "@playwright/test";
import { waitForComponentLoad, waitForDialog } from "./helpers/wait";
import * as database from "./helpers/database";

// ============================================================================
// ANONYMOUS USER FLOWS
// ============================================================================

baseTest.describe("Digest Page - Anonymous Users", () => {
  baseTest("should display full brief content with sign-up CTAs [A9]", async ({
    page,
  }) => {
    // Flow: A9 — Shared Link → Brief Page (Anonymous)
    // Anonymous: ✅ tested here | Free tier: N/A (covered in authenticated section) | Paid tier: N/A
    const { tracker, digest } = await database.createCuratedTracker({
      title: "E2E Anon Brief Test Tracker",
      description: "Tracker for anonymous brief access test",
      settings: { topics: ["AI", "Technology"] },
      template_type: "general_news",
      template_category: "Technology",
      is_featured: false,
      createDigest: true,
    });

    try {
      // Navigate directly as anonymous user — no auth fixture
      await page.goto(`/digest/${digest!.id}`);

      // Assert no redirect to sign-in
      expect(page.url()).not.toContain("/sign-in");
      expect(page.url()).toContain(`/digest/${digest!.id}`);

      // Wait for full content load
      await waitForComponentLoad(page, "digest-content");
      await baseExpect(
        page.locator("[data-testid='digest-content-loaded']")
      ).toBeVisible();

      // Verify tracker title is visible (100% content)
      await baseExpect(
        page.locator("[data-testid='digest-header-title']")
      ).toContainText("E2E Anon Brief Test Tracker");

      // Verify development cards are visible (not gated)
      const cards = page.locator("[data-testid='digest-development-card']");
      await baseExpect(cards.first()).toBeVisible();

      // Verify NO back-to-trackers link (anonymous has no trackers)
      await baseExpect(
        page.locator("[data-testid='digest-header-back-link']")
      ).not.toBeVisible();

      // Verify anon CTAs are present (inline or bottom)
      const inlineCta = page.locator("[data-testid='digest-inline-cta']");
      const bottomCta = page.locator("[data-testid='digest-bottom-cta']");
      const hasInline = await inlineCta.isVisible().catch(() => false);
      const hasBottom = await bottomCta.isVisible().catch(() => false);
      expect(hasInline || hasBottom).toBe(true);
    } finally {
      await database.deleteTracker(tracker.id);
    }
  });
});

// ============================================================================
// AUTHENTICATED USER FLOWS
// ============================================================================

test.describe("Digest Page - Authenticated Flow", () => {
  test("should load digest page with all UI elements", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "E2E Digest Test Tracker",
      description: "Test tracker for digest page E2E",
      settings: { topics: ["AI", "Technology"] },
      template_type: "general_news",
      template_category: "Technology",
      createDigest: true,
    });

    try {
      // Navigate to digest page
      await page.goto(`/digest/${digest!.id}`);

      // 🎯 GOLD STANDARD - Wait for component to load
      await waitForComponentLoad(page, "digest-content");

      // Verify digest content is loaded
      await expect(page.locator("[data-testid='digest-content-loaded']")).toBeVisible();

      // Verify header elements
      const header = page.locator("[data-testid='digest-header']");
      await expect(header).toBeVisible();

      // Verify back link (authenticated mode)
      const backLink = page.locator("[data-testid='digest-header-back-link']");
      await expect(backLink).toBeVisible();
      await expect(backLink).toHaveText(/back to trackers/i);

      // Verify NO "Shared Brief" badge (authenticated mode)
      await expect(page.locator("[data-testid='digest-header-shared-badge']")).not.toBeVisible();

      // Verify tracker title
      const title = page.locator("[data-testid='digest-header-title']");
      await expect(title).toBeVisible();
      await expect(title).toHaveText("E2E Digest Test Tracker");

      // Verify timestamp
      await expect(page.locator("[data-testid='digest-header-timestamp']")).toBeVisible();

      // Verify metrics
      const metrics = page.locator("[data-testid='digest-header-metrics']");
      await expect(metrics).toBeVisible();
      await expect(metrics).toContainText(/development/i);
      await expect(metrics).toContainText(/source/i);

      // Verify share button (authenticated mode)
      await expect(page.locator("[data-testid='digest-header-share']")).toBeVisible();

      // Verify executive summary with labeled rows
      const executiveSummary = page.locator("[data-testid='digest-executive-summary']");
      if (await executiveSummary.isVisible()) {
        // Verify structured summary labels
        await expect(executiveSummary).toContainText(/BOTTOM LINE/i);
        await expect(executiveSummary).toContainText(/ACTION NEEDED/i);
        await expect(executiveSummary).toContainText(/WHY IT MATTERS/i);
        await expect(executiveSummary).toContainText(/WATCH FOR/i);
      }

      // Verify development list
      const developmentList = page.locator("[data-testid='digest-development-list']");
      await expect(developmentList).toBeVisible();

      // Verify at least one development card exists
      const developmentCards = page.locator("[data-testid='digest-development-card']");
      await expect(developmentCards.first()).toBeVisible();

      // Verify development cards show significance (not bullets)
      const firstCard = developmentCards.first();
      const cardText = await firstCard.textContent();

      // Verify significance text exists (if present, no bullet points should be visible)
      // Note: This checks that if we have content, it's prose, not bulleted lists
      if (cardText) {
        // Bullet character • should not appear in significance-based rendering
        expect(cardText.includes('•')).toBe(false);
      }

      // Verify ACTION label is visible on cards (if actionHint exists)
      const actionLabel = firstCard.locator('text=/ACTION/i');
      // ACTION label is optional based on whether actionHint exists, so we don't enforce it
      // but if it's there, verify it's visible
      if (await actionLabel.count() > 0) {
        await expect(actionLabel.first()).toBeVisible();
      }

      // Verify "Read More" is NOT present on cards
      await expect(firstCard.locator('text=/Read More/i')).not.toBeVisible();

      // Verify NO inline CTA (authenticated mode)
      await expect(page.locator("[data-testid='digest-inline-cta']")).not.toBeVisible();

      // Verify NO bottom CTA (authenticated mode)
      await expect(page.locator("[data-testid='digest-bottom-cta']")).not.toBeVisible();
    } finally {
      // Cleanup
      await db.deleteTracker(tracker.id);
    }
  });

  test("should navigate back to trackers when clicking back link", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Navigation Test Tracker",
      description: "Test back navigation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      // Navigate to digest page
      await page.goto(`/digest/${digest!.id}`);
      await waitForComponentLoad(page, "digest-content");

      // Click back link
      const backLink = page.locator("[data-testid='digest-header-back-link']");
      await expect(backLink).toBeVisible();
      await backLink.click();

      // Verify navigation to /trackers
      await page.waitForURL(/\/trackers/);
      expect(page.url()).toContain("/trackers");
    } finally {
      // Cleanup
      await db.deleteTracker(tracker.id);
    }
  });

  test("should navigate to development detail when clicking card", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Card Click Test Tracker",
      description: "Test development card navigation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      // Navigate to digest page
      await page.goto(`/digest/${digest!.id}`);
      await waitForComponentLoad(page, "digest-content");

      // Click first development card
      const firstCard = page.locator("[data-testid='digest-development-card']").first();
      await expect(firstCard).toBeVisible();
      await firstCard.click();

      // Verify navigation to development detail page with digestId query param
      await page.waitForURL(/\/development\/.*\?digestId=/);
      expect(page.url()).toContain(`/development/`);
      expect(page.url()).toContain(`digestId=${digest!.id}`);
    } finally {
      // Cleanup
      await db.deleteTracker(tracker.id);
    }
  });

  test("should open share dialog when clicking share button", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Share Test Tracker",
      description: "Test share functionality",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      // Navigate to digest page
      await page.goto(`/digest/${digest!.id}`);
      await waitForComponentLoad(page, "digest-content");

      // Click share button
      const shareButton = page.getByRole("button", { name: /share/i });
      await expect(shareButton).toBeVisible();
      await shareButton.click();

      // Wait for dialog to open
      await waitForDialog(page, "visible");

      // Verify modal shows loading state
      await expect(page.getByText("Creating Share Link...")).toBeVisible();

      // Wait for share link creation
      await expect(page.getByText("Share Link Created")).toBeVisible();

      // Verify share link format
      const shareUrlElement = page.locator("code").filter({ hasText: /\/share\// });
      await expect(shareUrlElement).toBeVisible();

      const shareUrl = await shareUrlElement.textContent();
      expect(shareUrl).toMatch(/\/share\/[A-Za-z0-9_-]{21}/);

      // Verify "Copy Link" button
      await expect(page.getByRole("button", { name: /copy link/i })).toBeVisible();

      // Verify "Open" button
      await expect(page.getByRole("button", { name: /open/i })).toBeVisible();
    } finally {
      // Cleanup
      await db.deleteTracker(tracker.id);
    }
  });

  test("should display HIGH IMPACT section when developments have high importance", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with digest containing high importance developments
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();

    const { tracker } = await db.createCuratedTracker({
      title: "High Impact Test Tracker",
      description: "Test importance grouping",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: false, // Create custom digest
    });

    // Create digest with mixed importance levels
    const { data: digest, error } = await supabase
      .from("digests")
      .insert({
        tracker_id: tracker.id,
        status: "completed",
        run_date: new Date().toISOString().split("T")[0],
        content: {
          title: "Test Digest with Importance",
          summary: {
            bottomLine: "Critical infrastructure updates alongside routine maintenance.",
            whyItMatters: "Understanding importance tiers helps prioritize response.",
            actionNeeded: "Address high-impact items immediately, monitor regular updates.",
            whatToWatch: "Track downstream effects of critical changes.",
          },
          trackerTitle: "High Impact Test Tracker",
          trackerDescription: "Test importance grouping",
          generatedAt: new Date().toISOString(),
          developments: [
            {
              id: "high-1",
              title: "High Impact Development 1",
              bullets: ["Critical change", "Major impact"],
              fullSummary: ["Summary point 1", "Summary point 2", "Summary point 3"],
              whyItMatters: ["High impact reason 1", "High impact reason 2", "High impact reason 3"],
              significance: "Critical infrastructure change with major downstream impact across systems.",
              actionHint: "Infrastructure team should initiate emergency response protocol.",
              importance: "high",
              sourceCount: 5,
              sources: [
                { url: "https://example.com/1", title: "Source 1" },
                { url: "https://example.com/2", title: "Source 2" },
                { url: "https://example.com/3", title: "Source 3" },
                { url: "https://example.com/4", title: "Source 4" },
                { url: "https://example.com/5", title: "Source 5" },
              ],
              publishedAt: new Date().toISOString(),
            },
            {
              id: "medium-1",
              title: "Regular Update 1",
              bullets: ["Standard update", "Routine change"],
              fullSummary: ["Summary A", "Summary B", "Summary C"],
              whyItMatters: ["Regular reason 1", "Regular reason 2", "Regular reason 3"],
              significance: "Standard maintenance update following routine change management process.",
              actionHint: "Operations team should schedule during next maintenance window.",
              importance: "medium",
              sourceCount: 2,
              sources: [
                { url: "https://example.com/6", title: "Source 6" },
                { url: "https://example.com/7", title: "Source 7" },
              ],
              publishedAt: new Date().toISOString(),
            },
          ],
        },
        sources: [],
        token_usage: 0,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create digest: ${error.message}`);
    }

    try {
      // Navigate to digest page
      await page.goto(`/digest/${digest.id}`);
      await waitForComponentLoad(page, "digest-content");

      // Verify HIGH IMPACT section exists
      const highImpactSection = page.locator("[data-testid='digest-section-high-impact']");
      await expect(highImpactSection).toBeVisible();
      await expect(highImpactSection.getByRole('heading', { name: 'High Impact', exact: true })).toBeVisible();

      // Verify UPDATES section exists
      const updatesSection = page.locator("[data-testid='digest-section-updates']");
      await expect(updatesSection).toBeVisible();
      await expect(updatesSection.getByRole('heading', { name: 'Updates', exact: true })).toBeVisible();

      // Verify correct cards in each section
      const highImpactCards = highImpactSection.locator("[data-testid='digest-development-card']");
      await expect(highImpactCards).toHaveCount(1);
      await expect(highImpactCards.first()).toContainText("High Impact Development 1");

      const updateCards = updatesSection.locator("[data-testid='digest-development-card']");
      await expect(updateCards).toHaveCount(1);
      await expect(updateCards.first()).toContainText("Regular Update 1");
    } finally {
      // Cleanup
      await db.deleteTracker(tracker.id);
    }
  });

  test("should display flat list when all developments have same importance", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with digest (all developments have default medium importance)
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Flat List Test Tracker",
      description: "Test flat list without grouping",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true, // Default creates medium importance
    });

    try {
      // Navigate to digest page
      await page.goto(`/digest/${digest!.id}`);
      await waitForComponentLoad(page, "digest-content");

      // Verify NO section headers (flat list)
      await expect(page.locator("[data-testid='digest-section-high-impact']")).not.toBeVisible();
      await expect(page.locator("[data-testid='digest-section-updates']")).not.toBeVisible();

      // Verify development cards exist (in flat list)
      const developmentCards = page.locator("[data-testid='digest-development-card']");
      await expect(developmentCards.first()).toBeVisible();
    } finally {
      // Cleanup
      await db.deleteTracker(tracker.id);
    }
  });

  test("should show error for invalid digest (empty developments)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with empty digest
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();

    const { tracker } = await db.createCuratedTracker({
      title: "Empty Digest Test Tracker",
      description: "Test empty digest state",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: false,
    });

    // Create empty digest
    const { data: digest, error } = await supabase
      .from("digests")
      .insert({
        tracker_id: tracker.id,
        status: "completed",
        run_date: new Date().toISOString().split("T")[0],
        content: {
          title: "Empty Digest",
          summary: null,
          generatedAt: new Date().toISOString(),
          developments: [], // Empty array
        },
        sources: [],
        token_usage: 0,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create digest: ${error.message}`);
    }

    try {
      // Navigate to digest page
      await page.goto(`/digest/${digest.id}`);

      // Empty digest violates schema (min 1 development required)
      // So we expect error state instead of loaded content
      await page.waitForSelector("[data-testid='digest-page-error']", { state: "visible" });

      // Verify error message is shown
      const errorState = page.locator("[data-testid='digest-page-error']");
      await expect(errorState).toBeVisible();
      await expect(errorState).toContainText(/failed to fetch/i);

      // Verify no development cards
      await expect(page.locator("[data-testid='digest-development-card']")).not.toBeVisible();
    } finally {
      // Cleanup
      await db.deleteTracker(tracker.id);
    }
  });

  test("should handle digest not found", async ({ page, authenticatedUser }) => {
    // Navigate to non-existent digest (using valid UUID format)
    await page.goto("/digest/00000000-0000-0000-0000-000000000000");

    // Verify not found state
    const notFoundState = page.locator("[data-testid='digest-page-not-found']");
    await expect(notFoundState).toBeVisible();
    await expect(notFoundState).toContainText(/digest not found/i);

    // Verify "Back to Trackers" button
    await expect(
      notFoundState.getByRole("link", { name: /back to trackers/i })
    ).toBeVisible();
  });

  test("should display structured executive summary and significance-based cards", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with digest containing structured summary and significance
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();

    const { tracker } = await db.createCuratedTracker({
      title: "Phase 2 Features Test Tracker",
      description: "Test structured summary and significance",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: false,
    });

    // Create digest with Phase 2 features
    const { data: digest, error } = await supabase
      .from("digests")
      .insert({
        tracker_id: tracker.id,
        status: "completed",
        run_date: new Date().toISOString().split("T")[0],
        content: {
          title: "Phase 2 Test Digest",
          generatedAt: new Date().toISOString(),
          summary: {
            bottomLine: "This is the most important takeaway for executives.",
            whyItMatters: "This impacts business strategy and competitive positioning.",
            actionNeeded: "Product and Engineering teams should evaluate this immediately.",
            whatToWatch: "Monitor upcoming regulatory decisions in Q2 2026.",
          },
          developments: [
            {
              id: "dev-1",
              title: "Development with Significance",
              bullets: ["Old bullet 1", "Old bullet 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
              significance: "This development represents a major shift in the industry. The technology enables new capabilities that will reshape competitive dynamics.",
              actionHint: "Engineering should prototype this approach by end of quarter.",
              importance: "high",
              sourceCount: 5,
              sources: [
                { url: "https://example.com/1", title: "Source 1" },
                { url: "https://example.com/2", title: "Source 2" },
                { url: "https://example.com/3", title: "Source 3" },
                { url: "https://example.com/4", title: "Source 4" },
                { url: "https://example.com/5", title: "Source 5" },
              ],
              publishedAt: new Date().toISOString(),
            },
            {
              id: "dev-2",
              title: "Another Development",
              bullets: ["Bullet A", "Bullet B"],
              fullSummary: ["Summary X", "Summary Y", "Summary Z"],
              whyItMatters: ["Reason A", "Reason B", "Reason C"],
              significance: "While less critical, this trend shows early signals of market direction.",
              actionHint: "Strategy team should monitor competitor responses.",
              importance: "medium",
              sourceCount: 3,
              sources: [
                { url: "https://example.com/6", title: "Source 6" },
                { url: "https://example.com/7", title: "Source 7" },
                { url: "https://example.com/8", title: "Source 8" },
              ],
              publishedAt: new Date().toISOString(),
            },
          ],
        },
        sources: [],
        token_usage: 0,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create digest: ${error.message}`);
    }

    try {
      // Navigate to digest page
      await page.goto(`/digest/${digest.id}`);
      await waitForComponentLoad(page, "digest-content");

      // Verify structured executive summary with all 4 labels
      const executiveSummary = page.locator("[data-testid='digest-executive-summary']");
      await expect(executiveSummary).toBeVisible();

      await expect(executiveSummary).toContainText("BOTTOM LINE");
      await expect(executiveSummary).toContainText("This is the most important takeaway for executives.");

      await expect(executiveSummary).toContainText("WHY IT MATTERS");
      await expect(executiveSummary).toContainText("This impacts business strategy and competitive positioning.");

      await expect(executiveSummary).toContainText("ACTION NEEDED");
      await expect(executiveSummary).toContainText("Product and Engineering teams should evaluate this immediately.");

      await expect(executiveSummary).toContainText("WATCH FOR");
      await expect(executiveSummary).toContainText("Monitor upcoming regulatory decisions in Q2 2026.");

      // Verify development cards show significance instead of bullets
      const firstCard = page.locator("[data-testid='digest-development-card']").first();
      await expect(firstCard).toBeVisible();

      // Should show significance text
      await expect(firstCard).toContainText("This development represents a major shift in the industry");
      await expect(firstCard).toContainText("The technology enables new capabilities");

      // Should NOT show bullet points
      const cardText = await firstCard.textContent();
      expect(cardText?.includes('•')).toBe(false);
      expect(cardText?.includes('Old bullet 1')).toBe(false);

      // Verify ACTION label and hint
      await expect(firstCard).toContainText("ACTION");
      await expect(firstCard).toContainText("Engineering should prototype this approach by end of quarter.");

      // Verify "Read More" is NOT present
      await expect(firstCard.locator('text=/Read More/i')).not.toBeVisible();

      // Verify second card also shows significance
      const secondCard = page.locator("[data-testid='digest-development-card']").nth(1);
      await expect(secondCard).toBeVisible();
      await expect(secondCard).toContainText("While less critical, this trend shows early signals");
      await expect(secondCard).toContainText("ACTION");
      await expect(secondCard).toContainText("Strategy team should monitor competitor responses.");

      // Verify "Read More" is also not on second card
      await expect(secondCard.locator('text=/Read More/i')).not.toBeVisible();
    } finally {
      // Cleanup
      await db.deleteTracker(tracker.id);
    }
  });
});
