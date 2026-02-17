/**
 * Rate Limiting Utility
 *
 * Simple in-memory rate limiter for API endpoints.
 *
 * Key Concepts:
 * - Token bucket algorithm: Each key gets a bucket with max tokens
 * - Window: Daily limits reset at midnight UTC
 * - In-memory: Uses Map for simplicity (can upgrade to Redis later)
 * - Auto-cleanup: Removes expired entries to prevent memory leaks
 *
 * Tiered Limits (for share creation):
 * - Anonymous: 5 shares/day
 * - Authenticated Free: 20 shares/day
 * - Authenticated Pro: Unlimited (no limit)
 *
 * @see src/lib/auth/get-user.ts for Actor type definitions
 */

import type { Actor } from "@/lib/auth/get-user";
import * as profileRepository from "@/lib/db/repositories/profile-repository";

/**
 * Rate limit tier with daily quota
 */
export interface RateLimitTier {
  /** Daily quota (-1 = unlimited) */
  daily: number;
}

/**
 * Rate limit configuration for share creation
 */
export const SHARE_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 5 },
  free: { daily: 20 },
  pro: { daily: -1 }, // Unlimited
};

/**
 * Rate limit configuration for digest generation
 *
 * Protects against:
 * - Spam/DoS attacks
 * - Enumeration attacks (trying random tracker IDs)
 * - Resource exhaustion
 *
 * Note: Anonymous users cannot generate digests (auth required)
 */
export const DIGEST_GENERATION_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 0 }, // Not allowed - auth required
  free: { daily: 50 }, // 1 tracker, but allow retries and curated
  starter: { daily: 100 },
  pro: { daily: 500 },
  business: { daily: 1000 },
};

/**
 * Rate limit configuration for AI Intelligence Assist queries
 *
 * Protects against:
 * - Runaway OpenAI costs from excessive queries
 * - Abuse of AI features
 * - Resource exhaustion
 *
 * Notes:
 * - Anonymous users not allowed (auth required)
 * - Limits are separate from credit system (credits prevent usage, this prevents abuse)
 * - Conservative limits to control costs while allowing normal usage
 * - Each query counts as 1 regardless of tier (instant vs deep)
 */
export const AI_ASSIST_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 0 }, // Not allowed - auth required
  free: { daily: 10 }, // Allow experimentation
  starter: { daily: 50 },
  pro: { daily: 200 },
  business: { daily: 500 },
};

/**
 * Rate limit configuration for contact form submissions
 *
 * Protects against:
 * - Spam email abuse
 * - Resource exhaustion (Resend API costs)
 *
 * Notes:
 * - Anonymous users allowed (contact form doesn't require auth)
 * - Conservative limits to prevent abuse
 * - Identified by IP address (extracted from request headers)
 */
export const CONTACT_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 3 },
  // Reserved for future authenticated contact form path
  free: { daily: 5 },
  pro: { daily: 10 },
};

/**
 * Rate limit attempt record
 */
interface RateLimitEntry {
  /** Number of attempts today */
  count: number;
  /** When this window started (YYYY-MM-DD) */
  windowStart: string;
}

/**
 * In-memory store for rate limit attempts
 * Key format: "{actorType}:{actorId}:{resource}"
 */
const rateLimitStore = new Map<string, RateLimitEntry>();

/**
 * Request-scoped cache for subscription tier lookups
 * Prevents redundant database calls within the same request
 */
interface TierCacheEntry {
  tier: RateLimitTier;
  timestamp: number;
}
const tierCache = new Map<string, TierCacheEntry>();

/**
 * Get current date in YYYY-MM-DD format (UTC)
 *
 * @returns Date string
 */
function getCurrentDate(): string {
  return new Date().toISOString().split("T")[0];
}

/**
 * Build rate limit key from actor and resource
 *
 * @param actor - The actor making the request
 * @param resource - The resource being rate limited (e.g., "share", "digest")
 * @returns Rate limit key
 *
 * @example
 * ```ts
 * buildKey({ actorType: "user", userId: "123" }, "share") // "user:123:share"
 * buildKey({ actorType: "anon", anonId: "abc" }, "digest") // "anon:abc:digest"
 * ```
 */
