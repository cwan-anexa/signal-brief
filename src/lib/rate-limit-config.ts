/**
 * Centralized Rate Limit Configuration
 *
 * All burst (per-minute) and daily (per-tier) rate limits in one place.
 * Change values here — no need to touch rate-limit.ts logic.
 */

// ---------------------------------------------------------------------------
// Burst limits (per-minute, sliding window)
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
// Daily limits (per tier, fixed window)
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

export const TITLE_GENERATION_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 0 }, // not allowed
  free: { daily: 20 },
  starter: { daily: 100 },
  pro: { daily: 100 },
  business: { daily: 100 },
};

// ---------------------------------------------------------------------------
// Resources that require Redis (reject if unavailable)
// ---------------------------------------------------------------------------

export const REQUIRES_REDIS = new Set([
  "digest",
  "ai_assist",
  "title_generation",
  "brief_create",
  "ask",
]);

// ---------------------------------------------------------------------------
// Cache settings
// ---------------------------------------------------------------------------

/** How long to cache a user's subscription tier lookup (ms) */
export const TIER_CACHE_TTL_MS = 60_000;
