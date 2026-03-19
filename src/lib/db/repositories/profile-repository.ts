/**
 * Profile Repository
 *
 * Implements the repository pattern for user profile data access.
 *
 * Key Concepts:
 * - Profile creation: Auto-created when user signs up (future integration)
 * - Tier gating: Free tier gets no emails, Pro tier gets daily bundled emails
 * - Email idempotency: last_daily_email_sent_date prevents duplicate sends
 * - Query optimization: Composite indexes for efficient tier/email job queries
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/db/client";

/**
 * Profile row type from database
 */
export type Profile = Tables<"profiles">;

/**
 * Profile insert type (for creating new profiles)
 */
export type ProfileInsert = TablesInsert<"profiles">;

/**
 * Profile update type (for updating existing profiles)
 */
export type ProfileUpdate = TablesUpdate<"profiles">;

export class DatabaseError extends Error {
  constructor(
    message: string,
    public code?: string,
    public details?: string,
    public hint?: string,
  ) {
    super(message);
    this.name = "DatabaseError";
  }
}

/**
 * Find a profile by user ID
 *
 * @param userId - Supabase auth user ID
 * @returns Profile if found, null otherwise
 * @throws {DatabaseError} If query fails
 */
export async function findByUserId(userId: string): Promise<Profile | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  // PGRST116 = no rows match .single()
  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find profile by user ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Find all Pro tier users eligible for daily email delivery
 *
 * Returns users where:
 * - subscription_tier = 'pro'
 * - email_delivery_enabled = true
 * - last_daily_email_sent_date != today OR null
 *
 * @param todayDate - Today's date (YYYY-MM-DD) for idempotency check
 * @returns Array of profiles
 * @throws {DatabaseError} If query fails
 */
export async function findProUsersEligibleForEmail(
  todayDate: string,
): Promise<Profile[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("subscription_tier", "pro")
    .eq("email_delivery_enabled", true)
    .or(
      `last_daily_email_sent_date.is.null,last_daily_email_sent_date.neq.${todayDate}`,
    );

  if (error) {
    throw new DatabaseError(
      `Failed to find eligible users for email: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data || [];
}

/**
 * Update the last daily email sent date for a user
 *
 * @param userId - Supabase auth user ID
 * @param sentDate - Date email was sent (YYYY-MM-DD)
 * @returns Updated profile
 * @throws {DatabaseError} If update fails
 */
export async function updateLastEmailSentDate(
  userId: string,
  sentDate: string,
): Promise<Profile> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("profiles")
    .update({
      last_daily_email_sent_date: sentDate,
    })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to update last email sent date: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Update email delivery preference for a user
 *
 * @param userId - User ID (Clerk user ID)
 * @param enabled - Whether email delivery is enabled
 * @returns Updated profile
 * @throws {DatabaseError} If update fails
 */
export async function updateEmailDeliveryEnabled(
  userId: string,
  enabled: boolean,
): Promise<Profile> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("profiles")
    .update({
      email_delivery_enabled: enabled,
    })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to update email delivery preference: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Create a new profile for a user
 *
 * @param userId - Supabase auth user ID
 * @param subscriptionTier - 'free' or 'pro' (defaults to 'free')
 * @returns Created profile
 * @throws {DatabaseError} If creation fails
 */
export async function create(
  userId: string,
  subscriptionTier: "free" | "pro" = "free",
): Promise<Profile> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("profiles")
    .insert([
      {
        user_id: userId,
        subscription_tier: subscriptionTier,
        email_delivery_enabled: true,
      },
    ])
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to create profile: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Get or create a profile for a user (JIT provisioning)
 *
 * Uses upsert for atomic profile creation — avoids race conditions
 * when multiple requests arrive before the profile exists.
 * This replaces webhook-based profile creation (user.created).
 *
 * @param userId - Clerk user ID
 * @returns Existing or newly created profile
 * @throws {DatabaseError} If upsert fails
 */
export async function getOrCreate(userId: string): Promise<Profile> {
  const supabase = getSupabaseServerClient();

  // ignoreDuplicates: true means existing profiles are not updated (preserves tier),
  // but also returns zero rows when the profile already exists.
  // So we try upsert first, then fall back to a select.
  const { data: upsertData, error: upsertError } = await supabase
    .from("profiles")
    .upsert(
      { user_id: userId, subscription_tier: "free" },
      { onConflict: "user_id", ignoreDuplicates: true },
    )
    .select("*")
    .maybeSingle();

  if (upsertError) {
    throw new DatabaseError(
      `Failed to get or create profile: ${upsertError.message}`,
      upsertError.code,
      upsertError.details,
      upsertError.hint,
    );
  }

  // Profile already existed — upsert returned nothing, fetch it
  if (!upsertData) {
    const { data: existing, error: selectError } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (selectError || !existing) {
      throw new DatabaseError(
        `Failed to fetch existing profile: ${selectError?.message ?? "not found"}`,
        selectError?.code,
        selectError?.details,
        selectError?.hint,
      );
    }

    return existing;
  }

  return upsertData;
}

/**
 * Get subscription tier for a user
 *
 * @param userId - Supabase auth user ID
 * @returns Subscription tier ('free' or 'pro'), defaults to 'free' if profile doesn't exist
 */
export async function getSubscriptionTier(
  userId: string,
): Promise<"free" | "pro"> {
  const profile = await findByUserId(userId);
  const tier = profile?.subscription_tier ?? "free";
  if (tier === "free" || tier === "pro") {
    return tier;
  }
  return "free";
}
