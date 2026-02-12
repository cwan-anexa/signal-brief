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
 * Key format: "{actorType}:{actorId}"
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
 * Build rate limit key from actor
 *
 * @param actor - The actor making the request
 * @returns Rate limit key
 *
 * @example
 * ```ts
 * buildKey({ actorType: "user", userId: "123" }) // "user:123"
 * buildKey({ actorType: "anon", anonId: "abc" }) // "anon:abc"
 * ```
 */
export function buildKey(actor: Actor): string {
  if (actor.actorType === "user") {
    return `user:${actor.userId}`;
  }
  return `anon:${actor.anonId}`;
}

/**
 * Get rate limit tier for an actor
 *
 * For authenticated users, fetches subscription tier from profile.
 * For anonymous users, uses anonymous tier.
 *
 * @param actor - The actor making the request
 * @param useCache - Whether to use request-scoped cache (default: true)
 * @returns Rate limit tier
 *
 * @example
 * ```ts
 * const tier = await getRateLimitTier({ actorType: "anon", anonId: "abc" });
 * // { daily: 5 }
 *
 * const tier = await getRateLimitTier({ actorType: "user", userId: "123" });
 * // { daily: 20 } or { daily: -1 } depending on subscription
 * ```
 */
export async function getRateLimitTier(
  actor: Actor,
  useCache = true
): Promise<RateLimitTier> {
  if (actor.actorType === "anon") {
    return SHARE_RATE_LIMITS.anonymous;
  }

  // Check cache first (1-second TTL for request scope)
  if (useCache) {
    const cached = tierCache.get(actor.userId);
    if (cached && Date.now() - cached.timestamp < 1000) {
      return cached.tier;
    }
  }

  // Get subscription tier for authenticated users
  const subscriptionTier = await profileRepository.getSubscriptionTier(
    actor.userId
  );

  const tier = SHARE_RATE_LIMITS[subscriptionTier];

  // Cache the result
  tierCache.set(actor.userId, { tier, timestamp: Date.now() });

  return tier;
}

/**
 * Check if actor has exceeded rate limit
 *
 * Returns current usage and limit information.
 * Does NOT increment the counter (use recordAttempt for that).
 *
 * @param actor - The actor making the request
 * @returns Rate limit status with tier information
 *
 * @example
 * ```ts
 * const status = await checkRateLimit(actor);
 * if (status.exceeded) {
 *   return res.status(429).json({
 *     success: false,
 *     code: "RATE_LIMIT_EXCEEDED",
 *     message: `Rate limit exceeded. ${status.used}/${status.limit} shares used today.`,
 *   });
 * }
 * ```
 */
export async function checkRateLimit(actor: Actor): Promise<{
  exceeded: boolean;
  used: number;
  limit: number;
  remaining: number;
  tier: RateLimitTier;
}> {
  const tier = await getRateLimitTier(actor);

  // Unlimited tier (Pro users)
  if (tier.daily === -1) {
    return {
      exceeded: false,
      used: 0,
      limit: -1,
      remaining: -1,
      tier,
    };
  }

  const key = buildKey(actor);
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
 * @param tier - The rate limit tier (pass from checkRateLimit to avoid redundant DB calls)
 *
 * @example
 * ```ts
 * // Check limit first
 * const status = await checkRateLimit(actor);
 * if (status.exceeded) {
 *   return res.status(429).json({ error: "Rate limit exceeded" });
 * }
 *
 * // Perform action
 * await createShare({ ... });
 *
 * // Record the attempt (pass tier to avoid redundant DB query)
 * recordAttempt(actor, status.tier);
 * ```
 */
export function recordAttempt(actor: Actor, tier: RateLimitTier): void {
  // Don't record for unlimited tier
  if (tier.daily === -1) {
    return;
  }

  const key = buildKey(actor);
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
 *
 * @example
 * ```ts
 * // In tests
 * await resetRateLimit(actor);
 * ```
 */
export function resetRateLimit(actor: Actor): void {
  const key = buildKey(actor);
  rateLimitStore.delete(key);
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
