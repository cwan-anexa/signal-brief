import Stripe from "stripe";

/**
 * Stripe client for server-side operations
 * Lazily initialized with secret key from environment variables
 * Returns null if STRIPE_SECRET_KEY is not configured
 */
let _stripe: Stripe | null = null;

export function getStripeClient(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error(
      "Stripe is not configured. Please set STRIPE_SECRET_KEY environment variable."
    );
  }

  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2026-01-28.clover",
      typescript: true,
    });
  }

  return _stripe;
}

/**
 * Check if Stripe is configured
 */
export function isStripeConfigured(): boolean {
  return !!process.env.STRIPE_SECRET_KEY;
}

// Export stripe for backwards compatibility (lazy-loaded)
export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    return getStripeClient()[prop as keyof Stripe];
  },
});

/**
 * Tier-based price ID mapping
 * Price IDs are created in Stripe Dashboard
 */
export const STRIPE_PRICE_IDS = {
  starter: process.env.STRIPE_STARTER_PRICE_ID,
  pro: process.env.STRIPE_PRO_PRICE_ID,
  business: process.env.STRIPE_BUSINESS_PRICE_ID,
} as const;

/**
 * Tier configuration for Stripe metadata and provisioning
 */
export const TIER_CONFIG = {
  starter: {
    name: "Starter",
    price: "$7.99/mo",
    daily_slots: 1,
    weekly_slots: 4,
    flex_credits_monthly: 300,
    history_retention_days: 90,
  },
  pro: {
    name: "Pro",
    price: "$19.99/mo",
    daily_slots: 5,
    weekly_slots: 20,
    flex_credits_monthly: 1500,
    history_retention_days: 365,
  },
  business: {
    name: "Business",
    price: "$49.99/mo",
    daily_slots: 15,
    weekly_slots: 85,
    flex_credits_monthly: 5000,
    history_retention_days: 730,
  },
} as const;

export type SubscriptionTier = keyof typeof TIER_CONFIG;

/**
 * Get tier limits for database provisioning
 */
export function getTierLimits(tier: SubscriptionTier) {
  const config = TIER_CONFIG[tier];
  return {
    daily_slots: config.daily_slots,
    weekly_slots: config.weekly_slots,
    flex_credits_remaining: config.flex_credits_monthly,
    flex_credits_monthly_allowance: config.flex_credits_monthly,
    history_retention_days: config.history_retention_days,
  };
}

/**
 * Calculate next credit reset date (1 month from now)
 */
export function getNextResetDate(): Date {
  const date = new Date();
  date.setMonth(date.getMonth() + 1);
  return date;
}
