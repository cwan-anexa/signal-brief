/**
 * Share Curated Tracker E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * F8: Brief sharing (create share link from curated tracker detail)
 */

import { test, expect } from "./fixtures";
import { expect as baseExpect } from "@playwright/test";
import * as database from "./helpers/database";
import { waitForDialog, waitForComponentLoad } from "./helpers/wait";

test.describe("Share Curated Tracker [F8]", () => {
  // Flow: F8 — Brief sharing (create share link)
  test("should create share link from detail page [F8]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const { tracker, digest } = await db.createCuratedTracker({
      title: "AI Industry News",
      description: "Latest developments in artificial intelligence",
      settings: { topics: ["AI", "Machine Learning"] },
      template_type: "news",
      template_category: "Technology",
      is_featured: true,
      createDigest: true,
    });

    try {
      await page.goto(`/explore/${tracker.id}`);
      await waitForComponentLoad(page, "curated-brief-detail");

      await expect(
        page.getByRole("heading", { name: tracker.title }),
      ).toBeVisible();

      // Wait for FollowButton to finish initializing (idle → not-following) to prevent
      // layout shift that causes the Share button click to miss
      await expect(page.getByRole("button", { name: /^follow$/i })).toBeEnabled(
        { timeout: 10000 },
      );

      const shareButton = page.getByRole("button", { name: /share/i });
      await expect(shareButton).toBeVisible();
      await shareButton.click();

      // Wait for share dialog to appear and complete
      // Use text assertion instead of waitForDialog to avoid ambiguity with cookie consent banner role="dialog"
      await expect(page.getByText("Share Link Created")).toBeVisible({
        timeout: 30000,
      });

      const shareUrlElement = page
        .locator("code")
        .filter({ hasText: /\/share\// });
      await expect(shareUrlElement).toBeVisible();

      const shareUrl = await shareUrlElement.textContent();
      expect(shareUrl).toMatch(/\/share\/[A-Za-z0-9_-]{21}/);

      await expect(
        page.getByRole("button", { name: /copy link/i }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: /open/i })).toBeVisible();
      await expect(page.getByText(/expire in 30 days/i)).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  // Flow: F8 — Brief sharing (anonymous access to shared brief)
  test("should access shared tracker without authentication [F8]", async ({
    page,
    authenticatedUser,
    db,
    browser,
  }) => {
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Blockchain Updates",
      description: "Latest blockchain developments",
      settings: { topics: ["Blockchain", "Crypto"] },
      template_type: "news",
      template_category: "Finance",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    const share = await database.createShare(
      digest.id,
      authenticatedUser.id,
      null,
    );

    const shareUrl = `/share/${share.share_token}`;

    const incognitoContext = await browser.newContext();
    const incognitoPage = await incognitoContext.newPage();

    try {
      await incognitoPage.goto(shareUrl);
      await waitForComponentLoad(incognitoPage, "brief-delivery-content");

      await baseExpect(
        incognitoPage.locator("[data-testid='brief-header-shared-badge']"),
      ).toBeVisible();
      await baseExpect(
        incognitoPage.locator("[data-testid='brief-bottom-cta']"),
      ).toContainText(/create your own brief/i);
    } finally {
      await incognitoPage.close();
      await incognitoContext.close();
      await db.deleteTracker(tracker.id);
    }
  });
});
