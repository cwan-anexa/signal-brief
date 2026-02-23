/**
 * Tracker Limits E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * P2: Cadence picker (free/paid gating)
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

test.describe.configure({ mode: "serial" });

test.describe("Tracker Limits - Free/Paid Gating [P2]", () => {
  // Flow: P2 — Cadence picker (free tier gating - 1 tracker max)
  test("should enforce free tier limit (1 tracker) [P2]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    const profile = await db.getProfile(authenticatedUser.id);
    expect(profile?.subscription_tier).toBe("free");

    const createResponse = await page.request.post("/api/briefs", {
      data: {
        settings: {
          watchFor: "Track regulatory and market developments for free tier test",
          whyItMatters: "First tracker for free user limit testing",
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
          watchFor: "Track regulatory and market developments for second tracker test",
          whyItMatters: "Second tracker should be rejected by free tier limit",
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
  });

  // Flow: P2 — Cadence picker (free tier UI warning)
  test("should show tracker limit warning in UI at free tier [P2]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    await db.createTracker(authenticatedUser.id, {
      title: "Free Tier UI Test",
      description: "Testing UI at limit",
      settings: { topics: ["test"] },
      template_type: "general_news",
    });

    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    await expect(page.getByText("1 / 1")).toBeVisible();
    await expect(page.getByText("free tier").first()).toBeVisible();
    await expect(page.getByText("Limit Reached")).toBeVisible();

    const upgradeLink = page.getByRole("link", {
      name: /upgrade your plan/i,
    });
    await expect(upgradeLink).toBeVisible();
  });

  // Flow: P2 — Cadence picker (UI updates after tier upgrade)
  test("should update limit display after tier upgrade [P2]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    await db.createTracker(authenticatedUser.id, {
      title: "Free Tier Tracker",
      description: "Initial tracker",
      settings: { topics: ["test"] },
      template_type: "general_news",
    });

    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    await expect(page.getByText("1 / 1")).toBeVisible();
    await expect(page.getByText("Limit Reached")).toBeVisible();

    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "starter"
    );

    await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "starter",
      { timeout: 5000 }
    );

    await page.reload();
    await waitForComponentLoad(page, "briefs");

    await expect(page.getByText("1 / 5")).toBeVisible();
    await expect(page.getByText("starter tier").first()).toBeVisible();
    await expect(page.getByText("Limit Reached")).not.toBeVisible();
  });
});