export function buildKey(actor: Actor, resource = "default"): string {
  if (actor.actorType === "user") {
    return `user:${actor.userId}:${resource}`;
  }
  return `anon:${actor.anonId}:${resource}`;
}

/**
 * Get rate limit tier for an actor
 *
 * For authenticated users, fetches subscription tier from profile.
 * For anonymous users, uses anonymous tier.
 *
 * @param actor - The actor making the request
 * @param limitsConfig - The rate limit configuration to use
 * @param useCache - Whether to use request-scoped cache (default: true)
 * @returns Rate limit tier
 *
 * @example
 * ```ts
 * const tier = await getRateLimitTier({ actorType: "anon", anonId: "abc" }, SHARE_RATE_LIMITS);
 * // { daily: 5 }
 *
 * const tier = await getRateLimitTier({ actorType: "user", userId: "123" }, DIGEST_GENERATION_RATE_LIMITS);
 * // { daily: 50 } or { daily: 500 } depending on subscription
 * ```
 */
export async function getRateLimitTier(
  actor: Actor,
  limitsConfig: Record<string, RateLimitTier> = SHARE_RATE_LIMITS,
  useCache = true
): Promise<RateLimitTier> {
  if (actor.actorType === "anon") {
    return limitsConfig.anonymous;
  }

  // Check cache first (1-second TTL for request scope)
  const cacheKey = `${actor.userId}:${Object.keys(limitsConfig).join(",")}`;
  if (useCache) {
    const cached = tierCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 1000) {
      return cached.tier;
    }
  }

  // Get subscription tier for authenticated users
  const subscriptionTier = await profileRepository.getSubscriptionTier(
    actor.userId
  );

  const tier = limitsConfig[subscriptionTier];

  // Cache the result
  tierCache.set(cacheKey, { tier, timestamp: Date.now() });

  return tier;
}

/**
 * Check if actor has exceeded rate limit
 *
 * Returns current usage and limit information.
 * Does NOT increment the counter (use recordAttempt for that).
 *
 * @param actor - The actor making the request
 * @param resource - The resource being rate limited (e.g., "share", "digest")
 * @param limitsConfig - The rate limit configuration to use
 * @returns Rate limit status with tier information
 *
 * @example
 * ```ts
 * const status = await checkRateLimit(actor, "digest", DIGEST_GENERATION_RATE_LIMITS);
 * if (status.exceeded) {
 *   return res.status(429).json({
 *     success: false,
 *     code: "RATE_LIMIT_EXCEEDED",
 *     message: `Rate limit exceeded. ${status.used}/${status.limit} generations today.`,
 *   });
 * }
 * ```
 */
export async function checkRateLimit(
  actor: Actor,
  resource = "default",
  limitsConfig: Record<string, RateLimitTier> = SHARE_RATE_LIMITS
): Promise<{
  exceeded: boolean;
  used: number;
  limit: number;
  remaining: number;
  tier: RateLimitTier;
}> {
  const tier = await getRateLimitTier(actor, limitsConfig);

  // Unlimited tier (Pro users for shares)
  if (tier.daily === -1) {
    return {
      exceeded: false,
      used: 0,
      limit: -1,
      remaining: -1,
      tier,
    };
  }

  const key = buildKey(actor, resource);
  const currentDate = getCurrentDate();
  const entry = rateLimitStore.get(key);

  // No attempts yet or window expired
  if (!entry || entry.windowStart !== currentDate) {
    return {
      exceeded: false,
      used: 0,
      limit: tier.daily,
      remaining: tier.daily,
      tier,
    };
  }

  // Check if limit exceeded
  const exceeded = entry.count >= tier.daily;
  const remaining = Math.max(0, tier.daily - entry.count);

  return {
    exceeded,
    used: entry.count,
    limit: tier.daily,
    remaining,
    tier,
  };
}

/**
 * Record a rate limit attempt
 *
 * Increments the counter for the current window.
 * Call this AFTER successfully performing the action.
 *
 * @param actor - The actor making the request
 * @param resourceOrTier - The resource being rate limited, or tier for backward compatibility
 * @param tier - The rate limit tier (optional, for backward compatibility)
 *
 * @example
 * ```ts
 * // Check limit first
 * const status = await checkRateLimit(actor, "digest", DIGEST_GENERATION_RATE_LIMITS);
 * if (status.exceeded) {
 *   return res.status(429).json({ error: "Rate limit exceeded" });
 * }
 *
 * // Perform action
 * await generateDigest({ ... });
 *
 * // Record the attempt (pass tier to avoid redundant DB query)
 * recordAttempt(actor, "digest", status.tier);
 * ```
 */
