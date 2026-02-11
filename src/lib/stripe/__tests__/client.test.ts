/**
 * Stripe Client Tests
 *
 * Tests for tier limits provisioning logic and date calculations.
 */

// Mock Stripe SDK before importing client
jest.mock("stripe", () => {
  return jest.fn().mockImplementation(() => ({}));
});

// Set required env vars before importing
process.env.STRIPE_SECRET_KEY = "sk_test_mock";

import { getTierLimits, getNextResetDate, TIER_CONFIG } from "../client";

describe("Stripe Client", () => {
  describe("TIER_CONFIG", () => {
    it("should have correct starter tier configuration", () => {
      expect(TIER_CONFIG.starter).toEqual({
        name: "Starter",
        price: "$7.99/mo",
        daily_slots: 1,
        weekly_slots: 4,
        flex_credits_monthly: 300,
        history_retention_days: 90,
      });
    });

    it("should have correct pro tier configuration", () => {
      expect(TIER_CONFIG.pro).toEqual({
        name: "Pro",
        price: "$19.99/mo",
        daily_slots: 5,
        weekly_slots: 20,
        flex_credits_monthly: 1500,
        history_retention_days: 365,
      });
    });

    it("should have correct business tier configuration", () => {
      expect(TIER_CONFIG.business).toEqual({
        name: "Business",
        price: "$49.99/mo",
        daily_slots: 15,
        weekly_slots: 85,
        flex_credits_monthly: 5000,
        history_retention_days: 730,
      });
    });
  });

  describe("getTierLimits", () => {
    it("should return correct limits for starter tier", () => {
      const limits = getTierLimits("starter");

      expect(limits).toEqual({
        daily_slots: 1,
        weekly_slots: 4,
        flex_credits_remaining: 300,
        flex_credits_monthly_allowance: 300,
        history_retention_days: 90,
      });
    });

    it("should return correct limits for pro tier", () => {
      const limits = getTierLimits("pro");

      expect(limits).toEqual({
        daily_slots: 5,
        weekly_slots: 20,
        flex_credits_remaining: 1500,
        flex_credits_monthly_allowance: 1500,
        history_retention_days: 365,
      });
    });

    it("should return correct limits for business tier", () => {
      const limits = getTierLimits("business");

      expect(limits).toEqual({
        daily_slots: 15,
        weekly_slots: 85,
        flex_credits_remaining: 5000,
        flex_credits_monthly_allowance: 5000,
        history_retention_days: 730,
      });
    });

    it("should set initial credits equal to monthly allowance", () => {
      const starterLimits = getTierLimits("starter");
      expect(starterLimits.flex_credits_remaining).toBe(
        starterLimits.flex_credits_monthly_allowance
      );

      const proLimits = getTierLimits("pro");
      expect(proLimits.flex_credits_remaining).toBe(
        proLimits.flex_credits_monthly_allowance
      );

      const businessLimits = getTierLimits("business");
      expect(businessLimits.flex_credits_remaining).toBe(
        businessLimits.flex_credits_monthly_allowance
      );
    });
  });

  describe("getNextResetDate", () => {
    it("should return date exactly 1 month in the future", () => {
      const now = new Date("2026-02-11T10:00:00Z");
      jest.useFakeTimers();
      jest.setSystemTime(now);

      const resetDate = getNextResetDate();

      expect(resetDate.getFullYear()).toBe(2026);
      expect(resetDate.getMonth()).toBe(2); // March (0-indexed)
      expect(resetDate.getDate()).toBe(11);

      jest.useRealTimers();
    });

    it("should handle month overflow correctly", () => {
      const now = new Date("2026-12-15T10:00:00Z");
      jest.useFakeTimers();
      jest.setSystemTime(now);

      const resetDate = getNextResetDate();

      expect(resetDate.getFullYear()).toBe(2027);
      expect(resetDate.getMonth()).toBe(0); // January (0-indexed)
      expect(resetDate.getDate()).toBe(15);

      jest.useRealTimers();
    });

    it("should handle end of month edge cases", () => {
      const now = new Date("2026-01-31T10:00:00Z");
      jest.useFakeTimers();
      jest.setSystemTime(now);

      const resetDate = getNextResetDate();

      // JavaScript automatically adjusts to valid date
      // Jan 31 + 1 month = Mar 3 (since Feb doesn't have 31 days)
      expect(resetDate.getFullYear()).toBe(2026);
      expect(resetDate.getMonth()).toBe(2); // March (0-indexed)
      expect(resetDate.getDate()).toBe(3); // Overflow to March 3

      jest.useRealTimers();
    });

    it("should return a Date object", () => {
      const resetDate = getNextResetDate();
      expect(resetDate).toBeInstanceOf(Date);
    });

    it("should return a valid future date", () => {
      const now = new Date();
      const resetDate = getNextResetDate();

      expect(resetDate.getTime()).toBeGreaterThan(now.getTime());
    });
  });

  describe("tier progression", () => {
    it("should show increasing slot counts across tiers", () => {
      const starterLimits = getTierLimits("starter");
      const proLimits = getTierLimits("pro");
      const businessLimits = getTierLimits("business");

      expect(proLimits.daily_slots).toBeGreaterThan(starterLimits.daily_slots);
      expect(businessLimits.daily_slots).toBeGreaterThan(proLimits.daily_slots);

      expect(proLimits.weekly_slots).toBeGreaterThan(starterLimits.weekly_slots);
      expect(businessLimits.weekly_slots).toBeGreaterThan(proLimits.weekly_slots);
    });

    it("should show increasing credit allowances across tiers", () => {
      const starterLimits = getTierLimits("starter");
      const proLimits = getTierLimits("pro");
      const businessLimits = getTierLimits("business");

      expect(proLimits.flex_credits_monthly_allowance).toBeGreaterThan(
        starterLimits.flex_credits_monthly_allowance
      );
      expect(businessLimits.flex_credits_monthly_allowance).toBeGreaterThan(
        proLimits.flex_credits_monthly_allowance
      );
    });

    it("should show increasing history retention across tiers", () => {
      const starterLimits = getTierLimits("starter");
      const proLimits = getTierLimits("pro");
      const businessLimits = getTierLimits("business");

      expect(proLimits.history_retention_days).toBeGreaterThan(
        starterLimits.history_retention_days
      );
      expect(businessLimits.history_retention_days).toBeGreaterThan(
        proLimits.history_retention_days
      );
    });
  });
});
