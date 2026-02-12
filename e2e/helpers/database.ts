/**
 * Database Helpers for E2E Tests
 *
 * Utilities for querying and verifying database state during tests.
 */

import { getSupabaseAdmin } from "./auth";
import type { Database } from "@/lib/db/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

/**
 * Get user profile by user_id
 */
export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (error) {
    console.warn(`Failed to get profile for ${userId}:`, error.message);
    return null;
  }

  return data;
}

/**
 * Verify profile has expected subscription tier
 */
export async function verifySubscriptionTier(
  userId: string,
  expectedTier: "free" | "starter" | "pro" | "business"
): Promise<boolean> {
  const profile = await getProfile(userId);
  return profile?.subscription_tier === expectedTier;
}

/**
 * Verify profile has Stripe customer ID
 */
export async function verifyStripeCustomerId(userId: string): Promise<boolean> {
  const profile = await getProfile(userId);
  return !!profile?.stripe_customer_id;
}

/**
 * Verify profile has expected tier limits
 */
export async function verifyTierLimits(
  userId: string,
  expectedLimits: {
    daily_slots?: number;
    weekly_slots?: number;
    flex_credits_remaining?: number;
    flex_credits_monthly_allowance?: number;
    history_retention_days?: number;
  }
): Promise<boolean> {
  const profile = await getProfile(userId);

  if (!profile) return false;

  return Object.entries(expectedLimits).every(([key, value]) => {
    return profile[key as keyof Profile] === value;
  });
}

/**
 * Update profile for test setup (e.g., set initial tier)
 */
export async function updateProfile(
  userId: string,
  updates: Partial<Profile>
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`);
  }
}

/**
 * Wait for profile to match expected state
 * Useful for async operations like webhook processing
 */
export async function waitForProfileState(
  userId: string,
  checkFn: (profile: Profile) => boolean,
  options: {
    timeout?: number; // milliseconds
    interval?: number; // milliseconds
  } = {}
): Promise<Profile | null> {
  const { timeout = 10000, interval = 500 } = options;
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const profile = await getProfile(userId);

    if (profile && checkFn(profile)) {
      return profile;
    }

    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  return null;
}
