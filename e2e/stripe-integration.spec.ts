/**
 * E2E Tests: Stripe Integration
 *
 * Tests the complete Stripe subscription flow:
 * - Pricing page navigation
 * - Checkout flow (simulated via webhooks)
 * - Settings page with subscription management
 * - Tier upgrades and downgrades
 */

import { test, expect } from "./fixtures";

test.describe("Stripe Integration", () => {
  test.describe("Pricing Page", () => {
    test("should display all subscription tiers", async ({ page }) => {
      await page.goto("/pricing");

      // Verify tier cards are visible
      await expect(page.getByText("Starter")).toBeVisible();
      await expect(page.getByText("Pro")).toBeVisible();
      await expect(page.getByText("Business")).toBeVisible();

      // Verify pricing
      await expect(page.getByText("$7.99/mo")).toBeVisible();
      await expect(page.getByText("$19.99/mo")).toBeVisible();
      await expect(page.getByText("$49.99/mo")).toBeVisible();
    });

    test("should show CTA buttons for each tier", async ({ page }) => {
      await page.goto("/pricing");

      // Find all "Get Started" buttons
      const ctaButtons = page.getByRole("button", { name: /get started/i });
      await expect(ctaButtons).toHaveCount(3);
    });

    test("unauthenticated users should be redirected to login", async ({
      page,
    }) => {
      await page.goto("/pricing");

      // Click upgrade button
      const starterButton = page
        .getByRole("button", { name: /get started/i })
        .first();
      await starterButton.click();

      // Should redirect to login
      await expect(page).toHaveURL(/\/login/);
    });
  });

  test.describe("Checkout Flow", () => {
    test("should upgrade to Starter tier via webhook", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Verify user starts as free tier
      const initialProfile = await db.getProfile(authenticatedUser.id);
      expect(initialProfile?.subscription_tier).toBe("free");

      // Simulate successful checkout webhook
      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "starter"
      );

      // Wait for webhook to process and update profile
      const updatedProfile = await db.waitForProfileState(
        authenticatedUser.id,
        (profile) => profile.subscription_tier === "starter",
        { timeout: 5000 }
      );

      // Verify tier upgrade
      expect(updatedProfile).not.toBeNull();
      expect(updatedProfile?.subscription_tier).toBe("starter");
      expect(updatedProfile?.stripe_customer_id).toMatch(/^cus_test_/);
      expect(updatedProfile?.stripe_subscription_id).toMatch(/^sub_test_/);

      // Verify tier limits
      expect(updatedProfile?.daily_slots).toBe(1);
      expect(updatedProfile?.weekly_slots).toBe(4);
      expect(updatedProfile?.flex_credits_remaining).toBe(300);
      expect(updatedProfile?.flex_credits_monthly_allowance).toBe(300);
      expect(updatedProfile?.history_retention_days).toBe(90);
    });

    test("should upgrade to Pro tier via webhook", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Simulate Pro tier checkout
      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "pro"
      );

      // Wait for webhook to process
      const updatedProfile = await db.waitForProfileState(
        authenticatedUser.id,
        (profile) => profile.subscription_tier === "pro",
        { timeout: 5000 }
      );

      // Verify Pro tier limits
      expect(updatedProfile?.subscription_tier).toBe("pro");
      expect(updatedProfile?.daily_slots).toBe(5);
      expect(updatedProfile?.weekly_slots).toBe(20);
      expect(updatedProfile?.flex_credits_remaining).toBe(1500);
      expect(updatedProfile?.flex_credits_monthly_allowance).toBe(1500);
      expect(updatedProfile?.history_retention_days).toBe(365);
    });

    test("should upgrade to Business tier via webhook", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Simulate Business tier checkout
      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "business"
      );

      // Wait for webhook to process
      const updatedProfile = await db.waitForProfileState(
        authenticatedUser.id,
        (profile) => profile.subscription_tier === "business",
        { timeout: 5000 }
      );

      // Verify Business tier limits
      expect(updatedProfile?.subscription_tier).toBe("business");
      expect(updatedProfile?.daily_slots).toBe(15);
      expect(updatedProfile?.weekly_slots).toBe(85);
      expect(updatedProfile?.flex_credits_remaining).toBe(5000);
      expect(updatedProfile?.flex_credits_monthly_allowance).toBe(5000);
      expect(updatedProfile?.history_retention_days).toBe(730);
    });
  });

  test.describe("Settings Page", () => {
    test("should display free tier for new users", async ({
      page,
      authenticatedUser,
    }) => {
      await page.goto("/settings");

      // Verify free tier is displayed
      await expect(page.getByText("Free")).toBeVisible();
      await expect(page.getByText("Current Plan")).toBeVisible();
    });

    test("should display Starter tier after upgrade", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Upgrade to Starter
      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "starter"
      );

      // Wait for upgrade
      await db.waitForProfileState(
        authenticatedUser.id,
        (profile) => profile.subscription_tier === "starter",
        { timeout: 5000 }
      );

      // Navigate to settings
      await page.goto("/settings");

      // Verify Starter tier is displayed
      await expect(page.getByText("Starter")).toBeVisible();
      await expect(page.getByText("$7.99/mo")).toBeVisible();

      // Verify manage subscription button exists
      const manageButton = page.getByRole("button", {
        name: /manage subscription/i,
      });
      await expect(manageButton).toBeVisible();
    });

    test("should show correct tier limits in settings", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Upgrade to Pro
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

      await page.goto("/settings");

      // Verify tier limits are displayed
      await expect(page.getByText("Pro")).toBeVisible();
      await expect(page.getByText(/5.*daily/i)).toBeVisible();
      await expect(page.getByText(/20.*weekly/i)).toBeVisible();
    });
  });

  test.describe("Subscription Cancellation", () => {
    test("should downgrade to free tier on cancellation", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // First upgrade to Starter
      await stripeHelpers.simulateCheckoutCompleted(
        baseURL,
        authenticatedUser.id,
        "starter",
        "cus_test_123",
        "sub_test_123"
      );

      await db.waitForProfileState(
        authenticatedUser.id,
        (profile) => profile.subscription_tier === "starter",
        { timeout: 5000 }
      );

      // Simulate cancellation webhook
      await stripeHelpers.simulateSubscriptionDeleted(
        baseURL,
        "sub_test_123",
        "cus_test_123"
      );

      // Wait for downgrade
      const downgradedProfile = await db.waitForProfileState(
        authenticatedUser.id,
        (profile) => profile.subscription_tier === "free",
        { timeout: 5000 }
      );

      // Verify downgrade to free tier
      expect(downgradedProfile?.subscription_tier).toBe("free");
      expect(downgradedProfile?.stripe_subscription_id).toBeNull();
      expect(downgradedProfile?.daily_slots).toBe(0);
      expect(downgradedProfile?.weekly_slots).toBe(0);
      expect(downgradedProfile?.flex_credits_monthly_allowance).toBe(0);
    });
  });

  test.describe("Feature Gating", () => {
    test("free tier users should see upgrade prompts", async ({
      page,
      authenticatedUser,
    }) => {
      await page.goto("/trackers");

      // Free tier should see upgrade prompts or limited access
      // This depends on your UI implementation
      // Example: Check for "Upgrade to unlock" messaging
      const upgradePrompt = page.getByText(/upgrade to unlock/i);
      const limitReached = page.getByText(/limit reached/i);

      // At least one should be visible for free users
      const hasPrompt = await upgradePrompt.isVisible().catch(() => false);
      const hasLimit = await limitReached.isVisible().catch(() => false);

      expect(hasPrompt || hasLimit).toBe(true);
    });

    test("paid tier users should have full access", async ({
      page,
      authenticatedUser,
      db,
      stripeHelpers,
      baseURL,
    }) => {
      // Upgrade to Pro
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

      await page.goto("/trackers");

      // Pro users should NOT see upgrade prompts for basic features
      const upgradePrompt = page.getByText(/upgrade to unlock/i);
      const hasPrompt = await upgradePrompt.isVisible().catch(() => false);

      expect(hasPrompt).toBe(false);
    });
  });
});
