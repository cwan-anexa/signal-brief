/**
 * Tier Limits and Validation
 *
 * Central source of truth for tier-based feature limits.
 * All tier enforcement logic should reference these constants.
 */

export type SubscriptionTier = "free" | "starter" | "pro" | "business";

export interface TierLimits {
  trackers_max: number;
  daily_slots: number;
  weekly_slots: number;
  credits_monthly: number;
  history_days: number;
  email_delivery: boolean;
  priority_queue: boolean;
}

/**
 * Tier Limits Configuration
 *
 * Source: implementation-plan-tier-system.md Section "Tier Structure"
 */
export const TIER_LIMITS: Record<SubscriptionTier, TierLimits> = {
  free: {
    trackers_max: 1,
    daily_slots: 0,
    weekly_slots: 0,
    credits_monthly: 0, // Lifetime credits only (40 one-time)
    history_days: 14,
    email_delivery: false,
    priority_queue: false,
  },
  starter: {
    trackers_max: 5,
    daily_slots: 1,
    weekly_slots: 4,
    credits_monthly: 300,
    history_days: 90,
    email_delivery: true,
    priority_queue: false,
  },
  pro: {
    trackers_max: 25,
    daily_slots: 5,
    weekly_slots: 20,
    credits_monthly: 1500,
    history_days: 365,
    email_delivery: true,
    priority_queue: true,
  },
  business: {
    trackers_max: 100,
    daily_slots: 15,
    weekly_slots: 85,
    credits_monthly: 5000,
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
 * Check if user can create another tracker
 */
export function canCreateTracker(
  tier: SubscriptionTier,
  currentCount: number
): boolean {
  return currentCount < TIER_LIMITS[tier].trackers_max;
}

/**
 * Check if user can assign a tracker to a slot
 */
export function canAssignSlot(
  tier: SubscriptionTier,
  slotType: "daily" | "weekly",
  currentCount: number
): boolean {
  const limits = TIER_LIMITS[tier];
  return slotType === "daily"
    ? currentCount < limits.daily_slots
    : currentCount < limits.weekly_slots;
}

/**
 * Check if user has enough credits for an action
 */
export function hasEnoughCredits(
  creditsRemaining: number,
  creditsRequired: number
): boolean {
  return creditsRemaining >= creditsRequired;
}

/**
 * Get recommended upgrade tier for a feature
 */
export function getRecommendedUpgradeTier(
  currentTier: SubscriptionTier,
  feature: "trackers" | "daily_slots" | "weekly_slots" | "credits"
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
 * Calculate remaining slots for a user
 */
export function getRemainingSlots(
  tier: SubscriptionTier,
  currentDailySlots: number,
  currentWeeklySlots: number
): {
  daily: { remaining: number; max: number };
  weekly: { remaining: number; max: number };
} {
  const limits = TIER_LIMITS[tier];

  return {
    daily: {
      remaining: Math.max(0, limits.daily_slots - currentDailySlots),
      max: limits.daily_slots,
    },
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
  ask_live_web: 10, // Ask question with live web search
} as const;

export type CreditAction = keyof typeof CREDIT_COSTS;

/**
 * Get credit cost for an action
 */
export function getCreditCost(action: CreditAction): number {
  return CREDIT_COSTS[action];
}
