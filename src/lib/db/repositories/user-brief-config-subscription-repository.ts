/**
 * User Brief Config Subscription Repository
 *
 * Implements the repository pattern for user's brief config subscriptions.
 *
 * Key Concepts:
 * - Subscriptions track which curated brief configs a user follows
 * - UNIQUE constraint prevents duplicate subscriptions
 * - Efficient queries for bundled email job (find user's followed brief configs)
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert } from "@/lib/db/client";

/**
 * User brief config subscription row type from database
 */
export type UserBriefConfigSubscription = Tables<"user_brief_subscriptions">;

/**
 * Insert type for creating subscriptions
 */
export type UserBriefConfigSubscriptionInsert =
  TablesInsert<"user_brief_subscriptions">;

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
 * Find all brief config IDs that a user has subscribed to
 *
 * @param userId - Supabase auth user ID
 * @returns Array of brief config IDs (curated brief configs the user is following)
 * @throws {DatabaseError} If query fails
 */
export async function findSubscribedBriefConfigIds(
  userId: string,
): Promise<string[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_brief_subscriptions")
    .select("brief_id")
    .eq("user_id", userId);

  if (error) {
    throw new DatabaseError(
      `Failed to find subscribed brief configs: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (data || []).map((row) => row.brief_id);
}

/**
 * Subscribe a user to a curated brief config
 *
 * Idempotent: If subscription already exists, returns the existing subscription.
 * Uses Postgres UPSERT semantics (insert with on conflict do nothing).
 *
 * @param userId - Supabase auth user ID
 * @param briefConfigId - Curated brief config ID to follow
 * @returns Created or existing subscription
 * @throws {DatabaseError} If creation fails
 */
export async function subscribe(
  userId: string,
  briefConfigId: string,
): Promise<UserBriefConfigSubscription> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_brief_subscriptions")
    .insert([
      {
        user_id: userId,
        brief_id: briefConfigId,
      },
    ])
    .select()
    .single();

  if (error && error.code !== "23505") {
    // 23505 = unique constraint violation
    throw new DatabaseError(
      `Failed to subscribe to brief config: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  // If unique constraint violation, fetch the existing subscription
  if (error?.code === "23505") {
    const { data: existing, error: fetchError } = await supabase
      .from("user_brief_subscriptions")
      .select("*")
      .eq("user_id", userId)
      .eq("brief_id", briefConfigId)
      .single();

    if (fetchError) {
      throw new DatabaseError(
        `Failed to fetch existing subscription: ${fetchError.message}`,
        fetchError.code,
        fetchError.details,
        fetchError.hint,
      );
    }

    if (!existing) {
      throw new DatabaseError(
        "Failed to fetch existing subscription after unique constraint violation",
      );
    }

    return existing;
  }

  if (!data) {
    throw new DatabaseError("No data returned after subscription creation");
  }

  return data;
}

/**
 * Unsubscribe a user from a curated brief config
 *
 * @param userId - Supabase auth user ID
 * @param briefConfigId - Curated brief config ID to unfollow
 * @returns true if subscription was deleted, false if it didn't exist
 * @throws {DatabaseError} If deletion fails
 */
export async function unsubscribe(
  userId: string,
  briefConfigId: string,
): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { error, count } = await supabase
    .from("user_brief_subscriptions")
    .delete()
    .eq("user_id", userId)
    .eq("brief_id", briefConfigId);

  if (error) {
    throw new DatabaseError(
      `Failed to unsubscribe from brief config: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (count ?? 0) > 0;
}

/**
 * Check if a user is subscribed to a specific brief config
 *
 * @param userId - Supabase auth user ID
 * @param briefConfigId - Curated brief config ID
 * @returns true if user is subscribed, false otherwise
 * @throws {DatabaseError} If query fails
 */
export async function isSubscribed(
  userId: string,
  briefConfigId: string,
): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_brief_subscriptions")
    .select("id")
    .eq("user_id", userId)
    .eq("brief_id", briefConfigId)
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
      error.hint,
    );
  }

  return !!data;
}
