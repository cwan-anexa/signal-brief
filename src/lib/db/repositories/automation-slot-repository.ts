/**
 * Automation Slot Repository
 *
 * Manages automation slot assignments for trackers.
 * Automation slots control when digests are generated (daily/weekly/manual).
 *
 * Key Concepts:
 * - Each tracker can have ONE slot assignment at a time
 * - Slot types: 'daily' (generates daily), 'weekly' (generates weekly)
 * - Manual generation doesn't require a slot
 * - Tier-based limits control slot availability
 * - Unique constraint: (user_id, tracker_id, slot_type)
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

// Use generated database types
type AutomationSlot = Database["public"]["Tables"]["automation_slots"]["Row"];
type AutomationSlotInsert = Database["public"]["Tables"]["automation_slots"]["Insert"];
type AutomationSlotUpdate = Database["public"]["Tables"]["automation_slots"]["Update"];

/**
 * Custom error for slot operations
 */
export class SlotError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly details?: string
  ) {
    super(message);
    this.name = "SlotError";
  }
}

/**
 * Assign brief to automation slot
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @param trackerId - Brief UUID (kept as trackerId for backward compat)
 * @param slotType - Slot type ('daily' or 'weekly')
 * @returns Created automation slot
 * @throws {SlotError} If assignment fails or unique constraint violated
 *
 * @example
 * ```ts
 * const slot = await assignSlot(supabase, userId, briefId, 'daily');
 * console.log(slot.slot_type); // 'daily'
 * ```
 */
export async function assignSlot(
  supabase: SupabaseClient<Database>,
  userId: string,
  trackerId: string,
  slotType: "daily" | "weekly"
): Promise<AutomationSlot> {
  // Validate slot type
  if (slotType !== "daily" && slotType !== "weekly") {
    throw new SlotError(
      `Invalid slot type: ${slotType}. Must be 'daily' or 'weekly'.`
    );
  }

  // Check if brief already has a slot of this type
  const existingSlot = await getTrackerSlot(supabase, trackerId);
  if (existingSlot && existingSlot.slot_type === slotType) {
    throw new SlotError(
      `Brief already assigned to ${slotType} slot`,
      "23505" // PostgreSQL unique violation code
    );
  }

  // Remove existing slot if present (brief can only have one slot)
  if (existingSlot) {
    await removeSlot(supabase, existingSlot.id);
  }

  // Create new slot assignment
  const slotData: AutomationSlotInsert = {
    user_id: userId,
    brief_id: trackerId,
    slot_type: slotType,
    is_active: true,
  };

  const { data, error } = await supabase
    .from("automation_slots")
    .insert(slotData)
    .select()
    .single();

  if (error) {
    throw new SlotError(
      `Failed to assign slot: ${error.message}`,
      error.code,
      error.details
    );
  }

  if (!data) {
    throw new SlotError("No data returned after slot assignment");
  }

  return data;
}

/**
 * Remove tracker from automation slot
 *
 * @param supabase - Supabase client
 * @param slotId - Slot UUID
 * @returns true if deleted, false if not found
 * @throws {SlotError} If deletion fails
 *
 * @example
 * ```ts
 * const deleted = await removeSlot(supabase, slotId);
 * if (deleted) {
 *   console.log("Slot removed");
 * }
 * ```
 */
export async function removeSlot(
  supabase: SupabaseClient<Database>,
  slotId: string
): Promise<boolean> {
  const { error, count } = await supabase
    .from("automation_slots")
    .delete({ count: "exact" })
    .eq("id", slotId);

  if (error) {
    throw new SlotError(
      `Failed to remove slot: ${error.message}`,
      error.code,
      error.details
    );
  }

  return (count ?? 0) > 0;
}

/**
 * Get all automation slots for a user
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @param filters - Optional filters (isActive, slotType)
 * @returns Array of automation slots
 * @throws {SlotError} If query fails
 *
 * @example
 * ```ts
 * // Get all slots
 * const allSlots = await getUserSlots(supabase, userId);
 *
 * // Get only active daily slots
 * const activeDaily = await getUserSlots(supabase, userId, {
 *   isActive: true,
 *   slotType: 'daily'
 * });
 * ```
 */
