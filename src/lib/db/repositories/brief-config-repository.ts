/**
 * Brief Config Repository
 *
 * Implements the repository pattern for brief config data access.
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
import {
  canCreateTracker as checkTrackerLimit,
  TIER_LIMITS,
} from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";
import { getTrackerSlot } from "./automation-slot-repository";

type AutomationSlot = Database["public"]["Tables"]["automation_slots"]["Row"];

/**
 * BriefConfig row type from database
 */
export type BriefConfig = Tables<"briefs">;

/**
 * BriefConfig insert type (for creating new brief configs)
 */
export type BriefConfigInsert = TablesInsert<"briefs">;

/**
 * BriefConfig update type (for updating existing brief configs)
 */
export type BriefConfigUpdate = TablesUpdate<"briefs">;

/**
 * Custom error for database operations
 * Wraps Supabase errors with additional context
 */
export class DatabaseError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly details?: string,
    public readonly hint?: string,
  ) {
    super(message);
    this.name = "DatabaseError";
  }
}

/**
 * Create a new brief config
 *
 * @param supabase - Supabase client
 * @param briefConfig - BriefConfig data to insert
 * @returns Created brief config with generated ID and timestamps
 * @throws {DatabaseError} If creation fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const briefConfig = await create(supabase, {
 *   title: "Tech News",
 *   description: "Latest technology updates",
 *   template_type: "daily_digest",
 *   settings: { topics: ["AI", "Web3"], locale: "en-US" },
 *   is_active: true,
 * });
 * console.log(briefConfig.id); // Generated UUID
 * ```
 */
export async function create(
  supabase: SupabaseClient<Database>,
  briefConfig: BriefConfigInsert,
): Promise<BriefConfig> {
  const { data, error } = await supabase
    .from("briefs")
    .insert(briefConfig)
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to create brief config: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after brief config creation");
  }

  return data;
}

/**
 * Find a brief config by ID
 *
 * @param supabase - Supabase client
 * @param id - BriefConfig UUID
 * @returns BriefConfig if found, null otherwise
 * @throws {DatabaseError} If query fails (not for "not found")
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const briefConfig = await findById(supabase, "123e4567-e89b-12d3-a456-426614174000");
 * if (briefConfig) {
 *   console.log(briefConfig.title);
 * } else {
 *   console.log("BriefConfig not found");
 * }
 * ```
 */
