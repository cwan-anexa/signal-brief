/**
 * Tests for Tier Limits and Validation
 */

import { describe, it, expect } from "@jest/globals";
import {
  TIER_LIMITS,
  getTierLimits,
  canCreateTracker,
  canAssignSlot,
  hasEnoughCredits,
  getRecommendedUpgradeTier,
  getRemainingSlots,
  allowsEmailDelivery,
  getCreditCost,
  CREDIT_COSTS,
} from "../limits";
import type { SubscriptionTier } from "../limits";

describe("TIER_LIMITS", () => {
  it("should define limits for all tiers", () => {
    expect(TIER_LIMITS.free).toBeDefined();
    expect(TIER_LIMITS.starter).toBeDefined();
    expect(TIER_LIMITS.pro).toBeDefined();
    expect(TIER_LIMITS.business).toBeDefined();
  });

  it("should enforce free tier has zero automation slots", () => {
    expect(TIER_LIMITS.free.daily_slots).toBe(0);
    expect(TIER_LIMITS.free.weekly_slots).toBe(0);
  });

  it("should enforce free tier has zero monthly credits", () => {
    expect(TIER_LIMITS.free.credits_monthly).toBe(0);
  });

  it("should enforce correct tracker limits per tier", () => {
    expect(TIER_LIMITS.free.trackers_max).toBe(1);
    expect(TIER_LIMITS.starter.trackers_max).toBe(5);
    expect(TIER_LIMITS.pro.trackers_max).toBe(25);
    expect(TIER_LIMITS.business.trackers_max).toBe(100);
  });

  it("should enforce paid tiers have automation slots", () => {
    expect(TIER_LIMITS.starter.daily_slots).toBeGreaterThan(0);
    expect(TIER_LIMITS.pro.daily_slots).toBeGreaterThan(0);
    expect(TIER_LIMITS.business.daily_slots).toBeGreaterThan(0);
  });
});

describe("getTierLimits", () => {
  it("should return correct limits for each tier", () => {
    expect(getTierLimits("free")).toEqual(TIER_LIMITS.free);
    expect(getTierLimits("starter")).toEqual(TIER_LIMITS.starter);
    expect(getTierLimits("pro")).toEqual(TIER_LIMITS.pro);
    expect(getTierLimits("business")).toEqual(TIER_LIMITS.business);
  });
});

describe("canCreateTracker", () => {
  it("should allow tracker creation when under limit", () => {
    expect(canCreateTracker("free", 0)).toBe(true);
    expect(canCreateTracker("starter", 4)).toBe(true);
    expect(canCreateTracker("pro", 24)).toBe(true);
  });

  it("should block tracker creation when at limit", () => {
    expect(canCreateTracker("free", 1)).toBe(false);
    expect(canCreateTracker("starter", 5)).toBe(false);
    expect(canCreateTracker("pro", 25)).toBe(false);
  });

  it("should block tracker creation when over limit", () => {
    expect(canCreateTracker("free", 2)).toBe(false);
    expect(canCreateTracker("starter", 10)).toBe(false);
  });
});

describe("canAssignSlot", () => {
  it("should allow slot assignment when under limit", () => {
    expect(canAssignSlot("starter", "daily", 0)).toBe(true);
    expect(canAssignSlot("starter", "weekly", 3)).toBe(true);
    expect(canAssignSlot("pro", "daily", 4)).toBe(true);
  });

  it("should block slot assignment when at limit", () => {
    expect(canAssignSlot("starter", "daily", 1)).toBe(false);
    expect(canAssignSlot("starter", "weekly", 4)).toBe(false);
    expect(canAssignSlot("pro", "daily", 5)).toBe(false);
  });

  it("should block slot assignment for free tier", () => {
    expect(canAssignSlot("free", "daily", 0)).toBe(false);
    expect(canAssignSlot("free", "weekly", 0)).toBe(false);
  });
});

describe("hasEnoughCredits", () => {
  it("should return true when credits are sufficient", () => {
    expect(hasEnoughCredits(10, 5)).toBe(true);
    expect(hasEnoughCredits(8, 8)).toBe(true);
  });

  it("should return false when credits are insufficient", () => {
    expect(hasEnoughCredits(5, 10)).toBe(false);
    expect(hasEnoughCredits(7, 8)).toBe(false);
  });
});

describe("getRecommendedUpgradeTier", () => {
  it("should recommend next tier in sequence", () => {
    expect(getRecommendedUpgradeTier("free", "trackers")).toBe("starter");
    expect(getRecommendedUpgradeTier("starter", "daily_slots")).toBe("pro");
    expect(getRecommendedUpgradeTier("pro", "credits")).toBe("business");
  });

  it("should return current tier when already at max", () => {
    expect(getRecommendedUpgradeTier("business", "trackers")).toBe("business");
  });
});

describe("getRemainingSlots", () => {
  it("should calculate remaining slots correctly", () => {
    const result = getRemainingSlots("starter", 0, 2);
    expect(result.daily).toEqual({ remaining: 1, max: 1 });
    expect(result.weekly).toEqual({ remaining: 2, max: 4 });
  });

  it("should return zero remaining when at limit", () => {
    const result = getRemainingSlots("starter", 1, 4);
    expect(result.daily).toEqual({ remaining: 0, max: 1 });
    expect(result.weekly).toEqual({ remaining: 0, max: 4 });
  });

  it("should handle free tier with zero slots", () => {
    const result = getRemainingSlots("free", 0, 0);
    expect(result.daily).toEqual({ remaining: 0, max: 0 });
    expect(result.weekly).toEqual({ remaining: 0, max: 0 });
  });
});

describe("allowsEmailDelivery", () => {
  it("should block email delivery for free tier", () => {
    expect(allowsEmailDelivery("free")).toBe(false);
  });

  it("should allow email delivery for paid tiers", () => {
    expect(allowsEmailDelivery("starter")).toBe(true);
    expect(allowsEmailDelivery("pro")).toBe(true);
    expect(allowsEmailDelivery("business")).toBe(true);
  });
});

describe("getCreditCost", () => {
  it("should return correct credit costs for actions", () => {
    expect(getCreditCost("ask")).toBe(1);
    expect(getCreditCost("manual_refresh")).toBe(8);
    expect(getCreditCost("ask_live_web")).toBe(10);
  });
});

describe("CREDIT_COSTS", () => {
  it("should define costs for all actions", () => {
    expect(CREDIT_COSTS.ask).toBe(1);
    expect(CREDIT_COSTS.manual_refresh).toBe(8);
    expect(CREDIT_COSTS.ask_live_web).toBe(10);
  });
});
