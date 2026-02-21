/**
 * Digest Page E2E Tests (Authenticated Flow)
 *
 * Tests mapped to user-flow-map.md:
 * E3: Watch → Brief drill-down
 * F2: Brief → Signal (development detail)
 * F8: Share brief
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
      await page.goto(`/brief/${digest!.id}`);

      // Assert no redirect to sign-in
      expect(page.url()).not.toContain("/sign-in");
      expect(page.url()).toContain(`/brief/${digest!.id}`);

      // Wait for full content load
      await waitForComponentLoad(page, "brief-delivery-content");
      await baseExpect(
        page.locator("[data-testid='brief-delivery-content-loaded']")
      ).toBeVisible();

      // Verify tracker title is visible (100% content)
      await baseExpect(
        page.locator("[data-testid='brief-header-title']")
      ).toContainText("E2E Anon Brief Test Tracker");

      // Verify development cards are visible (not gated)
      const cards = page.locator("[data-testid='brief-signal-card']");
      await baseExpect(cards.first()).toBeVisible();

      // Verify NO back-to-trackers link (anonymous has no trackers)
      await baseExpect(
        page.locator("[data-testid='brief-header-back-link']")
      ).not.toBeVisible();

      // Verify anon CTAs are present (inline or bottom)
      const inlineCta = page.locator("[data-testid='brief-inline-cta']");
      const bottomCta = page.locator("[data-testid='brief-bottom-cta']");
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

test.describe("Digest Page - Watch → Brief Drill-Down [E3]", () => {
  // Flow: E3 — Watch → Brief drill-down (load digest page)
  test("should load digest page with all UI elements [E3]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { tracker, digest } = await db.createCuratedTracker({
      title: "E2E Digest Test Tracker",
      description: "Test tracker for digest page E2E",
      settings: { topics: ["AI", "Technology"] },
      template_type: "general_news",
      template_category: "Technology",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${digest!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      await expect(page.locator("[data-testid='brief-delivery-content-loaded']")).toBeVisible();

      const header = page.locator("[data-testid='brief-header']");
      await expect(header).toBeVisible();

      const backLink = page.locator("[data-testid='brief-header-back-link']");
      await expect(backLink).toBeVisible();
      await expect(backLink).toHaveText(/back to my briefs/i);

      await expect(page.locator("[data-testid='brief-header-shared-badge']")).not.toBeVisible();

      const title = page.locator("[data-testid='brief-header-title']");
      await expect(title).toBeVisible();
      await expect(title).toHaveText("E2E Digest Test Tracker");

      const developmentList = page.locator("[data-testid='brief-signal-list']");
      await expect(developmentList).toBeVisible();

      const developmentCards = page.locator("[data-testid='brief-signal-card']");
      await expect(developmentCards.first()).toBeVisible();

      await expect(page.locator("[data-testid='brief-inline-cta']")).not.toBeVisible();
      await expect(page.locator("[data-testid='brief-bottom-cta']")).not.toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  // Flow: E3 — Navigate back to trackers from brief
  test("should navigate back to trackers when clicking back link [E3]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Navigation Test Tracker",
      description: "Test back navigation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${digest!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      const backLink = page.locator("[data-testid='brief-header-back-link']");
      await expect(backLink).toBeVisible();
      await backLink.click();

      await page.waitForURL(/\/briefs/);
      expect(page.url()).toContain("/briefs");
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

test.describe("Digest Page - Brief → Signal Navigation [F2]", () => {
  // Flow: F2 — Brief → Signal (click development card)
  test("should navigate to development detail when clicking card [F2]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Card Click Test Tracker",
      description: "Test development card navigation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${digest!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      const firstCard = page.locator("[data-testid='brief-signal-card']").first();
      await expect(firstCard).toBeVisible();
      await firstCard.click();

      await page.waitForURL(/\/signal\/.*\?digestId=/);
      expect(page.url()).toContain(`/signal/`);
      expect(page.url()).toContain(`digestId=${digest!.id}`);
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

test.describe("Digest Page - Share Brief [F8]", () => {
  // Flow: F8 — Share brief
  test("should open share dialog when clicking share button [F8]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Share Test Tracker",
      description: "Test share functionality",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${digest!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      const shareButton = page.getByRole("button", { name: /share/i });
      await expect(shareButton).toBeVisible();
      await shareButton.click();

      await waitForDialog(page, "visible");

      await expect(page.getByText("Creating Share Link...")).toBeVisible();
      await expect(page.getByText("Share Link Created")).toBeVisible();

      const shareUrlElement = page.locator("code").filter({ hasText: /\/share\// });
      await expect(shareUrlElement).toBeVisible();

      const shareUrl = await shareUrlElement.textContent();
      expect(shareUrl).toMatch(/\/share\/[A-Za-z0-9_-]{21}/);

      await expect(page.getByRole("button", { name: /copy link/i })).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});
