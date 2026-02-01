/**
 * User Tracker Subscription Repository
 *
 * Implements the repository pattern for user's tracker subscriptions.
 *
 * Key Concepts:
 * - Subscriptions track which curated trackers a user follows
 * - UNIQUE constraint prevents duplicate subscriptions
 * - Efficient queries for bundled email job (find user's followed trackers)
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert } from "@/lib/db/client";

/**
 * User tracker subscription row type from database
 */
export type UserTrackerSubscription = Tables<"user_tracker_subscriptions">;

/**
 * Insert type for creating subscriptions
 */
export type UserTrackerSubscriptionInsert = TablesInsert<"user_tracker_subscriptions">;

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
 * Find all tracker IDs that a user has subscribed to
 *
 * @param userId - Supabase auth user ID
 * @returns Array of tracker IDs (curated trackers the user is following)
 * @throws {DatabaseError} If query fails
 */
export async function findSubscribedTrackerIds(userId: string): Promise<string[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_tracker_subscriptions")
    .select("tracker_id")
    .eq("user_id", userId);

  if (error) {
    throw new DatabaseError(
      `Failed to find subscribed trackers: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return (data || []).map((row) => row.tracker_id);
}

/**
 * Subscribe a user to a curated tracker
 *
 * Idempotent: If subscription already exists, returns the existing subscription.
 * Uses Postgres UPSERT semantics (insert with on conflict do nothing).
 *
 * @param userId - Supabase auth user ID
 * @param trackerId - Curated tracker ID to follow
 * @returns Created or existing subscription
 * @throws {DatabaseError} If creation fails
 */
export async function subscribe(userId: string, trackerId: string): Promise<UserTrackerSubscription> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_tracker_subscriptions")
    .insert([
      {
        user_id: userId,
        tracker_id: trackerId,
      },
    ])
    .select()
    .single();

  if (error && error.code !== "23505") { // 23505 = unique constraint violation
    throw new DatabaseError(
      `Failed to subscribe to tracker: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  // If unique constraint violation, fetch the existing subscription
  if (error?.code === "23505") {
    const { data: existing, error: fetchError } = await supabase
      .from("user_tracker_subscriptions")
      .select("*")
      .eq("user_id", userId)
      .eq("tracker_id", trackerId)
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
 * Unsubscribe a user from a curated tracker
 *
 * @param userId - Supabase auth user ID
 * @param trackerId - Curated tracker ID to unfollow
 * @returns true if subscription was deleted, false if it didn't exist
 * @throws {DatabaseError} If deletion fails
 */
export async function unsubscribe(userId: string, trackerId: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { error, count } = await supabase
    .from("user_tracker_subscriptions")
    .delete()
    .eq("user_id", userId)
    .eq("tracker_id", trackerId);

  if (error) {
    throw new DatabaseError(
      `Failed to unsubscribe from tracker: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return (count ?? 0) > 0;
}

/**
 * Check if a user is subscribed to a specific tracker
 *
 * @param userId - Supabase auth user ID
 * @param trackerId - Curated tracker ID
 * @returns true if user is subscribed, false otherwise
 * @throws {DatabaseError} If query fails
 */
export async function isSubscribed(userId: string, trackerId: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_tracker_subscriptions")
    .select("id")
    .eq("user_id", userId)
    .eq("tracker_id", trackerId)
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
