/**
 * Rate Limiting Utility
 *
 * Atomic rate limiter using Upstash Redis with in-memory fallback.
 * checkRateLimit atomically checks AND increments the counter.
 *
 * Tiered Limits (for share creation):
 * - Anonymous: 5 shares/day
 * - Authenticated Free: 20 shares/day
 * - Authenticated Pro: Unlimited (no limit)
 *
 * @see src/lib/auth/get-user.ts for Actor type definitions
 */

import { Ratelimit } from "@upstash/ratelimit";
import type { Redis } from "@upstash/redis";
import { getRedisClient } from "@/lib/redis";
import type { Actor } from "@/lib/auth/get-user";
import * as profileRepository from "@/lib/db/repositories/profile-repository";

let inMemoryWarningLogged = false;

/** Simple module-level logger (the request-scoped createLogger requires LogContext) */
const log = {
  warn: (msg: string) => console.warn(`[rate-limit] ${msg}`),
  error: (fields: Record<string, unknown>, msg: string) =>
    console.error(`[rate-limit] ${msg}`, fields),
};

// ---------------------------------------------------------------------------
// Burst rate limits (per-minute)
// ---------------------------------------------------------------------------

export const BURST_LIMITS: Record<string, { perMinute: number }> = {
  digest: { perMinute: 5 },
  ai_assist: { perMinute: 10 },
  title_generation: { perMinute: 3 },
  clone: { perMinute: 3 },
  brief_create: { perMinute: 3 },
  ask: { perMinute: 5 },
};

// ---------------------------------------------------------------------------
// Resources that require Redis (reject if unavailable)
// ---------------------------------------------------------------------------

const REQUIRES_REDIS = new Set([
  "digest",
  "ai_assist",
  "title_generation",
  "brief_create",
  "ask",
]);

// ---------------------------------------------------------------------------
// Tier configs
// ---------------------------------------------------------------------------

export interface RateLimitTier {
  /** Daily quota (-1 = unlimited) */
  daily: number;
}

export const SHARE_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 5 },
  free: { daily: 20 },
  pro: { daily: -1 }, // Unlimited
};

export const DIGEST_GENERATION_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 0 }, // Not allowed - auth required
  free: { daily: 50 },
  starter: { daily: 100 },
  pro: { daily: 500 },
  business: { daily: 1000 },
};

export const AI_ASSIST_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 0 }, // Not allowed - auth required
  free: { daily: 10 },
  starter: { daily: 50 },
  pro: { daily: 200 },
  business: { daily: 500 },
};

export const CONTACT_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 3 },
  free: { daily: 5 },
  pro: { daily: 10 },
};

// ---------------------------------------------------------------------------
// In-memory fallback store
// ---------------------------------------------------------------------------

interface RateLimitEntry {
  count: number;
  windowStart: string;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

// ---------------------------------------------------------------------------
// Upstash limiter cache
// ---------------------------------------------------------------------------

const limiterCache = new Map<string, Ratelimit>();
const burstLimiterCache = new Map<string, Ratelimit>();

function getLimiter(
  redis: Redis,
  dailyLimit: number,
  resource: string,
): Ratelimit {
  const cacheKey = `${resource}:${dailyLimit}`;
  let limiter = limiterCache.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(dailyLimit, "1 d"),
      prefix: "rl",
    });
    limiterCache.set(cacheKey, limiter);
  }
  return limiter;
}

function getBurstLimiter(
  redis: Redis,
  perMinute: number,
  resource: string,
): Ratelimit {
  const cacheKey = `burst:${resource}:${perMinute}`;
  let limiter = burstLimiterCache.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(perMinute, "1 m"),
      prefix: "rl:burst",
    });
    burstLimiterCache.set(cacheKey, limiter);
  }
  return limiter;
}

// ---------------------------------------------------------------------------
// Tier cache
// ---------------------------------------------------------------------------

interface TierCacheEntry {
  tier: RateLimitTier;
  timestamp: number;
}
const tierCache = new Map<string, TierCacheEntry>();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getCurrentDate(): string {
  return new Date().toISOString().split("T")[0];
}

export function buildKey(actor: Actor, resource = "default"): string {
  if (actor.actorType === "user") {
    return `user:${actor.userId}:${resource}`;
  }
  return `anon:${actor.anonId}:${resource}`;
}

// ---------------------------------------------------------------------------
// getRateLimitTier
// ---------------------------------------------------------------------------

export async function getRateLimitTier(
  actor: Actor,
  limitsConfig: Record<string, RateLimitTier> = SHARE_RATE_LIMITS,
  useCache = true,
): Promise<RateLimitTier> {
  if (actor.actorType === "anon") {
    return limitsConfig.anonymous;
  }

  const cacheKey = `${actor.userId}:${Object.keys(limitsConfig).join(",")}`;
  if (useCache) {
    const cached = tierCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 60000) {
      return cached.tier;
    }
  }

  const subscriptionTier = await profileRepository.getSubscriptionTier(
    actor.userId,
  );

  const tier = limitsConfig[subscriptionTier];
  tierCache.set(cacheKey, { tier, timestamp: Date.now() });

  return tier;
}

// ---------------------------------------------------------------------------
// checkBurstLimit (per-minute sliding window)
// ---------------------------------------------------------------------------

