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
 * Brief row type from database
 */
export type Brief = Tables<"briefs">;

/**
 * Brief insert type (for creating new briefs)
 */
export type BriefInsert = TablesInsert<"briefs">;

/**
 * Brief update type (for updating existing briefs)
 */
export type BriefUpdate = TablesUpdate<"briefs">;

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
 * Create a new brief
 *
 * @param supabase - Supabase client
 * @param brief - Brief data to insert
 * @returns Created brief with generated ID and timestamps
 * @throws {DatabaseError} If creation fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const brief = await create(supabase, {
 *   title: "Tech News",
 *   description: "Latest technology updates",
 *   template_type: "daily_digest",
 *   settings: { topics: ["AI", "Web3"], locale: "en-US" },
 *   is_active: true,
 * });
 * console.log(brief.id); // Generated UUID
 * ```
 */
export async function create(
  supabase: SupabaseClient<Database>,
  brief: BriefInsert
): Promise<Brief> {
  const { data, error } = await supabase
    .from("briefs")
    .insert(brief)
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to create brief: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after brief creation");
  }

  return data;
}

/**
 * Find a brief by ID
 *
 * @param supabase - Supabase client
 * @param id - Brief UUID
 * @returns Brief if found, null otherwise
 * @throws {DatabaseError} If query fails (not for "not found")
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const brief = await findById(supabase, "123e4567-e89b-12d3-a456-426614174000");
 * if (brief) {
 *   console.log(brief.title);
 * } else {
 *   console.log("Brief not found");
 * }
 * ```
 */
