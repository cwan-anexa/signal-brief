/**
 * Brief Config Limits E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * P2: Cadence picker (free/paid gating)
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

test.describe.configure({ mode: "serial" });

test.describe("Brief Config Limits - Free/Paid Gating [P2]", () => {
  // Flow: P2 — Cadence picker (free tier gating - 1 brief config max)
  test("should enforce free tier limit (1 brief config) [P2]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    try {
      const profile = await db.getProfile(authenticatedUser.id);
      expect(profile?.subscription_tier).toBe("free");

      const createResponse = await page.request.post("/api/briefs", {
        data: {
          settings: {
            watchFor:
              "Track regulatory and market developments for free tier test",
            whyItMatters: "First brief config for free user limit testing",
            industry: null,
            actionsFor: null,
            geographicFocus: null,
          },
          cadence: "manual",
          template_type: "general_news",
        },
      });

      expect(createResponse.ok()).toBe(true);
      const createResult = await createResponse.json();
      expect(createResult.success).toBe(true);

      const secondResponse = await page.request.post("/api/briefs", {
        data: {
          settings: {
            watchFor:
              "Track regulatory and market developments for second brief config test",
            whyItMatters:
              "Second brief config should be rejected by free tier limit",
            industry: null,
            actionsFor: null,
            geographicFocus: null,
          },
          cadence: "manual",
          template_type: "general_news",
        },
      });

      expect(secondResponse.status()).toBe(403);
      const errorResult = await secondResponse.json();
      expect(errorResult.success).toBe(false);
      expect(errorResult.code).toBe("TRACKER_LIMIT_EXCEEDED");
      expect(errorResult.meta.currentTier).toBe("free");
      expect(errorResult.meta.recommendedTier).toBe("starter");
    } finally {
      await db.deleteAllBriefConfigs(authenticatedUser.id);
    }
  });

  // Flow: P2 — Cadence picker (free tier UI warning)
  test("should show brief config limit warning in UI at free tier [P2]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const briefConfig = await db.createBriefConfig(authenticatedUser.id, {
      title: "Free Tier UI Test",
      description: "Testing UI at limit",
      settings: { topics: ["test"] },
      template_type: "general_news",
    });

    try {
      await page.goto("/briefs");
      await waitForComponentLoad(page, "briefs");

      // WatchesHeader renders "X of Y briefs" when at ≥80% limit
      await expect(
        page.getByTestId("watches-stats").getByText("1 of 1 briefs"),
      ).toBeVisible();

      // Upgrade button shown when at limit
      const upgradeLink = page.getByRole("link", {
        name: /upgrade/i,
      });
      await expect(upgradeLink).toBeVisible();
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });

  // Flow: P2 — Cadence picker (UI updates after tier upgrade)
  test("should update limit display after tier upgrade [P2]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    const briefConfig = await db.createBriefConfig(authenticatedUser.id, {
      title: "Free Tier Brief Config",
      description: "Initial brief config",
      settings: { topics: ["test"] },
      template_type: "general_news",
    });

    try {
      await page.goto("/briefs");
      await waitForComponentLoad(page, "briefs");

      await expect(
        page.getByTestId("watches-stats").getByText("1 of 1 briefs"),
      ).toBeVisible();

      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "starter",
      );

      await db.waitForProfileState(
        authenticatedUser.id,
        (profile) => profile.subscription_tier === "starter",
        { timeout: 5000 },
      );

      await page.reload();
      await waitForComponentLoad(page, "briefs");

      // After upgrade to starter (5 brief config limit), 1/5 is only 20% — below 80% threshold
      // so WatchesHeader shows "X active" instead of "X of Y briefs"
      await expect(
        page.getByTestId("watches-stats").getByText("1 active"),
      ).toBeVisible();
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });
});