export async function checkBurstLimit(
  actor: Actor,
  resource: string,
): Promise<{ exceeded: boolean }> {
  const burstConfig = BURST_LIMITS[resource];
  if (!burstConfig) return { exceeded: false };

  const redis = getRedisClient();
  if (!redis) return { exceeded: false };

  try {
    const identifier = buildKey(actor, `burst:${resource}`);
    const limiter = getBurstLimiter(redis, burstConfig.perMinute, resource);

    const { success } = await limiter.limit(identifier);
    return { exceeded: !success };
  } catch (err) {
    log.error({ err }, "burst_rate_limit_error");
    return { exceeded: false }; // Fail open for burst (daily limit still enforced)
  }
}

// ---------------------------------------------------------------------------
// checkRateLimit (atomic: check + increment)
// ---------------------------------------------------------------------------

export async function checkRateLimit(
  actor: Actor,
  resource = "default",
  limitsConfig: Record<string, RateLimitTier> = SHARE_RATE_LIMITS,
): Promise<{
  exceeded: boolean;
  used: number;
  limit: number;
  remaining: number;
  tier: RateLimitTier;
}> {
  // Burst check first (before daily limit logic)
  const burst = await checkBurstLimit(actor, resource);
  if (burst.exceeded) {
    const tier = await getRateLimitTier(actor, limitsConfig);
    return { exceeded: true, used: -1, limit: tier.daily, remaining: 0, tier };
  }

  const tier = await getRateLimitTier(actor, limitsConfig);

  // Unlimited tier (Pro users for shares)
  if (tier.daily === -1) {
    return { exceeded: false, used: 0, limit: -1, remaining: -1, tier };
  }

  // --- Upstash path ---
  const redis = getRedisClient();
  if (redis) {
    try {
      const identifier = buildKey(actor, resource);
      const limiter = getLimiter(redis, tier.daily, resource);
      const { success, remaining, limit } = await limiter.limit(identifier);
      return {
        exceeded: !success,
        used: limit - remaining,
        limit,
        remaining,
        tier,
      };
    } catch (err) {
      log.error({ err }, "redis_rate_limit_error_falling_back_to_memory");
      // Fall through to in-memory
    }
  }

  // If Redis is unavailable and this is an expensive operation, reject
  if (REQUIRES_REDIS.has(resource)) {
    log.error({ resource }, "redis_unavailable_rejecting_expensive_operation");
    return {
      exceeded: true,
      used: -1,
      limit: tier.daily,
      remaining: 0,
      tier,
    };
  }

  // --- In-memory fallback (atomic: check + increment) ---
  if (!inMemoryWarningLogged) {
    log.warn(
      "Upstash Redis not configured — using in-memory rate limiter (not suitable for production)",
    );
    inMemoryWarningLogged = true;
  }

  const key = buildKey(actor, resource);
  const currentDate = getCurrentDate();
  const entry = rateLimitStore.get(key);

  if (!entry || entry.windowStart !== currentDate) {
    rateLimitStore.set(key, { count: 1, windowStart: currentDate });
    return {
      exceeded: false,
      used: 1,
      limit: tier.daily,
      remaining: tier.daily - 1,
      tier,
    };
  }

  entry.count += 1;
  const exceeded = entry.count > tier.daily;
  // Cap used at limit to match Upstash behavior (rejected attempts don't inflate used)
  const used = Math.min(entry.count, tier.daily);
  return {
    exceeded,
    used,
    limit: tier.daily,
    remaining: Math.max(0, tier.daily - entry.count),
    tier,
  };
}

// ---------------------------------------------------------------------------
// resetRateLimit
// ---------------------------------------------------------------------------

/**
 * Reset rate limit for an actor (admin/testing only).
 * WARNING: Uses Redis SCAN which is O(N) over entire keyspace when no resource
 * is specified. Do NOT call in request-handling paths.
 */
export async function resetRateLimit(
  actor: Actor,
  resource?: string,
): Promise<void> {
  const redis = getRedisClient();

  if (resource) {
    const key = buildKey(actor, resource);
    rateLimitStore.delete(key);
    if (redis) {
      try {
        // Upstash ratelimit keys use prefix "rl:{identifier}"
        await redis.del(`rl:${key}`);
      } catch (err) {
        log.error({ err }, "redis_reset_rate_limit_error");
      }
    }
  } else {
    const prefix =
      actor.actorType === "user"
        ? `user:${actor.userId}:`
        : `anon:${actor.anonId}:`;

    // Clear in-memory
    for (const key of rateLimitStore.keys()) {
      if (key.startsWith(prefix)) {
        rateLimitStore.delete(key);
      }
    }

    // Clear Redis keys (scan for prefix)
    if (redis) {
      try {
        let cursor = 0;
        do {
          const result = await redis.scan(cursor, {
            match: `rl:${prefix}*`,
            count: 100,
          });
          cursor = Number(result[0]);
          const keys = result[1] as string[];
          if (keys.length > 0) {
            await redis.del(...keys);
          }
        } while (cursor !== 0);
      } catch (err) {
        log.error({ err }, "redis_reset_rate_limit_scan_error");
      }
    }
  }
}

// ---------------------------------------------------------------------------
// clearTierCache (testing)
// ---------------------------------------------------------------------------

export function clearTierCache(): void {
  tierCache.clear();
}
