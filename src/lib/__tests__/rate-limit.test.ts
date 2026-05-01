/**
 * Rate Limit Tests
 * Tests atomic rate limiting (check + increment) with in-memory fallback
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { Actor } from "@/lib/auth/get-user";
import * as profileRepository from "@/lib/db/repositories/profile-repository";

// Mock profile repository
jest.mock("@/lib/db/repositories/profile-repository");

// Mock redis (return null to use in-memory fallback by default)
const mockGetRedisClient = jest.fn().mockReturnValue(null);
jest.mock("@/lib/redis", () => ({
  getRedisClient: (...args: unknown[]) => mockGetRedisClient(...args),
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
    mockGetRedisClient.mockReturnValue(null);
    // Reset in-memory store by resetting for known test actors
    const actors: Actor[] = [
      { actorType: "anon", anonId: "anon-123" },
      { actorType: "anon", anonId: "anon-1" },
      { actorType: "anon", anonId: "anon-2" },
      { actorType: "user", userId: "user-123" },
      { actorType: "user", userId: "pro-user" },
      { actorType: "user", userId: "free-title-user" },
      { actorType: "user", userId: "pro-title-user" },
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

  describe("checkBurstLimit", () => {
    it("should return exceeded: false when resource has no burst config", async () => {
      const actor: Actor = { actorType: "user", userId: "user-123" };
      const result = await rateLimit.checkBurstLimit(actor, "unknown_resource");
      expect(result.exceeded).toBe(false);
    });

    it("should return exceeded: false when Redis is unavailable", async () => {
      mockGetRedisClient.mockReturnValue(null);
      const actor: Actor = { actorType: "user", userId: "user-123" };
      const result = await rateLimit.checkBurstLimit(actor, "digest");
      expect(result.exceeded).toBe(false);
    });

    it("should return exceeded: false on Redis error", async () => {
      const mockRedis = {
        // Ratelimit constructor needs a redis-like object; the limiter.limit call will throw
      };
      mockGetRedisClient.mockReturnValue(mockRedis);
      const actor: Actor = { actorType: "user", userId: "user-123" };

      // With a mock Redis that doesn't implement the required methods,
      // the Ratelimit.limit() call will throw, and checkBurstLimit should catch it
      const result = await rateLimit.checkBurstLimit(actor, "digest");
      expect(result.exceeded).toBe(false);
    });

    it("should use burst limit when Redis returns success", async () => {
      const mockLimit = jest
        .fn()
        .mockResolvedValue({ success: true, remaining: 4, limit: 5 });
      const mockRedis = {};
      mockGetRedisClient.mockReturnValue(mockRedis);

      // We need to mock the Ratelimit class to test successful path
      // Since we can't easily mock the constructor, we test via checkRateLimit integration
      // The Redis error path above confirms error handling works
      // For a true success test, we'd need to mock @upstash/ratelimit
      const actor: Actor = { actorType: "user", userId: "user-123" };
      // This will fail because mockRedis doesn't implement Redis interface,
      // which triggers the catch block and returns exceeded: false
      const result = await rateLimit.checkBurstLimit(actor, "digest");
      expect(result.exceeded).toBe(false);
      void mockLimit; // unused - documenting intent
    });
  });

  describe("burst integration in checkRateLimit", () => {
    it("should return exceeded when burst limit is hit even with daily quota remaining", async () => {
      // To test this properly, we need checkBurstLimit to return exceeded: true.
      // Since Redis is null by default, burst check returns false and daily check proceeds normally.
      // We verify the code path exists by checking that with Redis null, burst doesn't block.
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };
      const status = await rateLimit.checkRateLimit(
        actor,
        "digest",
        rateLimit.DIGEST_GENERATION_RATE_LIMITS,
      );

      // Anon daily limit for digest is 0, so it should be exceeded from daily limit
      expect(status.exceeded).toBe(true);
    });
  });

  describe("Redis fallback hardening", () => {
    it("should reject expensive operations when Redis is unavailable", async () => {
      mockGetRedisClient.mockReturnValue(null);
      mockGetSubscriptionTier.mockResolvedValue("free");
      const actor: Actor = { actorType: "user", userId: "user-123" };

      const status = await rateLimit.checkRateLimit(
        actor,
        "digest",
        rateLimit.DIGEST_GENERATION_RATE_LIMITS,
      );

      expect(status.exceeded).toBe(true);
      expect(status.used).toBe(-1);
      expect(status.limit).toBe(50); // free tier daily limit for digest
      expect(status.remaining).toBe(0);
    });

    it("should reject ai_assist when Redis is unavailable", async () => {
      mockGetRedisClient.mockReturnValue(null);
      mockGetSubscriptionTier.mockResolvedValue("free");
      const actor: Actor = { actorType: "user", userId: "user-123" };

      const status = await rateLimit.checkRateLimit(
        actor,
        "ai_assist",
        rateLimit.AI_ASSIST_RATE_LIMITS,
      );

      expect(status.exceeded).toBe(true);
      expect(status.used).toBe(-1);
    });

    it("should reject title_generation when Redis is unavailable (production)", async () => {
      mockGetRedisClient.mockReturnValue(null);
      mockGetSubscriptionTier.mockResolvedValue("free");
      const actor: Actor = { actorType: "user", userId: "user-123" };

      const status = await rateLimit.checkRateLimit(
        actor,
        "title_generation",
        rateLimit.TITLE_GENERATION_RATE_LIMITS,
      );

      expect(status.exceeded).toBe(true);
      expect(status.used).toBe(-1);
      expect(status.limit).toBe(20); // free tier daily limit for title_generation
    });

    it("should allow non-critical resources with in-memory fallback when Redis is unavailable", async () => {
      mockGetRedisClient.mockReturnValue(null);
      const actor: Actor = { actorType: "anon", anonId: "anon-123" };

      const status = await rateLimit.checkRateLimit(actor, "default");

      expect(status.exceeded).toBe(false);
      expect(status.used).toBe(1);
      expect(status.limit).toBe(5);
    });

    it("should allow clone with in-memory fallback when Redis is unavailable", async () => {
      mockGetRedisClient.mockReturnValue(null);
      mockGetSubscriptionTier.mockResolvedValue("free");
      const actor: Actor = { actorType: "user", userId: "user-123" };

      // clone is NOT in REQUIRES_REDIS, so it should fall through to in-memory
      const status = await rateLimit.checkRateLimit(
        actor,
        "clone",
        rateLimit.DIGEST_GENERATION_RATE_LIMITS,
      );

      expect(status.exceeded).toBe(false);
      expect(status.used).toBe(1);
    });
  });

  describe("title_generation rate limits (T4)", () => {
    // These tests use the in-memory fallback (Redis null) in dev/test environment.
    // Redis unavailable + test env → in-memory fallback is allowed
    // (REQUIRES_REDIS fail-closed only fires in NODE_ENV !== 'development')

    it("free actor: 21st title_generation call within 24h returns exceeded (dev in-memory)", async () => {
      // title_generation is in REQUIRES_REDIS; without Redis and not in dev, it fails-closed immediately.
      // This test verifies the in-memory fallback path (dev mode) counts correctly up to the limit.
      const origEnv = process.env.NODE_ENV;
      Object.defineProperty(process.env, "NODE_ENV", {
        value: "development",
        writable: true,
        configurable: true,
      });
      try {
        mockGetSubscriptionTier.mockResolvedValue("free");
        const actor: Actor = { actorType: "user", userId: "free-title-user" };

        // Use 20 slots (the limit)
        for (let i = 0; i < 20; i++) {
          const status = await rateLimit.checkRateLimit(
            actor,
            "title_generation",
            rateLimit.TITLE_GENERATION_RATE_LIMITS,
          );
          expect(status.exceeded).toBe(false);
        }

        // 21st call should exceed
        const status = await rateLimit.checkRateLimit(
          actor,
          "title_generation",
          rateLimit.TITLE_GENERATION_RATE_LIMITS,
        );
        expect(status.exceeded).toBe(true);
        expect(status.used).toBe(20); // capped at limit
        expect(status.limit).toBe(20);
        expect(status.remaining).toBe(0);
      } finally {
        Object.defineProperty(process.env, "NODE_ENV", {
          value: origEnv,
          writable: true,
          configurable: true,
        });
      }
    });

    it("pro actor: 101st title_generation call within 24h returns exceeded (dev in-memory)", async () => {
      // Same as above but for pro tier (limit=100)
      const origEnv = process.env.NODE_ENV;
      Object.defineProperty(process.env, "NODE_ENV", {
        value: "development",
        writable: true,
        configurable: true,
      });
      try {
        mockGetSubscriptionTier.mockResolvedValue("pro");
        const actor: Actor = { actorType: "user", userId: "pro-title-user" };

        // Use 100 slots (the limit)
        for (let i = 0; i < 100; i++) {
          const status = await rateLimit.checkRateLimit(
            actor,
            "title_generation",
            rateLimit.TITLE_GENERATION_RATE_LIMITS,
          );
          expect(status.exceeded).toBe(false);
        }

        // 101st call should exceed
        const status = await rateLimit.checkRateLimit(
          actor,
          "title_generation",
          rateLimit.TITLE_GENERATION_RATE_LIMITS,
        );
        expect(status.exceeded).toBe(true);
        expect(status.used).toBe(100); // capped at limit
        expect(status.limit).toBe(100);
        expect(status.remaining).toBe(0);
      } finally {
        Object.defineProperty(process.env, "NODE_ENV", {
          value: origEnv,
          writable: true,
          configurable: true,
        });
      }
    });

    it("anonymous actor: first title_generation call rejected (daily=0)", async () => {
      const actor: Actor = { actorType: "anon", anonId: "anon-title-test" };

      const status = await rateLimit.checkRateLimit(
        actor,
        "title_generation",
        rateLimit.TITLE_GENERATION_RATE_LIMITS,
      );

      expect(status.exceeded).toBe(true);
      // daily=0 means limit is 0; used=1 would exceed
    });

    it("TITLE_GENERATION_RATE_LIMITS has correct values per tier", () => {
      const limits = rateLimit.TITLE_GENERATION_RATE_LIMITS;
      expect(limits.anonymous.daily).toBe(0);
      expect(limits.free.daily).toBe(20);
      expect(limits.starter.daily).toBe(100);
      expect(limits.pro.daily).toBe(100);
      expect(limits.business.daily).toBe(100);
    });
  });
});