export function recordAttempt(actor: Actor, resourceOrTier: string | RateLimitTier, tier?: RateLimitTier): void {
  // Backward compatibility: if second param is a tier object, use "default" resource
  let resource: string;
  let actualTier: RateLimitTier;

  if (typeof resourceOrTier === "object" && "daily" in resourceOrTier) {
    resource = "default";
    actualTier = resourceOrTier;
  } else {
    resource = resourceOrTier as string;
    actualTier = tier!;
  }

  // Don't record for unlimited tier
  if (actualTier.daily === -1) {
    return;
  }

  const key = buildKey(actor, resource);
  const currentDate = getCurrentDate();
  const entry = rateLimitStore.get(key);

  // New window or no entry yet
  if (!entry || entry.windowStart !== currentDate) {
    rateLimitStore.set(key, {
      count: 1,
      windowStart: currentDate,
    });
    return;
  }

  // Increment count in current window
  entry.count += 1;
  rateLimitStore.set(key, entry);
}

/**
 * Clear the request-scoped tier cache (testing only)
 *
 * Resets the in-memory tier cache so that subsequent calls will
 * re-fetch subscription tiers from the database. Use in beforeEach
 * hooks to prevent stale cache entries from leaking between tests.
 */
export function clearTierCache(): void {
  tierCache.clear();
}

/**
 * Clean up expired rate limit entries
 *
 * Removes entries from previous days to prevent memory leaks.
 * Should be called periodically (e.g., daily via cron or on server start).
 *
 * @param clearAll - If true, clears all entries (useful for testing)
 * @returns Number of entries removed
 *
 * @example
 * ```ts
 * // In a cron job or server startup
 * const removed = cleanupExpiredEntries();
 * console.log(`Cleaned up ${removed} expired rate limit entries`);
 * ```
 */
export function cleanupExpiredEntries(clearAll = false): number {
  if (clearAll) {
    const count = rateLimitStore.size;
    rateLimitStore.clear();
    return count;
  }

  const currentDate = getCurrentDate();
  let removedCount = 0;

  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.windowStart !== currentDate) {
      rateLimitStore.delete(key);
      removedCount++;
    }
  }

  return removedCount;
}

/**
 * Reset rate limit for an actor (admin/testing only)
 *
 * Removes the rate limit entry for the given actor.
 * Use with caution in production.
 *
 * @param actor - The actor to reset
 * @param resource - The resource to reset (optional, resets all if omitted)
 *
 * @example
 * ```ts
 * // In tests
 * await resetRateLimit(actor, "digest");
 * ```
 */
export function resetRateLimit(actor: Actor, resource?: string): void {
  if (resource) {
    const key = buildKey(actor, resource);
    rateLimitStore.delete(key);
  } else {
    // Reset all resources for this actor
    const prefix = actor.actorType === "user" ? `user:${actor.userId}:` : `anon:${actor.anonId}:`;
    for (const key of rateLimitStore.keys()) {
      if (key.startsWith(prefix)) {
        rateLimitStore.delete(key);
      }
    }
  }
}

/**
 * Get rate limit stats for monitoring
 *
 * Returns current stats about rate limit usage.
 * Useful for monitoring dashboards or debugging.
 *
 * @returns Rate limit statistics
 *
 * @example
 * ```ts
 * const stats = getRateLimitStats();
 * console.log(`Total tracked keys: ${stats.totalKeys}`);
 * console.log(`Entries today: ${stats.activeEntries}`);
 * ```
 */
export function getRateLimitStats(): {
  totalKeys: number;
  activeEntries: number;
  expiredEntries: number;
} {
  const currentDate = getCurrentDate();
  let activeEntries = 0;
  let expiredEntries = 0;

  for (const entry of rateLimitStore.values()) {
    if (entry.windowStart === currentDate) {
      activeEntries++;
    } else {
      expiredEntries++;
    }
  }

  return {
    totalKeys: rateLimitStore.size,
    activeEntries,
    expiredEntries,
  };
}
