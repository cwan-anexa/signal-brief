/**
 * Tests for Tier Limits and Validation
 */

import { describe, it, expect } from "@jest/globals";
import {
  TIER_LIMITS,
  getTierLimits,
  canAssignWeeklySlot,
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

  it("should enforce free tier has zero weekly slots", () => {
    expect(TIER_LIMITS.free.weekly_slots).toBe(0);
  });

  it("should enforce free tier has zero monthly credits", () => {
    expect(TIER_LIMITS.free.credits_monthly).toBe(0);
  });

  it("should enforce free tier has 40 lifetime credits", () => {
    expect(TIER_LIMITS.free.lifetime_credits).toBe(40);
  });

  it("should enforce paid tiers have zero lifetime credits", () => {
    expect(TIER_LIMITS.starter.lifetime_credits).toBe(0);
    expect(TIER_LIMITS.pro.lifetime_credits).toBe(0);
    expect(TIER_LIMITS.business.lifetime_credits).toBe(0);
  });

  it("should enforce correct weekly slot limits per tier", () => {
    expect(TIER_LIMITS.free.weekly_slots).toBe(0);
    expect(TIER_LIMITS.starter.weekly_slots).toBe(2);
    expect(TIER_LIMITS.pro.weekly_slots).toBe(10);
    expect(TIER_LIMITS.business.weekly_slots).toBe(30);
  });

  it("should enforce correct monthly credit limits per tier", () => {
    expect(TIER_LIMITS.free.credits_monthly).toBe(0);
    expect(TIER_LIMITS.starter.credits_monthly).toBe(300);
    expect(TIER_LIMITS.pro.credits_monthly).toBe(1500);
    expect(TIER_LIMITS.business.credits_monthly).toBe(5000);
  });

  it("should enforce correct history retention per tier", () => {
    expect(TIER_LIMITS.free.history_days).toBe(14);
    expect(TIER_LIMITS.starter.history_days).toBe(90);
    expect(TIER_LIMITS.pro.history_days).toBe(365);
    expect(TIER_LIMITS.business.history_days).toBe(730);
  });

  it("should enforce paid tiers have weekly slots", () => {
    expect(TIER_LIMITS.starter.weekly_slots).toBeGreaterThan(0);
    expect(TIER_LIMITS.pro.weekly_slots).toBeGreaterThan(0);
    expect(TIER_LIMITS.business.weekly_slots).toBeGreaterThan(0);
  });

  it("should not have trackers_max or daily_slots fields", () => {
    const freeLimits = TIER_LIMITS.free as Record<string, unknown>;
    expect(freeLimits["trackers_max"]).toBeUndefined();
    expect(freeLimits["daily_slots"]).toBeUndefined();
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

describe("canAssignWeeklySlot", () => {
  it("should allow weekly slot assignment when under limit", () => {
    expect(canAssignWeeklySlot("starter", 0)).toBe(true);
    expect(canAssignWeeklySlot("starter", 1)).toBe(true);
    expect(canAssignWeeklySlot("pro", 9)).toBe(true);
  });

  it("should block weekly slot assignment when at limit", () => {
    expect(canAssignWeeklySlot("starter", 2)).toBe(false);
    expect(canAssignWeeklySlot("pro", 10)).toBe(false);
    expect(canAssignWeeklySlot("business", 30)).toBe(false);
  });

  it("should block weekly slot assignment for free tier", () => {
    expect(canAssignWeeklySlot("free", 0)).toBe(false);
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
  it("should recommend next tier in sequence for weekly_slots", () => {
    expect(getRecommendedUpgradeTier("free", "weekly_slots")).toBe("starter");
    expect(getRecommendedUpgradeTier("starter", "weekly_slots")).toBe("pro");
    expect(getRecommendedUpgradeTier("pro", "weekly_slots")).toBe("business");
  });

  it("should recommend next tier in sequence for credits", () => {
    expect(getRecommendedUpgradeTier("free", "credits")).toBe("starter");
    expect(getRecommendedUpgradeTier("starter", "credits")).toBe("pro");
    expect(getRecommendedUpgradeTier("pro", "credits")).toBe("business");
  });

  it("should return current tier when already at max", () => {
    expect(getRecommendedUpgradeTier("business", "weekly_slots")).toBe(
      "business",
    );
    expect(getRecommendedUpgradeTier("business", "credits")).toBe("business");
  });
});

describe("getRemainingSlots", () => {
  it("should calculate remaining weekly slots correctly", () => {
    const result = getRemainingSlots("starter", 1);
    expect(result.weekly).toEqual({ remaining: 1, max: 2 });
  });

  it("should return zero remaining when at limit", () => {
    const result = getRemainingSlots("starter", 2);
    expect(result.weekly).toEqual({ remaining: 0, max: 2 });
  });

  it("should handle free tier with zero slots", () => {
    const result = getRemainingSlots("free", 0);
    expect(result.weekly).toEqual({ remaining: 0, max: 0 });
  });

  it("should return only weekly field (no daily)", () => {
    const result = getRemainingSlots("pro", 5) as Record<string, unknown>;
    expect(result["daily"]).toBeUndefined();
    expect(result.weekly).toBeDefined();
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

  it("should have ask_live_web cost of 10 (web search is the expensive path)", () => {
    expect(CREDIT_COSTS.ask_live_web).toBe(10);
  });
});

describe("removed helpers — not exported", () => {
  it("canCreateTracker should not be exported", () => {
    const mod = require("../limits") as Record<string, unknown>;
    expect(mod["canCreateTracker"]).toBeUndefined();
  });

  it("canAssignSlot should not be exported", () => {
    const mod = require("../limits") as Record<string, unknown>;
    expect(mod["canAssignSlot"]).toBeUndefined();
  });
});
