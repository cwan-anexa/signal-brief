/**
 * Rate Limit Tests
 * Tests rate limiting functionality for share creation
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { Actor } from "@/lib/auth/get-user";
import * as profileRepository from "@/lib/db/repositories/profile-repository";

// Mock profile repository
jest.mock("@/lib/db/repositories/profile-repository");

const mockGetSubscriptionTier = profileRepository.getSubscriptionTier as jest.MockedFunction<
  typeof profileRepository.getSubscriptionTier
>;

// Import after mocking
import * as rateLimit from "../rate-limit";

describe("Rate Limiting", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset rate limit store between tests (clear all entries)
    rateLimit.cleanupExpiredEntries(true);
  });

  describe("getRateLimitTier", () => {
    it("should return anonymous tier for anon actors", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      const tier = await rateLimit.getRateLimitTier(actor);

      expect(tier).toEqual({ daily: 5 });
      expect(mockGetSubscriptionTier).not.toHaveBeenCalled();
    });

    it("should return free tier for authenticated free users", async () => {
      mockGetSubscriptionTier.mockResolvedValueOnce("free");
      const actor: Actor = { actorType: "user", userId: "user-123" };

      const tier = await rateLimit.getRateLimitTier(actor);

      expect(tier).toEqual({ daily: 20 });
      expect(mockGetSubscriptionTier).toHaveBeenCalledWith("user-123");
    });

    it("should return pro tier for authenticated pro users", async () => {
      mockGetSubscriptionTier.mockResolvedValueOnce("pro");
      const actor: Actor = { actorType: "user", userId: "user-123" };

      const tier = await rateLimit.getRateLimitTier(actor);

      expect(tier).toEqual({ daily: -1 });
      expect(mockGetSubscriptionTier).toHaveBeenCalledWith("user-123");
    });
  });

  describe("checkRateLimit", () => {
    it("should allow requests under limit", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      const status = await rateLimit.checkRateLimit(actor);

      expect(status.exceeded).toBe(false);
      expect(status.used).toBe(0);
      expect(status.limit).toBe(5);
      expect(status.remaining).toBe(5);
    });

    it("should track usage after recording attempts", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      // Record 3 attempts
      await rateLimit.recordAttempt(actor);
      await rateLimit.recordAttempt(actor);
      await rateLimit.recordAttempt(actor);

      const status = await rateLimit.checkRateLimit(actor);

      expect(status.exceeded).toBe(false);
      expect(status.used).toBe(3);
      expect(status.limit).toBe(5);
      expect(status.remaining).toBe(2);
    });

    it("should detect rate limit exceeded", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      // Record 5 attempts (at limit)
      for (let i = 0; i < 5; i++) {
        await rateLimit.recordAttempt(actor);
      }

      const status = await rateLimit.checkRateLimit(actor);

      expect(status.exceeded).toBe(true);
      expect(status.used).toBe(5);
      expect(status.limit).toBe(5);
      expect(status.remaining).toBe(0);
    });

    it("should allow unlimited for pro users", async () => {
      mockGetSubscriptionTier.mockResolvedValue("pro");
      const actor: Actor = { actorType: "user", userId: "pro-user" };

      // Record many attempts
      for (let i = 0; i < 100; i++) {
        await rateLimit.recordAttempt(actor);
      }

      const status = await rateLimit.checkRateLimit(actor);

      expect(status.exceeded).toBe(false);
      expect(status.used).toBe(0);
      expect(status.limit).toBe(-1);
      expect(status.remaining).toBe(-1);
    });

    it("should isolate rate limits by actor", async () => {
      const actor1: Actor = { actorType: "anon", anonId: "anon-1" };
      const actor2: Actor = { actorType: "anon", anonId: "anon-2" };

      // Actor 1: use 3 shares
      await rateLimit.recordAttempt(actor1);
      await rateLimit.recordAttempt(actor1);
      await rateLimit.recordAttempt(actor1);

      // Actor 2: use 1 share
      await rateLimit.recordAttempt(actor2);

      const status1 = await rateLimit.checkRateLimit(actor1);
      const status2 = await rateLimit.checkRateLimit(actor2);

      expect(status1.used).toBe(3);
      expect(status1.remaining).toBe(2);

      expect(status2.used).toBe(1);
      expect(status2.remaining).toBe(4);
    });
  });

  describe("buildKey", () => {
    it("should build key for user actor", () => {
      const actor: Actor = { actorType: "user", userId: "user-123" };
      expect(rateLimit.buildKey(actor)).toBe("user:user-123");
    });

    it("should build key for anon actor", () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-456" };
      expect(rateLimit.buildKey(actor)).toBe("anon:anon-456");
    });
  });

  describe("resetRateLimit", () => {
    it("should reset rate limit for actor", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      // Use some quota
      await rateLimit.recordAttempt(actor);
      await rateLimit.recordAttempt(actor);

      let status = await rateLimit.checkRateLimit(actor);
      expect(status.used).toBe(2);

      // Reset
      rateLimit.resetRateLimit(actor);

      status = await rateLimit.checkRateLimit(actor);
      expect(status.used).toBe(0);
      expect(status.remaining).toBe(5);
    });
  });

  describe("getRateLimitStats", () => {
    it("should return stats about rate limit usage", async () => {
      const actor1: Actor = { actorType: "anon", anonId: "anon-1" };
      const actor2: Actor = { actorType: "anon", anonId: "anon-2" };

      await rateLimit.recordAttempt(actor1);
      await rateLimit.recordAttempt(actor2);

      const stats = rateLimit.getRateLimitStats();

      expect(stats.totalKeys).toBe(2);
      expect(stats.activeEntries).toBe(2);
      expect(stats.expiredEntries).toBe(0);
    });
  });
});
