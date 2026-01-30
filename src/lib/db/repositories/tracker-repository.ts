/**
 * Tracker Repository
 *
 * Implements the repository pattern for tracker data access.
 * Isolates database operations from business logic.
 *
 * Key Concepts:
 * - CRUD operations mapped to Supabase queries
 * - Type-safe inputs/outputs using generated DB types
 * - Error normalization (Supabase errors → app errors)
 * - Returns null for "not found" cases
 * - Throws DatabaseError for unexpected failures
 *
 * @see https://supabase.com/docs/reference/javascript/select
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/db/client";

/**
 * Tracker row type from database
 */
export type Tracker = Tables<"trackers">;

/**
 * Tracker insert type (for creating new trackers)
 */
export type TrackerInsert = TablesInsert<"trackers">;

/**
 * Tracker update type (for updating existing trackers)
 */
export type TrackerUpdate = TablesUpdate<"trackers">;

/**
 * Custom error for database operations
 * Wraps Supabase errors with additional context
 */
export class DatabaseError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly details?: string,
    public readonly hint?: string
  ) {
    super(message);
    this.name = "DatabaseError";
  }
}

/**
 * Create a new tracker
 *
 * @param tracker - Tracker data to insert
 * @returns Created tracker with generated ID and timestamps
 * @throws {DatabaseError} If creation fails
 *
 * @example
 * ```ts
 * const tracker = await create({
 *   title: "Tech News",
 *   description: "Latest technology updates",
 *   template_type: "daily_digest",
 *   settings: { topics: ["AI", "Web3"], locale: "en-US" },
 *   is_active: true,
 * });
 * console.log(tracker.id); // Generated UUID
 * ```
 */
export async function create(tracker: TrackerInsert): Promise<Tracker> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("trackers")
    .insert(tracker)
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to create tracker: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after tracker creation");
  }

  return data;
}

/**
 * Find a tracker by ID
 *
 * @param id - Tracker UUID
 * @returns Tracker if found, null otherwise
 * @throws {DatabaseError} If query fails (not for "not found")
 *
 * @example
 * ```ts
 * const tracker = await findById("123e4567-e89b-12d3-a456-426614174000");
 * if (tracker) {
 *   console.log(tracker.title);
 * } else {
 *   console.log("Tracker not found");
 * }
 * ```
 */
export async function findById(id: string): Promise<Tracker | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("trackers")
    .select("*")
    .eq("id", id)
    .single();

  // Supabase returns PGRST116 when no rows match .single()
  // This is expected for "not found" - return null
  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find tracker by ID: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Find all trackers for a user
 *
 * @param userId - User UUID (or null for unauthenticated trackers)
 * @returns Array of trackers (empty if none found)
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * // Find user's trackers
 * const userTrackers = await findByUserId("user-uuid");
 *
 * // Find unauthenticated trackers (during development)
 * const publicTrackers = await findByUserId(null);
 * ```
 */
export async function findByUserId(
  userId: string | null
): Promise<Tracker[]> {
  const supabase = getSupabaseServerClient();

  const query = supabase.from("trackers").select("*").order("created_at", {
    ascending: false,
  });

  // Handle null userId (for pre-auth development)
  const { data, error } = userId
    ? await query.eq("owner_user_id", userId)
    : await query.is("owner_user_id", null);

  if (error) {
    throw new DatabaseError(
      `Failed to find trackers by user ID: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Find all active trackers (optionally for a specific user)
 *
 * @param userId - Optional user UUID to filter by
 * @returns Array of active trackers
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * // All active trackers
 * const activeTrackers = await findActive();
 *
 * // User's active trackers only
 * const userActiveTrackers = await findActive("user-uuid");
 * ```
 */
export async function findActive(userId?: string): Promise<Tracker[]> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("trackers")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (userId !== undefined) {
    query = query.eq("owner_user_id", userId);
  }

  const { data, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to find active trackers: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Update a tracker
 *
 * @param id - Tracker UUID
 * @param updates - Partial tracker data to update
 * @returns Updated tracker, or null if not found
 * @throws {DatabaseError} If update fails
 *
 * @example
 * ```ts
 * const updated = await update("tracker-id", {
 *   title: "New Title",
 *   is_active: false,
 * });
 *
 * if (updated) {
 *   console.log("Updated:", updated.title);
 * } else {
 *   console.log("Tracker not found");
 * }
 * ```
 */
export async function update(
  id: string,
  updates: TrackerUpdate
): Promise<Tracker | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("trackers")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  // PGRST116 = no rows matched the update
  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to update tracker: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Delete a tracker (and all related digests/shares via CASCADE)
 *
 * @param id - Tracker UUID
 * @returns true if deleted, false if not found
 * @throws {DatabaseError} If deletion fails
 *
 * @example
 * ```ts
 * const deleted = await deleteTracker("tracker-id");
 * if (deleted) {
 *   console.log("Tracker deleted");
 * } else {
 *   console.log("Tracker not found");
 * }
 * ```
 */
export async function deleteTracker(id: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { error, count } = await supabase
    .from("trackers")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    throw new DatabaseError(
      `Failed to delete tracker: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  // count will be 0 if no rows were deleted
  return (count ?? 0) > 0;
}

/**
 * Count total trackers (optionally for a specific user)
 *
 * @param userId - Optional user UUID to filter by (can be null for unauthenticated trackers)
 * @returns Total count of trackers
 * @throws {DatabaseError} If count fails
 *
 * @example
 * ```ts
 * const total = await count();
 * const userTotal = await count("user-uuid");
 * const unauthenticatedTotal = await count(null);
 * ```
 */
export async function count(userId?: string | null): Promise<number> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("trackers")
    .select("id", { count: "exact", head: true });

  if (userId !== undefined) {
    query = userId === null
      ? query.is("owner_user_id", null)
      : query.eq("owner_user_id", userId);
  }

  const { count: totalCount, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to count trackers: ${error.message ?? "Unknown error"}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return totalCount ?? 0;
}
