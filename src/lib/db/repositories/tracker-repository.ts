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
 * - All functions accept SupabaseClient as first parameter for consistency
 *
 * @see https://supabase.com/docs/reference/javascript/select
 */

import type { Tables, TablesInsert, TablesUpdate } from "@/lib/db/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import { canCreateTracker as checkTrackerLimit, TIER_LIMITS } from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";
import { getTrackerSlot } from "./automation-slot-repository";

type AutomationSlot = Database["public"]["Tables"]["automation_slots"]["Row"];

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
 * @param supabase - Supabase client
 * @param tracker - Tracker data to insert
 * @returns Created tracker with generated ID and timestamps
 * @throws {DatabaseError} If creation fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const tracker = await create(supabase, {
 *   title: "Tech News",
 *   description: "Latest technology updates",
 *   template_type: "daily_digest",
 *   settings: { topics: ["AI", "Web3"], locale: "en-US" },
 *   is_active: true,
 * });
 * console.log(tracker.id); // Generated UUID
 * ```
 */
export async function create(
  supabase: SupabaseClient<Database>,
  tracker: TrackerInsert
): Promise<Tracker> {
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
 * @param supabase - Supabase client
 * @param id - Tracker UUID
 * @returns Tracker if found, null otherwise
 * @throws {DatabaseError} If query fails (not for "not found")
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const tracker = await findById(supabase, "123e4567-e89b-12d3-a456-426614174000");
 * if (tracker) {
 *   console.log(tracker.title);
 * } else {
 *   console.log("Tracker not found");
 * }
 * ```
 */
export async function findById(
  supabase: SupabaseClient<Database>,
  id: string
): Promise<Tracker | null> {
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
 * @param supabase - Supabase client
 * @param userId - User UUID (or null for unauthenticated trackers)
 * @returns Array of trackers (empty if none found)
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * // Find user's trackers
 * const userTrackers = await findByUserId(supabase, "user-uuid");
 *
 * // Find unauthenticated trackers (during development)
 * const publicTrackers = await findByUserId(supabase, null);
 * ```
 */
export async function findByUserId(
  supabase: SupabaseClient<Database>,
  userId: string | null
): Promise<Tracker[]> {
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
 * @param supabase - Supabase client
 * @param userId - Optional user UUID to filter by
 * @returns Array of active trackers
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * // All active trackers
 * const activeTrackers = await findActive(supabase);
 *
 * // User's active trackers only
 * const userActiveTrackers = await findActive(supabase, "user-uuid");
 * ```
 */
export async function findActive(
  supabase: SupabaseClient<Database>,
  userId?: string
): Promise<Tracker[]> {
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
 * @param supabase - Supabase client
 * @param id - Tracker UUID
 * @param updates - Partial tracker data to update
 * @returns Updated tracker, or null if not found
 * @throws {DatabaseError} If update fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const updated = await update(supabase, "tracker-id", {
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
  supabase: SupabaseClient<Database>,
  id: string,
  updates: TrackerUpdate
): Promise<Tracker | null> {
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
 * @param supabase - Supabase client
 * @param id - Tracker UUID
 * @returns true if deleted, false if not found
 * @throws {DatabaseError} If deletion fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const deleted = await deleteTracker(supabase, "tracker-id");
 * if (deleted) {
 *   console.log("Tracker deleted");
 * } else {
 *   console.log("Tracker not found");
 * }
 * ```
 */
export async function deleteTracker(
  supabase: SupabaseClient<Database>,
  id: string
): Promise<boolean> {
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
 * @param supabase - Supabase client
 * @param userId - Optional user UUID to filter by (can be null for unauthenticated trackers)
 * @returns Total count of trackers
 * @throws {DatabaseError} If count fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const total = await count(supabase);
 * const userTotal = await count(supabase, "user-uuid");
 * const unauthenticatedTotal = await count(supabase, null);
 * ```
 */
export async function count(
  supabase: SupabaseClient<Database>,
  userId?: string | null
): Promise<number> {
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

/**
 * Extended tracker type with automation slot
 */
export type TrackerWithSlot = Tracker & {
  slot: AutomationSlot | null;
};

/**
 * Get trackers with their automation slot assignments
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @returns Array of trackers with slot information
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const trackers = await getTrackersWithSlots(supabase, "user-uuid");
 * trackers.forEach(({ tracker, slot }) => {
 *   console.log(tracker.title, slot?.slot_type ?? 'manual');
 * });
 * ```
 */
export async function getTrackersWithSlots(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<TrackerWithSlot[]> {
  // Get all user trackers
  const { data: trackers, error } = await supabase
    .from("trackers")
    .select("*")
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new DatabaseError(
      `Failed to get trackers with slots: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  if (!trackers || trackers.length === 0) {
    return [];
  }

  // Get all slots for this user
  const { data: slots, error: slotsError } = await supabase
    .from("automation_slots")
    .select("*")
    .eq("user_id", userId);

  if (slotsError) {
    throw new DatabaseError(
      `Failed to get slots: ${slotsError.message}`,
      slotsError.code,
      slotsError.details,
      slotsError.hint
    );
  }

  // Create a map of tracker_id -> slot for efficient lookup
  const slotMap = new Map<string, AutomationSlot>();
  (slots ?? []).forEach((slot) => {
    slotMap.set(slot.tracker_id, slot);
  });

  // Combine trackers with their slots
  return trackers.map((tracker) => ({
    ...tracker,
    slot: slotMap.get(tracker.id) ?? null,
  }));
}

/**
 * Check if user can create more trackers based on tier limits
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @returns Object with allowed status, reason, and counts
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const check = await canCreateTracker(supabase, "user-uuid");
 * if (!check.allowed) {
 *   console.log(check.reason); // "Tracker limit reached (1/1)"
 * }
 * ```
 */
export async function canCreateTrackerCheck(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<{
  allowed: boolean;
  reason?: string;
  currentCount: number;
  maxAllowed: number;
  tier: SubscriptionTier;
}> {
  // Get user's tier
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("subscription_tier")
    .eq("user_id", userId)
    .single();

  if (profileError || !profile) {
    throw new DatabaseError(
      `Failed to get user profile: ${profileError?.message ?? "Unknown error"}`,
      profileError?.code,
      profileError?.details,
      profileError?.hint
    );
  }

  const tier = profile.subscription_tier as SubscriptionTier;
  const limits = TIER_LIMITS[tier];

  // Count user's current trackers
  const { count: currentCount, error: countError } = await supabase
    .from("trackers")
    .select("id", { count: "exact", head: true })
    .eq("owner_user_id", userId);

  if (countError) {
    throw new DatabaseError(
      `Failed to count trackers: ${countError.message}`,
      countError.code,
      countError.details,
      countError.hint
    );
  }

  const trackerCount = currentCount ?? 0;
  const allowed = checkTrackerLimit(tier, trackerCount);

  return {
    allowed,
    reason: allowed
      ? undefined
      : `Tracker limit reached (${trackerCount}/${limits.trackers_max}). Upgrade to create more.`,
    currentCount: trackerCount,
    maxAllowed: limits.trackers_max,
    tier,
  };
}
