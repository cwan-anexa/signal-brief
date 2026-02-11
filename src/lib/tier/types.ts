/**
 * Type Definitions for Tier System
 *
 * Types for profiles, credits, automation slots, and curated trackers.
 */

import type { SubscriptionTier } from "./limits";

/**
 * User Profile with Tier Information
 */
export interface UserProfile {
  id: string;
  user_id: string;

  // Subscription & Tier
  subscription_tier: SubscriptionTier;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;

  // Flex Credits
  flex_credits_remaining: number;
  flex_credits_monthly_allowance: number;
  credits_reset_date: Date | null;

  // Automation Slots
  daily_slots: number;
  weekly_slots: number;

  // Email & History
  email_delivery_enabled: boolean;
  email_send_time: string; // HH:MM format
  last_daily_email_sent_date: Date | null;
  history_retention_days: number;

  created_at: Date;
  updated_at: Date;
}

/**
 * Credit Transaction Record
 */
export interface CreditTransaction {
  id: string;
  user_id: string;
  amount: number;
  action_type:
    | "ask"
    | "manual_refresh"
    | "ask_live_web"
    | "monthly_reset"
    | "tier_upgrade"
    | "admin_adjustment";
  related_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: Date;
}

/**
 * Automation Slot Assignment
 */
export interface AutomationSlot {
  id: string;
  user_id: string;
  tracker_id: string;
  slot_type: "daily" | "weekly";
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

/**
 * User Tracker Subscription (following curated tracker)
 */
export interface UserTrackerSubscription {
  id: string;
  user_id: string;
  tracker_id: string;
  created_at: Date;
}

/**
 * User Tracker Clone Record
 */
export interface UserTrackerClone {
  id: string;
  user_id: string;
  cloned_from_curated_tracker_id: string;
  user_tracker_id: string;
  created_at: Date;
}

/**
 * Profile with Usage Statistics
 */
export interface ProfileWithUsage extends UserProfile {
  trackers_count: number;
  daily_slots_used: number;
  weekly_slots_used: number;
}

/**
 * Tier Enforcement Result
 */
export interface TierEnforcementResult {
  allowed: boolean;
  reason?: string;
  upgrade_tier?: SubscriptionTier;
}