export async function findById(
  supabase: SupabaseClient<Database>,
  id: string
): Promise<Brief | null> {
  const { data, error } = await supabase
    .from("briefs")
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
      `Failed to find brief by ID: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Find all briefs for a user
 *
 * @param supabase - Supabase client
 * @param userId - User UUID (or null for unauthenticated briefs)
 * @returns Array of briefs (empty if none found)
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * // Find user's briefs
 * const userBriefs = await findByUserId(supabase, "user-uuid");
 *
 * // Find unauthenticated briefs (during development)
 * const publicBriefs = await findByUserId(supabase, null);
 * ```
 */
export async function findByUserId(
  supabase: SupabaseClient<Database>,
  userId: string | null
): Promise<Brief[]> {
  const query = supabase.from("briefs").select("*").order("created_at", {
    ascending: false,
  });

  // Handle null userId (for pre-auth development)
  const { data, error } = userId
    ? await query.eq("owner_user_id", userId)
    : await query.is("owner_user_id", null);

  if (error) {
    throw new DatabaseError(
      `Failed to find briefs by user ID: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Find all active briefs (optionally for a specific user)
 *
 * @param supabase - Supabase client
 * @param userId - Optional user UUID to filter by
 * @returns Array of active briefs
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * // All active briefs
 * const activeBriefs = await findActive(supabase);
 *
 * // User's active briefs only
 * const userActiveBriefs = await findActive(supabase, "user-uuid");
 * ```
 */
export async function findActive(
  supabase: SupabaseClient<Database>,
  userId?: string
): Promise<Brief[]> {
  let query = supabase
    .from("briefs")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (userId !== undefined) {
    query = query.eq("owner_user_id", userId);
  }

  const { data, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to find active briefs: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Update a brief
 *
 * @param supabase - Supabase client
 * @param id - Brief UUID
 * @param updates - Partial brief data to update
 * @returns Updated brief, or null if not found
 * @throws {DatabaseError} If update fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const updated = await update(supabase, "brief-id", {
 *   title: "New Title",
 *   is_active: false,
 * });
 *
 * if (updated) {
 *   console.log("Updated:", updated.title);
 * } else {
 *   console.log("Brief not found");
 * }
 * ```
 */
export async function update(
  supabase: SupabaseClient<Database>,
  id: string,
  updates: BriefUpdate
): Promise<Brief | null> {
  const { data, error } = await supabase
    .from("briefs")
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
      `Failed to update brief: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Delete a brief (and all related brief deliveries/shares via CASCADE)
 *
 * @param supabase - Supabase client
 * @param id - Brief UUID
 * @returns true if deleted, false if not found
 * @throws {DatabaseError} If deletion fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const deleted = await deleteBrief(supabase, "brief-id");
 * if (deleted) {
 *   console.log("Brief deleted");
 * } else {
 *   console.log("Brief not found");
 * }
 * ```
 */
export async function deleteBrief(
  supabase: SupabaseClient<Database>,
  id: string
): Promise<boolean> {
  const { error, count } = await supabase
    .from("briefs")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    throw new DatabaseError(
      `Failed to delete brief: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  // count will be 0 if no rows were deleted
  return (count ?? 0) > 0;
}

/**
 * Count total briefs (optionally for a specific user)
 *
 * @param supabase - Supabase client
 * @param userId - Optional user UUID to filter by (can be null for unauthenticated briefs)
 * @returns Total count of briefs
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
    .from("briefs")
    .select("id", { count: "exact", head: true });

  if (userId !== undefined) {
    query = userId === null
      ? query.is("owner_user_id", null)
      : query.eq("owner_user_id", userId);
  }

  const { count: totalCount, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to count briefs: ${error.message ?? "Unknown error"}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return totalCount ?? 0;
}

/**
 * Extended brief type with automation slot
 */
export type BriefWithSlot = Brief & {
  slot: AutomationSlot | null;
};

/**
 * Get briefs with their automation slot assignments
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @returns Array of briefs with slot information
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const briefs = await getBriefsWithSlots(supabase, "user-uuid");
 * briefs.forEach(({ brief, slot }) => {
 *   console.log(brief.title, slot?.slot_type ?? 'manual');
 * });
 * ```
 */
export async function getBriefsWithSlots(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<BriefWithSlot[]> {
  // Get all user briefs
  const { data: briefs, error } = await supabase
    .from("briefs")
    .select("*")
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new DatabaseError(
      `Failed to get briefs with slots: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  if (!briefs || briefs.length === 0) {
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

  // Create a map of brief_id -> slot for efficient lookup
  const slotMap = new Map<string, AutomationSlot>();
  (slots ?? []).forEach((slot) => {
    slotMap.set(slot.brief_id, slot);
  });

  // Combine briefs with their slots
  return briefs.map((brief) => ({
    ...brief,
    slot: slotMap.get(brief.id) ?? null,
  }));
}

/**
 * Check if user can create more briefs based on tier limits
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @returns Object with allowed status, reason, and counts
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const check = await canCreateBriefCheck(supabase, "user-uuid");
 * if (!check.allowed) {
 *   console.log(check.reason); // "Brief limit reached (1/1)"
 * }
 * ```
 */
export async function canCreateBriefCheck(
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

  // Count user's current briefs
  const { count: currentCount, error: countError } = await supabase
    .from("briefs")
    .select("id", { count: "exact", head: true })
    .eq("owner_user_id", userId);

  if (countError) {
    throw new DatabaseError(
      `Failed to count briefs: ${countError.message}`,
      countError.code,
      countError.details,
      countError.hint
    );
  }

  const briefCount = currentCount ?? 0;
  const allowed = checkTrackerLimit(tier, briefCount);

  return {
    allowed,
    reason: allowed
      ? undefined
      : `Brief limit reached (${briefCount}/${limits.trackers_max}). Upgrade to create more.`,
    currentCount: briefCount,
    maxAllowed: limits.trackers_max,
    tier,
  };
}

/**
 * Find multiple briefs by IDs in a single query.
 * Batch alternative to calling findById N times.
 */
export async function findByIds(
  supabase: SupabaseClient<Database>,
  ids: string[]
): Promise<Brief[]> {
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("briefs")
    .select("*")
    .in("id", ids);

  if (error) {
    throw new DatabaseError(
      `Failed to batch find briefs: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

// ---------------------------------------------------------------------------
// Backward-compatibility re-exports
// ---------------------------------------------------------------------------

/** @deprecated Use Brief instead */
export type Tracker = Brief;

/** @deprecated Use BriefInsert instead */
export type TrackerInsert = BriefInsert;

/** @deprecated Use BriefUpdate instead */
export type TrackerUpdate = BriefUpdate;

/** @deprecated Use BriefWithSlot instead */
export type TrackerWithSlot = BriefWithSlot;

/** @deprecated Use deleteBrief instead */
export { deleteBrief as deleteTracker };

/** @deprecated Use canCreateBriefCheck instead */
export { canCreateBriefCheck as canCreateTrackerCheck };

/** @deprecated Use getBriefsWithSlots instead */
export { getBriefsWithSlots as getTrackersWithSlots };