export async function findById(
  supabase: SupabaseClient<Database>,
  id: string,
): Promise<BriefConfig | null> {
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
      `Failed to find brief config by ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Find all brief configs for a user
 *
 * @param supabase - Supabase client
 * @param userId - User UUID (or null for unauthenticated brief configs)
 * @returns Array of brief configs (empty if none found)
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * // Find user's brief configs
 * const userBriefConfigs = await findByUserId(supabase, "user-uuid");
 *
 * // Find unauthenticated brief configs (during development)
 * const publicBriefConfigs = await findByUserId(supabase, null);
 * ```
 */
export async function findByUserId(
  supabase: SupabaseClient<Database>,
  userId: string | null,
): Promise<BriefConfig[]> {
  const query = supabase.from("briefs").select("*").order("created_at", {
    ascending: false,
  });

  // Handle null userId (for pre-auth development)
  const { data, error } = userId
    ? await query.eq("owner_user_id", userId)
    : await query.is("owner_user_id", null);

  if (error) {
    throw new DatabaseError(
      `Failed to find brief configs by user ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data ?? [];
}

/**
 * Find all active brief configs (optionally for a specific user)
 *
 * @param supabase - Supabase client
 * @param userId - Optional user UUID to filter by
 * @returns Array of active brief configs
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * // All active brief configs
 * const activeBriefConfigs = await findActive(supabase);
 *
 * // User's active brief configs only
 * const userActiveBriefConfigs = await findActive(supabase, "user-uuid");
 * ```
 */
export async function findActive(
  supabase: SupabaseClient<Database>,
  userId?: string,
): Promise<BriefConfig[]> {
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
      `Failed to find active brief configs: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data ?? [];
}

/**
 * Update a brief config
 *
 * @param supabase - Supabase client
 * @param id - BriefConfig UUID
 * @param updates - Partial brief config data to update
 * @returns Updated brief config, or null if not found
 * @throws {DatabaseError} If update fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const updated = await update(supabase, "brief-config-id", {
 *   title: "New Title",
 *   is_active: false,
 * });
 *
 * if (updated) {
 *   console.log("Updated:", updated.title);
 * } else {
 *   console.log("BriefConfig not found");
 * }
 * ```
 */
export async function update(
  supabase: SupabaseClient<Database>,
  id: string,
  updates: BriefConfigUpdate,
): Promise<BriefConfig | null> {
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
      `Failed to update brief config: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Delete a brief config (and all related brief deliveries/shares via CASCADE)
 *
 * @param supabase - Supabase client
 * @param id - BriefConfig UUID
 * @returns true if deleted, false if not found
 * @throws {DatabaseError} If deletion fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const deleted = await deleteBriefConfig(supabase, "brief-config-id");
 * if (deleted) {
 *   console.log("BriefConfig deleted");
 * } else {
 *   console.log("BriefConfig not found");
 * }
 * ```
 */
export async function deleteBriefConfig(
  supabase: SupabaseClient<Database>,
  id: string,
): Promise<boolean> {
  const { error, count } = await supabase
    .from("briefs")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    throw new DatabaseError(
      `Failed to delete brief config: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  // count will be 0 if no rows were deleted
  return (count ?? 0) > 0;
}

/**
 * Count total brief configs (optionally for a specific user)
 *
 * @param supabase - Supabase client
 * @param userId - Optional user UUID to filter by (can be null for unauthenticated brief configs)
 * @returns Total count of brief configs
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
  userId?: string | null,
): Promise<number> {
  let query = supabase
    .from("briefs")
    .select("id", { count: "exact", head: true });

  if (userId !== undefined) {
    query =
      userId === null
        ? query.is("owner_user_id", null)
        : query.eq("owner_user_id", userId);
  }

  const { count: totalCount, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to count brief configs: ${error.message ?? "Unknown error"}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return totalCount ?? 0;
}

/**
 * Extended brief config type with automation slot
 */
export type BriefConfigWithSlot = BriefConfig & {
  slot: AutomationSlot | null;
};

/**
 * Get brief configs with their automation slot assignments
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @returns Array of brief configs with slot information
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const briefConfigs = await getBriefConfigsWithSlots(supabase, "user-uuid");
 * briefConfigs.forEach(({ briefConfig, slot }) => {
 *   console.log(briefConfig.title, slot?.slot_type ?? 'manual');
 * });
 * ```
 */
export async function getBriefConfigsWithSlots(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<BriefConfigWithSlot[]> {
  // Get all user brief configs
  const { data: briefConfigs, error } = await supabase
    .from("briefs")
    .select("*")
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new DatabaseError(
      `Failed to get brief configs with slots: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  if (!briefConfigs || briefConfigs.length === 0) {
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
      slotsError.hint,
    );
  }

  // Create a map of brief_id -> slot for efficient lookup
  const slotMap = new Map<string, AutomationSlot>();
  (slots ?? []).forEach((slot) => {
    slotMap.set(slot.brief_id, slot);
  });

  // Combine brief configs with their slots
  return briefConfigs.map((briefConfig) => ({
    ...briefConfig,
    slot: slotMap.get(briefConfig.id) ?? null,
  }));
}

/**
 * Check if user can create more brief configs based on tier limits
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @returns Object with allowed status, reason, and counts
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const check = await canCreateBriefConfigCheck(supabase, "user-uuid");
 * if (!check.allowed) {
 *   console.log(check.reason); // "Brief config limit reached (1/1)"
 * }
 * ```
 */
export async function canCreateBriefConfigCheck(
  supabase: SupabaseClient<Database>,
  userId: string,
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
      profileError?.hint,
    );
  }

  const tier = profile.subscription_tier as SubscriptionTier;
  const limits = TIER_LIMITS[tier];

  // Count user's current brief configs
  const { count: currentCount, error: countError } = await supabase
    .from("briefs")
    .select("id", { count: "exact", head: true })
    .eq("owner_user_id", userId);

  if (countError) {
    throw new DatabaseError(
      `Failed to count brief configs: ${countError.message}`,
      countError.code,
      countError.details,
      countError.hint,
    );
  }

  const briefConfigCount = currentCount ?? 0;
  const allowed = checkTrackerLimit(tier, briefConfigCount);

  return {
    allowed,
    reason: allowed
      ? undefined
      : `Brief config limit reached (${briefConfigCount}/${limits.trackers_max}). Upgrade to create more.`,
    currentCount: briefConfigCount,
    maxAllowed: limits.trackers_max,
    tier,
  };
}

/**
 * Find multiple brief configs by IDs in a single query.
 * Batch alternative to calling findById N times.
 */
export async function findByIds(
  supabase: SupabaseClient<Database>,
  ids: string[],
): Promise<BriefConfig[]> {
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("briefs")
    .select("*")
    .in("id", ids);

  if (error) {
    throw new DatabaseError(
      `Failed to batch find brief configs: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data ?? [];
}
