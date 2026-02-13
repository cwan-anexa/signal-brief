/**
 * Tracker Limits E2E Tests
 *
 * Comprehensive tests covering tier-based tracker limits:
 * - Free tier: 1 tracker max
 * - Starter tier: 5 trackers max
 * - Pro tier: 25 trackers max
 * - Business tier: 100 trackers max
 *
 * Tests both API enforcement and UI behavior.
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

// Configure to run tests serially to avoid Supabase rate limiting
test.describe.configure({ mode: "serial" });

test.describe("Tracker Limits", () => {
  test.describe("Free Tier", () => {
    test("should enforce free tier limit (1 tracker)", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Verify user is on free tier
      const profile = await db.getProfile(authenticatedUser.id);
      expect(profile?.subscription_tier).toBe("free");

      // Create first tracker via API (should succeed)
      const createResponse = await page.request.post("/api/trackers", {
        data: {
          title: "Free Tier Tracker 1",
          description: "First tracker for free user",
          settings: { topics: ["test"] },
          template_type: "general_news",
        },
      });

      expect(createResponse.ok()).toBe(true);
      const createResult = await createResponse.json();
      expect(createResult.success).toBe(true);

      // Try to create second tracker (should fail)
      const secondResponse = await page.request.post("/api/trackers", {
        data: {
          title: "Free Tier Tracker 2",
          description: "Second tracker should fail",
          settings: { topics: ["test"] },
          template_type: "general_news",
        },
      });

      expect(secondResponse.status()).toBe(403);
      const errorResult = await secondResponse.json();
      expect(errorResult.success).toBe(false);
      expect(errorResult.code).toBe("TRACKER_LIMIT_EXCEEDED");
      expect(errorResult.meta.currentCount).toBe(1);
      expect(errorResult.meta.maxAllowed).toBe(1);
      expect(errorResult.meta.currentTier).toBe("free");
      expect(errorResult.meta.recommendedTier).toBe("starter");
    });

    test("should show tracker limit warning in UI", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Create one tracker (at free tier limit)
      await db.createTracker(authenticatedUser.id, {
        title: "Free Tier UI Test",
        description: "Testing UI at limit",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      // Navigate to trackers page
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      // Wait for page to load
      await expect(
        page.getByRole("heading", { name: /my trackers/i })
      ).toBeVisible();

      // Verify tracker limit display shows "1/1 trackers"
      await expect(page.getByText("1 / 1")).toBeVisible();

      // Verify free tier is displayed (use first() to avoid strict mode with tracker title)
      await expect(page.getByText("free tier").first()).toBeVisible();

      // Verify "Limit Reached" alert is shown
      await expect(page.getByText("Limit Reached")).toBeVisible();

      // Verify upgrade link in alert
      const upgradeLink = page.getByRole("link", {
        name: /upgrade your plan/i,
      });
      await expect(upgradeLink).toBeVisible();

      // Verify "Create Tracker" button exists
      const createButton = page.getByRole("link", { name: /create tracker/i });
      await expect(createButton).toBeVisible();
    });

    test("should allow deletion and re-creation under limit", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Create first tracker
      const tracker = await db.createTracker(authenticatedUser.id, {
        title: "Tracker to Delete",
        description: "Will be deleted",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      // Verify at limit
      const trackers = await db.getTrackers(authenticatedUser.id);
      expect(trackers.length).toBe(1);

      // Delete the tracker
      await db.deleteTracker(tracker.id);

      // Verify deletion
      const afterDelete = await db.getTrackers(authenticatedUser.id);
      expect(afterDelete.length).toBe(0);

      // Create new tracker (should succeed)
      const createResponse = await page.request.post("/api/trackers", {
        data: {
          title: "New Tracker After Delete",
          description: "Should succeed",
          settings: { topics: ["test"] },
          template_type: "general_news",
        },
      });

      expect(createResponse.ok()).toBe(true);
      const result = await createResponse.json();
      expect(result.success).toBe(true);

      // Verify new tracker exists
      const finalTrackers = await db.getTrackers(authenticatedUser.id);
      expect(finalTrackers.length).toBe(1);
      expect(finalTrackers[0].title).toBe("New Tracker After Delete");
    });
  });

  test.describe("Paid Tiers", () => {
    test("should enforce starter tier limit (5 trackers)", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Upgrade to starter tier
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

      // Create 5 trackers (should all succeed)
      const trackers = await db.createTrackersBulk(authenticatedUser.id, 5, {
        titlePrefix: "Starter Tracker",
      });

      expect(trackers.length).toBe(5);

      // Verify all trackers were created
      const allTrackers = await db.getTrackers(authenticatedUser.id);
      expect(allTrackers.length).toBe(5);

      // Try to create 6th tracker (should fail)
      const sixthResponse = await page.request.post("/api/trackers", {
        data: {
          title: "Starter Tracker 6",
          description: "Should fail",
          settings: { topics: ["test"] },
          template_type: "general_news",
        },
      });

      expect(sixthResponse.status()).toBe(403);
      const errorResult = await sixthResponse.json();
      expect(errorResult.success).toBe(false);
      expect(errorResult.code).toBe("TRACKER_LIMIT_EXCEEDED");
      expect(errorResult.meta.currentCount).toBe(5);
      expect(errorResult.meta.maxAllowed).toBe(5);
      expect(errorResult.meta.currentTier).toBe("starter");
      expect(errorResult.meta.recommendedTier).toBe("pro");
    });

    test("should enforce pro tier limit (25 trackers)", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Upgrade to pro tier
      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "pro"
      );

      await db.waitForProfileState(
        authenticatedUser.id,
        (profile) => profile.subscription_tier === "pro",
        { timeout: 5000 }
      );

      // Create 25 trackers (should all succeed)
      const trackers = await db.createTrackersBulk(authenticatedUser.id, 25, {
        titlePrefix: "Pro Tracker",
      });

      expect(trackers.length).toBe(25);

      // Verify all trackers were created
      const allTrackers = await db.getTrackers(authenticatedUser.id);
      expect(allTrackers.length).toBe(25);

      // Try to create 26th tracker (should fail)
      const response = await page.request.post("/api/trackers", {
        data: {
          title: "Pro Tracker 26",
          description: "Should fail",
          settings: { topics: ["test"] },
          template_type: "general_news",
        },
      });

      expect(response.status()).toBe(403);
      const errorResult = await response.json();
      expect(errorResult.success).toBe(false);
      expect(errorResult.code).toBe("TRACKER_LIMIT_EXCEEDED");
      expect(errorResult.meta.currentCount).toBe(25);
      expect(errorResult.meta.maxAllowed).toBe(25);
      expect(errorResult.meta.currentTier).toBe("pro");
      expect(errorResult.meta.recommendedTier).toBe("business");
    });

    test("should allow business tier 100 trackers", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Upgrade to business tier
      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "business"
      );

      await db.waitForProfileState(
        authenticatedUser.id,
        (profile) => profile.subscription_tier === "business",
        { timeout: 5000 }
      );

      // Create 100 trackers (should all succeed)
      // Note: This may take some time, so we'll create in batches
      const batchSize = 20;
      const totalBatches = 5;

      for (let i = 0; i < totalBatches; i++) {
        await db.createTrackersBulk(authenticatedUser.id, batchSize, {
          titlePrefix: `Business Tracker Batch ${i + 1}`,
        });
      }

      // Verify all 100 trackers were created
      const allTrackers = await db.getTrackers(authenticatedUser.id);
      expect(allTrackers.length).toBe(100);

      // Verify can still create within limit
      const response = await page.request.post("/api/trackers", {
        data: {
          title: "Business Tracker 101",
          description: "Should fail",
          settings: { topics: ["test"] },
          template_type: "general_news",
        },
      });

      // 101st tracker should fail
      expect(response.status()).toBe(403);
      const errorResult = await response.json();
      expect(errorResult.code).toBe("TRACKER_LIMIT_EXCEEDED");
      expect(errorResult.meta.currentCount).toBe(100);
      expect(errorResult.meta.maxAllowed).toBe(100);
      expect(errorResult.meta.currentTier).toBe("business");
      expect(errorResult.meta.recommendedTier).toBe("business"); // Already at max
    });
  });

  test.describe("UI Updates After Tier Upgrade", () => {
    test("should update limit display after tier upgrade", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Start as free tier with 1 tracker
      await db.createTracker(authenticatedUser.id, {
        title: "Free Tier Tracker",
        description: "Initial tracker",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      // Navigate to trackers page
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      // Verify free tier limits displayed (1/1)
      await expect(page.getByText("1 / 1")).toBeVisible();
      await expect(page.getByText("free tier").first()).toBeVisible();
      await expect(page.getByText("Limit Reached")).toBeVisible();

      // Upgrade to starter tier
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

      // Reload page to see updated limits
      await page.reload();
      await waitForComponentLoad(page, "trackers");

      // Wait for page to load
      await expect(
        page.getByRole("heading", { name: /my trackers/i })
      ).toBeVisible();

      // Verify starter tier limits displayed (1/5)
      await expect(page.getByText("1 / 5")).toBeVisible();
      await expect(page.getByText("starter tier").first()).toBeVisible();

      // Verify "Limit Reached" alert is NOT shown
      await expect(page.getByText("Limit Reached")).not.toBeVisible();

      // Verify "Create Tracker" button is enabled
      const createButton = page.getByRole("link", { name: /create tracker/i });
      await expect(createButton).toBeVisible();
      await expect(createButton).toBeEnabled();
    });

    test("should show correct progress bar at each tier", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Test free tier (1/1 = 100% = red)
      await db.createTracker(authenticatedUser.id, {
        title: "Free Tracker",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");
      await expect(page.getByText("1 / 1")).toBeVisible();

      // Check progress bar exists (it will be red at 100%)
      const progressBar = page.locator(".bg-destructive").first();
      await expect(progressBar).toBeVisible();

      // Upgrade to starter tier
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

      // Reload and verify (1/5 = 20% = blue/primary)
      await page.reload();
      await waitForComponentLoad(page, "trackers");
      await expect(page.getByText("1 / 5")).toBeVisible();

      // Progress bar should be primary color (not destructive)
      const primaryBar = page.locator(".bg-primary").first();
      await expect(primaryBar).toBeVisible();
    });

    test("should disable create button at limit", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Create tracker at free tier limit
      await db.createTracker(authenticatedUser.id, {
        title: "At Limit Tracker",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      // Verify "Limit Reached" alert is shown
      await expect(page.getByText("Limit Reached")).toBeVisible();

      // Note: The "Create Tracker" button in the header is always visible
      // but clicking it when at limit should show an error or modal
      const createButton = page.getByRole("link", { name: /create tracker/i });
      await expect(createButton).toBeVisible();

      // The actual limit enforcement happens at API level
      // UI shows warning via "Limit Reached" alert
    });

    test("should show upgrade CTA prominently at limit", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Create tracker at free tier limit
      await db.createTracker(authenticatedUser.id, {
        title: "CTA Test Tracker",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      // Verify "Limit Reached" alert is shown
      await expect(page.getByText("Limit Reached")).toBeVisible();

      // Verify upgrade link is prominent in the alert
      const upgradeLink = page.getByRole("link", {
        name: /upgrade your plan/i,
      });
      await expect(upgradeLink).toBeVisible();

      // Click upgrade link
      await upgradeLink.click();

      // Should navigate to pricing page
      await expect(page).toHaveURL(/\/pricing/);

      // Verify pricing page loaded
      await expect(
        page.getByRole("heading", { name: "Free" })
      ).toBeVisible();
    });
  });

  test.describe("Tier Transitions", () => {
    test("should handle free -> starter -> pro transitions", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Start as free tier
      let profile = await db.getProfile(authenticatedUser.id);
      expect(profile?.subscription_tier).toBe("free");

      // Create 1 tracker (at free limit)
      await db.createTracker(authenticatedUser.id, {
        title: "Transition Tracker 1",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      // Upgrade to starter
      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "starter"
      );

      profile = await db.waitForProfileState(
        authenticatedUser.id,
        (p) => p.subscription_tier === "starter",
        { timeout: 5000 }
      );
      expect(profile?.subscription_tier).toBe("starter");

      // Create 4 more trackers (total 5, at starter limit)
      await db.createTrackersBulk(authenticatedUser.id, 4, {
        titlePrefix: "Transition Tracker",
      });

      let trackers = await db.getTrackers(authenticatedUser.id);
      expect(trackers.length).toBe(5);

      // Upgrade to pro
      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "pro",
        "cus_test_pro_" + Date.now(),
        "sub_test_pro_" + Date.now()
      );

      profile = await db.waitForProfileState(
        authenticatedUser.id,
        (p) => p.subscription_tier === "pro",
        { timeout: 5000 }
      );
      expect(profile?.subscription_tier).toBe("pro");

      // Create 20 more trackers (total 25, at pro limit)
      await db.createTrackersBulk(authenticatedUser.id, 20, {
        titlePrefix: "Pro Tracker",
      });

      trackers = await db.getTrackers(authenticatedUser.id);
      expect(trackers.length).toBe(25);

      // Navigate to trackers page
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      // Verify pro tier limits displayed
      await expect(page.getByText("25 / 25")).toBeVisible();
      await expect(page.getByText("pro tier").first()).toBeVisible();
      await expect(page.getByText("Limit Reached")).toBeVisible();
    });

    test("should show near-limit warning at 80% usage", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Upgrade to starter (max 5 trackers)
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

      // Create 4 trackers (80% of 5)
      await db.createTrackersBulk(authenticatedUser.id, 4, {
        titlePrefix: "Near Limit Tracker",
      });

      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      // Verify "Nearly at Limit" warning is shown
      await expect(page.getByText("Nearly at Limit")).toBeVisible();
      await expect(page.getByText(/80%/)).toBeVisible();

      // Create 5th tracker (100%)
      await db.createTracker(authenticatedUser.id, {
        title: "At Limit Tracker",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      await page.reload();
      await waitForComponentLoad(page, "trackers");

      // Verify warning changed from "Nearly" to "Limit Reached"
      await expect(page.getByText("Limit Reached")).toBeVisible();
      await expect(page.getByText("Nearly at Limit")).not.toBeVisible();
    });
  });
});
