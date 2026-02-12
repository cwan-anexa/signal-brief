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

/**
 * Create a tracker for testing
 * Uses service role to bypass RLS
 */
export async function createTracker(
  userId: string,
  data: {
    title: string;
    description?: string;
    settings: any;
    template_type: string;
  }
) {
  const supabase = getSupabaseAdmin();

  const { data: tracker, error } = await supabase
    .from("trackers")
    .insert({
      owner_user_id: userId,
      title: data.title,
      description: data.description ?? null,
      settings: data.settings,
      template_type: data.template_type,
      is_active: true,
      is_curated: false,
      generation_cadence: null,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create tracker: ${error.message}`);
  }

  return tracker;
}

/**
 * Delete a tracker by ID
 */
export async function deleteTracker(trackerId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("trackers")
    .delete()
    .eq("id", trackerId);

  if (error) {
    throw new Error(`Failed to delete tracker: ${error.message}`);
  }
}

/**
 * Get trackers for a user
 */
export async function getTrackers(userId: string) {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("trackers")
    .select("*")
    .eq("owner_user_id", userId);

  if (error) {
    throw new Error(`Failed to get trackers: ${error.message}`);
  }

  return data;
}

/**
 * Delete all trackers for a user (cleanup)
 */
export async function deleteAllTrackers(userId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("trackers")
    .delete()
    .eq("owner_user_id", userId);

  if (error) {
    console.warn(`Failed to delete trackers for ${userId}:`, error.message);
  }
}