export async function getUserSlots(
  supabase: SupabaseClient<Database>,
  userId: string,
  filters?: { isActive?: boolean; slotType?: "daily" | "weekly" }
): Promise<AutomationSlot[]> {
  let query = supabase
    .from("automation_slots")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  // Apply filters
  if (filters?.isActive !== undefined) {
    query = query.eq("is_active", filters.isActive);
  }

  if (filters?.slotType) {
    query = query.eq("slot_type", filters.slotType);
  }

  const { data, error } = await query;

  if (error) {
    throw new SlotError(
      `Failed to get user slots: ${error.message}`,
      error.code,
      error.details
    );
  }

  return data ?? [];
}

/**
 * Get automation slot for a specific brief
 *
 * @param supabase - Supabase client
 * @param trackerId - Brief UUID (kept as trackerId for backward compat)
 * @returns Automation slot if found, null otherwise
 * @throws {SlotError} If query fails
 *
 * @example
 * ```ts
 * const slot = await getTrackerSlot(supabase, briefId);
 * if (slot) {
 *   console.log(`Brief is on ${slot.slot_type} schedule`);
 * } else {
 *   console.log("Brief has no automation slot (manual only)");
 * }
 * ```
 */
export async function getTrackerSlot(
  supabase: SupabaseClient<Database>,
  trackerId: string
): Promise<AutomationSlot | null> {
  const { data, error } = await supabase
    .from("automation_slots")
    .select("*")
    .eq("brief_id", trackerId)
    .maybeSingle();

  if (error) {
    throw new SlotError(
      `Failed to get tracker slot: ${error.message}`,
      error.code,
      error.details
    );
  }

  return data;
}

/**
 * Count automation slots by type for a user
 *
 * Used for enforcing tier-based slot limits.
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @param slotType - Slot type to count ('daily' or 'weekly')
 * @returns Number of slots of the specified type
 * @throws {SlotError} If count fails
 *
 * @example
 * ```ts
 * const dailyCount = await countSlotsByType(supabase, userId, 'daily');
 * console.log(`User has ${dailyCount} daily slots`);
 * ```
 */
export async function countSlotsByType(
  supabase: SupabaseClient<Database>,
  userId: string,
  slotType: "daily" | "weekly"
): Promise<number> {
  const { count, error } = await supabase
    .from("automation_slots")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("slot_type", slotType);

  if (error) {
    throw new SlotError(
      `Failed to count slots: ${error.message}`,
      error.code,
      error.details
    );
  }

  return count ?? 0;
}

/**
 * Activate or deactivate an automation slot
 *
 * @param supabase - Supabase client
 * @param slotId - Slot UUID
 * @param isActive - New active state
 * @returns Updated automation slot
 * @throws {SlotError} If update fails or slot not found
 *
 * @example
 * ```ts
 * // Deactivate slot temporarily
 * const slot = await toggleSlot(supabase, slotId, false);
 * console.log(slot.is_active); // false
 *
 * // Reactivate later
 * await toggleSlot(supabase, slotId, true);
 * ```
 */
export async function toggleSlot(
  supabase: SupabaseClient<Database>,
  slotId: string,
  isActive: boolean
): Promise<AutomationSlot> {
  const update: AutomationSlotUpdate = {
    is_active: isActive,
  };

  const { data, error } = await supabase
    .from("automation_slots")
    .update(update)
    .eq("id", slotId)
    .select()
    .single();

  // PGRST116 = no rows matched
  if (error?.code === "PGRST116") {
    throw new SlotError("Automation slot not found", error.code);
  }

  if (error) {
    throw new SlotError(
      `Failed to toggle slot: ${error.message}`,
      error.code,
      error.details
    );
  }

  if (!data) {
    throw new SlotError("No data returned after slot update");
  }

  return data;
}
