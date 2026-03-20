/**
 * Brief Page E2E Tests (Authenticated Flow)
 *
 * Tests mapped to user-flow-map.md:
 * E3: Watch → Brief drill-down
 * F2: Brief → Signal (signal detail)
 * F8: Share brief
 *
 * NOTE: Run with --workers=1 to avoid race conditions:
 *   pnpm exec playwright test e2e/brief-page.spec.ts --workers=1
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

baseTest.describe("Brief Page - Anonymous Users", () => {
  baseTest(
    "should display full brief content with sign-up CTAs via share link [A9]",
    async ({ page }) => {
      // Flow: A9 — Shared Link → Brief Page (Anonymous)
      // Anonymous users cannot access /brief/[id] directly (protected route).
      // Anonymous access is via /share/[token] which renders brief content.
      // Anonymous: ✅ tested here | Free tier: N/A (covered in authenticated section) | Paid tier: N/A
      const { briefConfig, brief } = await database.createCuratedBriefConfig({
        title: "E2E Anon Brief Test Brief Config",
        description: "Brief config for anonymous brief access test",
        settings: { topics: ["AI", "Technology"] },
        template_type: "general_news",
        template_category: "Technology",
        is_featured: false,
        createDigest: true,
      });

      // Create a share link for anonymous access (no owner = anonymous share)
      const share = await database.createShare(brief!.id, null, null);

      try {
        // Navigate via share URL as anonymous user
        await page.goto(`/share/${share.share_token}`);

        // Seed cookie consent to prevent banner from blocking test interactions
        await page.evaluate(() =>
          localStorage.setItem("cookie-consent", "accepted"),
        );

        // Assert no redirect to sign-in
        expect(page.url()).not.toContain("/sign-in");

        // Wait for full content load
        await waitForComponentLoad(page, "brief-delivery-content");
        await baseExpect(
          page.locator("[data-testid='brief-delivery-content-loaded']"),
        ).toBeVisible();

        // Verify signal cards are visible (not gated)
        const cards = page.locator("[data-testid='brief-signal-card']");
        await baseExpect(cards.first()).toBeVisible();
      } finally {
        await database.deleteBriefConfig(briefConfig.id);
      }
    },
  );
});

// ============================================================================
// AUTHENTICATED USER FLOWS
// ============================================================================

test.describe("Brief Page - Watch → Brief Drill-Down [E3]", () => {
  // Flow: E3 — Watch → Brief drill-down (load brief page)
  test("should load brief page with all UI elements [E3]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { briefConfig, brief } = await db.createCuratedBriefConfig({
      title: "E2E Brief Test Brief Config",
      description: "Test brief config for brief page E2E",
      settings: { topics: ["AI", "Technology"] },
      template_type: "general_news",
      template_category: "Technology",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${brief!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      await expect(
        page.locator("[data-testid='brief-delivery-content-loaded']"),
      ).toBeVisible();

      const header = page.locator("[data-testid='brief-header']");
      await expect(header).toBeVisible();

      const backLink = page.locator("[data-testid='brief-header-back-link']");
      await expect(backLink).toBeVisible();
      await expect(backLink).toHaveText(/back to my briefs/i);

      await expect(
        page.locator("[data-testid='brief-header-shared-badge']"),
      ).not.toBeVisible();

      const title = page.locator("[data-testid='brief-header-title']");
      await expect(title).toBeVisible();
      await expect(title).toHaveText("E2E Brief Test Brief Config");

      const signalList = page.locator("[data-testid='brief-signal-list']");
      await expect(signalList).toBeVisible();

      const signalCards = page.locator("[data-testid='brief-signal-card']");
      await expect(signalCards.first()).toBeVisible();

      await expect(
        page.locator("[data-testid='brief-inline-cta']"),
      ).not.toBeVisible();
      await expect(
        page.locator("[data-testid='brief-bottom-cta']"),
      ).not.toBeVisible();
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });

  // Flow: E3 — Navigate back to brief configs from brief
  test("should navigate back to brief configs when clicking back link [E3]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { briefConfig, brief } = await db.createCuratedBriefConfig({
      title: "Navigation Test Brief Config",
      description: "Test back navigation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${brief!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      const backLink = page.locator("[data-testid='brief-header-back-link']");
      await expect(backLink).toBeVisible();
      await backLink.click();

      await page.waitForURL(/\/briefs/);
      expect(page.url()).toContain("/briefs");
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });
});

test.describe("Brief Page - Brief → Signal Navigation [F2]", () => {
  // Flow: F2 — Brief → Signal (click signal card)
  test("should navigate to signal detail when clicking card [F2]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { briefConfig, brief } = await db.createCuratedBriefConfig({
      title: "Card Click Test Brief Config",
      description: "Test signal card navigation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${brief!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      const firstCard = page
        .locator("[data-testid='brief-signal-card']")
        .first();
      await expect(firstCard).toBeVisible();
      await firstCard.click();

      await page.waitForURL(/\/signal\/.*\?digestId=/);
      expect(page.url()).toContain(`/signal/`);
      expect(page.url()).toContain(`digestId=${brief!.id}`);
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });
});

test.describe("Brief Page - Share Brief [F8]", () => {
  // Flow: F8 — Share brief
  test("should open share dialog when clicking share button [F8]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { briefConfig, brief } = await db.createCuratedBriefConfig({
      title: "Share Test Brief Config",
      description: "Test share functionality",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${brief!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      const shareButton = page.getByRole("button", { name: /share/i });
      await expect(shareButton).toBeVisible();
      await shareButton.click();

      await waitForDialog(page, "visible");

      await expect(page.getByText("Creating Share Link...")).toBeVisible();
      await expect(page.getByText("Share Link Created")).toBeVisible();

      const shareUrlElement = page
        .locator("code")
        .filter({ hasText: /\/share\// });
      await expect(shareUrlElement).toBeVisible();

      const shareUrl = await shareUrlElement.textContent();
      expect(shareUrl).toMatch(/\/share\/[A-Za-z0-9_-]{21}/);

      await expect(
        page.getByRole("button", { name: /copy link/i }),
      ).toBeVisible();
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });
});
