/**
 * E2E Tests: Stripe Integration
 *
 * Tests mapped to user-flow-map.md:
 * E6: Manual generation (flex credits / gating)
 * P3: Deep research upgrade path
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

test.describe("Stripe Integration - Manual Generation [E6]", () => {
  // Flow: E6 — Manual generation (verify free tier has no automation slots)
  test("should upgrade to Starter tier via webhook [E6]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    const initialProfile = await db.getProfile(authenticatedUser.id);
    expect(initialProfile?.subscription_tier).toBe("free");

    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "starter"
    );

    const updatedProfile = await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "starter",
      { timeout: 5000 }
    );

    expect(updatedProfile).not.toBeNull();
    expect(updatedProfile?.subscription_tier).toBe("starter");
    expect(updatedProfile?.stripe_customer_id).toMatch(/^cus_test_/);
    expect(updatedProfile?.stripe_subscription_id).toMatch(/^sub_test_/);
    expect(updatedProfile?.daily_slots).toBe(1);
    expect(updatedProfile?.weekly_slots).toBe(4);
    expect(updatedProfile?.flex_credits_remaining).toBe(300);
  });
});

test.describe("Stripe Integration - Deep Research Upgrade [P3]", () => {
  // Flow: P3 — Deep research upgrade path
  test("should upgrade to Pro tier via webhook [P3]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "pro"
    );

    const updatedProfile = await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "pro",
      { timeout: 5000 }
    );

    expect(updatedProfile?.subscription_tier).toBe("pro");
    expect(updatedProfile?.daily_slots).toBe(5);
    expect(updatedProfile?.weekly_slots).toBe(20);
    expect(updatedProfile?.flex_credits_remaining).toBe(1500);
    expect(updatedProfile?.history_retention_days).toBe(365);
  });

  // Flow: P3 — Downgrade on cancellation (reverses upgrade path)
  test("should downgrade to free tier on cancellation [P3]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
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

    await stripeHelpers.simulateSubscriptionDeleted(
      baseURL,
      "sub_test_123",
      "cus_test_123"
    );

    const downgradedProfile = await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "free",
      { timeout: 5000 }
    );

    expect(downgradedProfile?.subscription_tier).toBe("free");
    expect(downgradedProfile?.stripe_subscription_id).toBeNull();
    expect(downgradedProfile?.daily_slots).toBe(0);
    expect(downgradedProfile?.weekly_slots).toBe(0);
  });
});
