/**
 * User Brief Subscription Repository
 *
 * Implements the repository pattern for user's brief subscriptions.
 *
 * Key Concepts:
 * - Subscriptions track which curated briefs a user follows
 * - UNIQUE constraint prevents duplicate subscriptions
 * - Efficient queries for bundled email job (find user's followed briefs)
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert } from "@/lib/db/client";

/**
 * User brief subscription row type from database
 */
export type UserBriefSubscription = Tables<"user_brief_subscriptions">;

/**
 * Insert type for creating subscriptions
 */
export type UserBriefSubscriptionInsert = TablesInsert<"user_brief_subscriptions">;

export class DatabaseError extends Error {
  constructor(
    message: string,
    public code?: string,
    public details?: string,
    public hint?: string
  ) {
    super(message);
    this.name = "DatabaseError";
  }
}

/**
 * Find all brief IDs that a user has subscribed to
 *
 * @param userId - Supabase auth user ID
 * @returns Array of brief IDs (curated briefs the user is following)
 * @throws {DatabaseError} If query fails
 */
export async function findSubscribedTrackerIds(userId: string): Promise<string[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_brief_subscriptions")
    .select("brief_id")
    .eq("user_id", userId);

  if (error) {
    throw new DatabaseError(
      `Failed to find subscribed briefs: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return (data || []).map((row) => row.brief_id);
}

/**
 * Subscribe a user to a curated brief
 *
 * Idempotent: If subscription already exists, returns the existing subscription.
 * Uses Postgres UPSERT semantics (insert with on conflict do nothing).
 *
 * @param userId - Supabase auth user ID
 * @param trackerId - Curated brief ID to follow
 * @returns Created or existing subscription
 * @throws {DatabaseError} If creation fails
 */
export async function subscribe(userId: string, trackerId: string): Promise<UserBriefSubscription> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_brief_subscriptions")
    .insert([
      {
        user_id: userId,
        brief_id: trackerId,
      },
    ])
    .select()
    .single();

  if (error && error.code !== "23505") { // 23505 = unique constraint violation
    throw new DatabaseError(
      `Failed to subscribe to brief: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  // If unique constraint violation, fetch the existing subscription
  if (error?.code === "23505") {
    const { data: existing, error: fetchError } = await supabase
      .from("user_brief_subscriptions")
      .select("*")
      .eq("user_id", userId)
      .eq("brief_id", trackerId)
      .single();

    if (fetchError) {
      throw new DatabaseError(
        `Failed to fetch existing subscription: ${fetchError.message}`,
        fetchError.code,
        fetchError.details,
        fetchError.hint
      );
    }

    if (!existing) {
      throw new DatabaseError("Failed to fetch existing subscription after unique constraint violation");
    }

    return existing;
  }

  if (!data) {
    throw new DatabaseError("No data returned after subscription creation");
  }

  return data;
}

/**
 * Unsubscribe a user from a curated brief
 *
 * @param userId - Supabase auth user ID
 * @param trackerId - Curated brief ID to unfollow
 * @returns true if subscription was deleted, false if it didn't exist
 * @throws {DatabaseError} If deletion fails
 */
export async function unsubscribe(userId: string, trackerId: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { error, count } = await supabase
    .from("user_brief_subscriptions")
    .delete()
    .eq("user_id", userId)
    .eq("brief_id", trackerId);

  if (error) {
    throw new DatabaseError(
      `Failed to unsubscribe from brief: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return (count ?? 0) > 0;
}

/**
 * Check if a user is subscribed to a specific brief
 *
 * @param userId - Supabase auth user ID
 * @param trackerId - Curated brief ID
 * @returns true if user is subscribed, false otherwise
 * @throws {DatabaseError} If query fails
 */
export async function isSubscribed(userId: string, trackerId: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_brief_subscriptions")
    .select("id")
    .eq("user_id", userId)
    .eq("brief_id", trackerId)
    .single();

  // PGRST116 = no rows match .single()
  if (error?.code === "PGRST116") {
    return false;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to check subscription status: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return !!data;
}

// ---------------------------------------------------------------------------
// Backward-compatibility re-exports
// ---------------------------------------------------------------------------

/** @deprecated Use UserBriefSubscription instead */
export type UserTrackerSubscription = UserBriefSubscription;
