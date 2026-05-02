/**
 * Tier Limits and Validation
 *
 * Central source of truth for tier-based feature limits.
 * All tier enforcement logic should reference these constants.
 */

export type SubscriptionTier = "free" | "starter" | "pro" | "business";

export interface TierLimits {
  weekly_slots: number;
  credits_monthly: number;
  lifetime_credits: number;
  history_days: number;
  email_delivery: boolean;
  priority_queue: boolean;
}

/**
 * Tier Limits Configuration
 *
 * Source: app-positioning-v3-workflow-pivot.md — v3.1 locked tier table
 */
export const TIER_LIMITS: Record<SubscriptionTier, TierLimits> = {
  free: {
    weekly_slots: 0,
    credits_monthly: 0,
    lifetime_credits: 40,
    history_days: 14,
    email_delivery: false,
    priority_queue: false,
  },
  starter: {
    weekly_slots: 2,
    credits_monthly: 300,
    lifetime_credits: 0,
    history_days: 90,
    email_delivery: true,
    priority_queue: false,
  },
  pro: {
    weekly_slots: 10,
    credits_monthly: 1500,
    lifetime_credits: 0,
    history_days: 365,
    email_delivery: true,
    priority_queue: true,
  },
  business: {
    weekly_slots: 30,
    credits_monthly: 5000,
    lifetime_credits: 0,
    history_days: 730,
    email_delivery: true,
    priority_queue: true,
  },
};

/**
 * Tier Pricing (for display purposes)
 */
export const TIER_PRICING: Record<
  SubscriptionTier,
  { price: string; period: string }
> = {
  free: { price: "$0", period: "forever" },
  starter: { price: "$7.99", period: "per month" },
  pro: { price: "$19.99", period: "per month" },
  business: { price: "$49.99", period: "per month" },
};

/**
 * Get tier limits for a subscription tier
 */
export function getTierLimits(tier: SubscriptionTier): TierLimits {
  return TIER_LIMITS[tier];
}

/**
 * Check if user can assign a brief to a weekly slot
 */
export function canAssignWeeklySlot(
  tier: SubscriptionTier,
  currentCount: number,
): boolean {
  return currentCount < TIER_LIMITS[tier].weekly_slots;
}

/**
 * Check if user has enough credits for an action
 */
export function hasEnoughCredits(
  creditsRemaining: number,
  creditsRequired: number,
): boolean {
  return creditsRemaining >= creditsRequired;
}

/**
 * Get recommended upgrade tier for a feature
 */
export function getRecommendedUpgradeTier(
  currentTier: SubscriptionTier,
  feature: "weekly_slots" | "credits",
): SubscriptionTier {
  const tierOrder: SubscriptionTier[] = ["free", "starter", "pro", "business"];
  const currentIndex = tierOrder.indexOf(currentTier);

  // Return next tier in sequence
  if (currentIndex < tierOrder.length - 1) {
    return tierOrder[currentIndex + 1];
  }

  return currentTier; // Already at max tier
}

/**
 * Calculate remaining weekly slots for a user
 */
export function getRemainingSlots(
  tier: SubscriptionTier,
  currentWeeklySlots: number,
): {
  weekly: { remaining: number; max: number };
} {
  const limits = TIER_LIMITS[tier];

  return {
    weekly: {
      remaining: Math.max(0, limits.weekly_slots - currentWeeklySlots),
      max: limits.weekly_slots,
    },
  };
}

/**
 * Check if tier allows email delivery
 */
export function allowsEmailDelivery(tier: SubscriptionTier): boolean {
  return TIER_LIMITS[tier].email_delivery;
}

/**
 * Get credit cost for different actions
 */
export const CREDIT_COSTS = {
  ask: 1, // Ask question (evidence-only)
  manual_refresh: 8, // Manual digest generation
  ask_live_web: 10, // Ask question with live web search (web_search call is the expensive path)
} as const;

export type CreditAction = keyof typeof CREDIT_COSTS;

/**
 * Get credit cost for an action
 */
export function getCreditCost(action: CreditAction): number {
  return CREDIT_COSTS[action];
}
