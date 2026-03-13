/**
 * Rate Limit Tests
 * Tests atomic rate limiting (check + increment) with in-memory fallback
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { Actor } from "@/lib/auth/get-user";
import * as profileRepository from "@/lib/db/repositories/profile-repository";

// Mock profile repository
jest.mock("@/lib/db/repositories/profile-repository");

// Mock redis (return null to use in-memory fallback)
jest.mock("@/lib/redis", () => ({
  getRedisClient: jest.fn().mockReturnValue(null),
}));

const mockGetSubscriptionTier =
  profileRepository.getSubscriptionTier as jest.MockedFunction<
    typeof profileRepository.getSubscriptionTier
  >;

// Import after mocking
import * as rateLimit from "../rate-limit";

describe("Rate Limiting", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    // Reset in-memory store by resetting for known test actors
    const actors: Actor[] = [
      { actorType: "anon", anonId: "anon-123" },
      { actorType: "anon", anonId: "anon-1" },
      { actorType: "anon", anonId: "anon-2" },
      { actorType: "user", userId: "user-123" },
      { actorType: "user", userId: "pro-user" },
    ];
    for (const actor of actors) {
      await rateLimit.resetRateLimit(actor);
    }
    rateLimit.clearTierCache();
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

  describe("checkRateLimit (atomic check + increment)", () => {
    it("should allow first request and increment to used=1", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      const status = await rateLimit.checkRateLimit(actor);

      expect(status.exceeded).toBe(false);
      expect(status.used).toBe(1);
      expect(status.limit).toBe(5);
      expect(status.remaining).toBe(4);
    });

    it("should track cumulative usage across calls", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      await rateLimit.checkRateLimit(actor);
      await rateLimit.checkRateLimit(actor);
      const status = await rateLimit.checkRateLimit(actor);

      expect(status.exceeded).toBe(false);
      expect(status.used).toBe(3);
      expect(status.limit).toBe(5);
      expect(status.remaining).toBe(2);
    });

    it("should detect rate limit exceeded", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      // Use all 5 slots
      for (let i = 0; i < 5; i++) {
        await rateLimit.checkRateLimit(actor);
      }

      // 6th call should exceed
      const status = await rateLimit.checkRateLimit(actor);

      expect(status.exceeded).toBe(true);
      expect(status.used).toBe(5); // Capped at limit (matches Upstash behavior)
      expect(status.limit).toBe(5);
      expect(status.remaining).toBe(0);
    });

    it("should allow unlimited for pro users", async () => {
      mockGetSubscriptionTier.mockResolvedValue("pro");
      const actor: Actor = { actorType: "user", userId: "pro-user" };

      const status = await rateLimit.checkRateLimit(actor);

      expect(status.exceeded).toBe(false);
      expect(status.used).toBe(0);
      expect(status.limit).toBe(-1);
      expect(status.remaining).toBe(-1);
    });

    it("should isolate rate limits by actor", async () => {
      const actor1: Actor = { actorType: "anon", anonId: "anon-1" };
      const actor2: Actor = { actorType: "anon", anonId: "anon-2" };

      // Actor 1: 3 checks
      await rateLimit.checkRateLimit(actor1);
      await rateLimit.checkRateLimit(actor1);
      const status1 = await rateLimit.checkRateLimit(actor1);

      // Actor 2: 1 check
      const status2 = await rateLimit.checkRateLimit(actor2);

      expect(status1.used).toBe(3);
      expect(status1.remaining).toBe(2);

      expect(status2.used).toBe(1);
      expect(status2.remaining).toBe(4);
    });
  });

  describe("buildKey", () => {
    it("should build key for user actor with default resource", () => {
      const actor: Actor = { actorType: "user", userId: "user-123" };
      expect(rateLimit.buildKey(actor)).toBe("user:user-123:default");
    });

    it("should build key for anon actor with default resource", () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-456" };
      expect(rateLimit.buildKey(actor)).toBe("anon:anon-456:default");
    });

    it("should build key for user actor with explicit resource", () => {
      const actor: Actor = { actorType: "user", userId: "user-123" };
      expect(rateLimit.buildKey(actor, "share")).toBe("user:user-123:share");
    });

    it("should build key for anon actor with explicit resource", () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-456" };
      expect(rateLimit.buildKey(actor, "digest")).toBe("anon:anon-456:digest");
    });
  });

  describe("resetRateLimit", () => {
    it("should reset rate limit for actor", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      // Use some quota
      await rateLimit.checkRateLimit(actor);
      await rateLimit.checkRateLimit(actor);

      // Reset
      await rateLimit.resetRateLimit(actor);

      // First call after reset should be used=1
      const status = await rateLimit.checkRateLimit(actor);
      expect(status.used).toBe(1);
      expect(status.remaining).toBe(4);
    });
  });
});
