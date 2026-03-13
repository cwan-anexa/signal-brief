/**
 * Digest Repository
 *
 * Implements the repository pattern for brief delivery data access with idempotency.
 *
 * Key Concepts:
 * - Upsert for idempotency: same brief + date = update, not duplicate
 * - UNIQUE constraint on (brief_id, run_date) enforces one delivery per brief per day
 * - Date normalization: run_date stored as YYYY-MM-DD (date, not timestamp)
 * - JSONB safe handling: content and sources stored as objects/arrays
 *
 * @see https://supabase.com/docs/reference/javascript/upsert
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/db/client";
import { DatabaseError } from "./tracker-repository";

/**
 * BriefDelivery row type from database
 */
export type BriefDelivery = Tables<"brief_deliveries">;

/**
 * BriefDelivery insert type (for creating new brief deliveries)
 */
export type BriefDeliveryInsert = TablesInsert<"brief_deliveries">;

/**
 * BriefDelivery update type (for updating existing brief deliveries)
 */
export type BriefDeliveryUpdate = TablesUpdate<"brief_deliveries">;

/**
 * Normalize a Date to YYYY-MM-DD format for run_date storage
 *
 * @param date - Date to normalize (Date object or ISO string)
 * @returns Date string in YYYY-MM-DD format
 *
 * @example
 * ```ts
 * normalizeDateToYYYYMMDD(new Date("2026-01-30T12:34:56Z")) // "2026-01-30"
 * normalizeDateToYYYYMMDD("2026-01-30") // "2026-01-30"
 * ```
 */
export function normalizeDateToYYYYMMDD(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().split("T")[0]; // "YYYY-MM-DD"
}

/**
 * Find a brief delivery by brief ID and date
 *
 * @param briefId - Brief UUID
 * @param runDate - Date (will be normalized to YYYY-MM-DD)
 * @returns BriefDelivery if found, null otherwise
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const delivery = await findByBriefAndDate(
 *   "brief-id",
 *   new Date("2026-01-30")
 * );
 * if (delivery) {
 *   console.log(delivery.status); // "completed", "processing", "failed"
 *   console.log(delivery.content); // JSONB object
 * }
 * ```
 */
export async function findByBriefAndDate(
  briefId: string,
  runDate: Date | string
): Promise<BriefDelivery | null> {
  const supabase = getSupabaseServerClient();
  const normalizedDate = normalizeDateToYYYYMMDD(runDate);

  const { data, error } = await supabase
    .from("brief_deliveries")
    .select("*")
    .eq("brief_id", briefId)
    .eq("run_date", normalizedDate)
    .single();

  // PGRST116 = no rows match .single()
  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find brief delivery by brief and date: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Find a brief delivery by ID
 *
 * @param id - BriefDelivery UUID
 * @returns BriefDelivery if found, null otherwise
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const delivery = await findById("delivery-uuid");
 * if (delivery) {
 *   console.log(delivery.content);
 * }
 * ```
 */
export async function findById(id: string): Promise<BriefDelivery | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("brief_deliveries")
    .select("*")
    .eq("id", id)
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find brief delivery by ID: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Find all brief deliveries for a brief (ordered by run_date descending)
 *
 * @param briefId - Brief UUID
 * @param limit - Optional limit (default: no limit)
 * @returns Array of brief deliveries
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * // Get all deliveries for a brief
 * const allDeliveries = await findByBrief("brief-id");
 *
 * // Get most recent 10 deliveries
 * const recentDeliveries = await findByBrief("brief-id", 10);
 * ```
 */
export async function findByBrief(
  briefId: string,
  limit?: number
): Promise<BriefDelivery[]> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("brief_deliveries")
    .select("*")
    .eq("brief_id", briefId)
    .order("run_date", { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to find brief deliveries by brief: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Find brief deliveries by status
 *
 * @param status - BriefDelivery status ("pending", "processing", "completed", "failed")
 * @param limit - Optional limit
 * @returns Array of brief deliveries
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const pending = await findByStatus("pending");
 * const failed = await findByStatus("failed", 5);
 * ```
 */
export async function findByStatus(
  status: string,
  limit?: number
): Promise<BriefDelivery[]> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("brief_deliveries")
    .select("*")
    .eq("status", status)
    .order("created_at", { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to find brief deliveries by status: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Upsert a brief delivery (insert or update based on brief_id + run_date)
 *
 * This implements idempotency:
 * - If delivery with same brief_id + run_date exists → UPDATE
 * - Otherwise → INSERT
 *
 * The UNIQUE constraint on (brief_id, run_date) makes this safe.
 *
 * @param deliveryData - BriefDelivery data to upsert
 * @returns Upserted brief delivery
 * @throws {DatabaseError} If upsert fails
 *
 * @example
 * ```ts
 * // First call: INSERT
 * const delivery1 = await upsert({
 *   brief_id: "brief-id",
 *   run_date: "2026-01-30",
 *   status: "processing",
 * });
 *
 * // Second call with same brief + date: UPDATE
 * const delivery2 = await upsert({
 *   brief_id: "brief-id",
 *   run_date: "2026-01-30",
 *   status: "completed",
 *   content: { signals: [...] },
 *   sources: [...],
 *   token_usage: 12500,
 * });
 *
 * // delivery1.id === delivery2.id (same record was updated)
 * ```
 */
export async function upsert(
  deliveryData: BriefDeliveryInsert
): Promise<BriefDelivery> {
  const supabase = getSupabaseServerClient();

  // Normalize run_date
  const normalizedData: BriefDeliveryInsert = {
    ...deliveryData,
    run_date: normalizeDateToYYYYMMDD(deliveryData.run_date),
  };

  const { data, error } = await supabase
    .from("brief_deliveries")
    .upsert(normalizedData, {
      // Conflict on the unique constraint (brief_id, run_date)
      onConflict: "brief_id,run_date",
    })
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to upsert brief delivery: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after brief delivery upsert");
  }

  return data;
}

/**
 * Update a brief delivery by ID
 *
 * Note: For most cases, use upsert() instead, which handles idempotency.
 * This method is useful when you have the ID and want to update specific fields.
 *
 * @param id - BriefDelivery UUID
 * @param updates - Partial brief delivery data to update
 * @returns Updated brief delivery, or null if not found
 * @throws {DatabaseError} If update fails
 *
 * @example
 * ```ts
 * const updated = await update("delivery-id", {
 *   status: "failed",
 *   content: { error: "Rate limit exceeded" },
 * });
 * ```
 */
export async function update(
  id: string,
  updates: BriefDeliveryUpdate
): Promise<BriefDelivery | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("brief_deliveries")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to update brief delivery: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Delete a brief delivery (and all related shares via CASCADE)
 *
 * @param id - BriefDelivery UUID
 * @returns true if deleted, false if not found
 * @throws {DatabaseError} If deletion fails
 *
 * @example
 * ```ts
 * const deleted = await deleteBriefDelivery("delivery-id");
 * ```
 */
export async function deleteBriefDelivery(id: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { error, count } = await supabase
    .from("brief_deliveries")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    throw new DatabaseError(
      `Failed to delete brief delivery: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return (count ?? 0) > 0;
}

/**
 * Update email_sent_at timestamp for a brief delivery
 *
 * @param deliveryId - The brief delivery ID
 * @returns Updated brief delivery
 * @throws {DatabaseError} If update fails
 */
export async function updateEmailSentAt(deliveryId: string): Promise<BriefDelivery> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("brief_deliveries")
    .update({
      email_sent_at: new Date().toISOString(),
    })
    .eq("id", deliveryId)
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to update brief delivery email_sent_at: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Count brief deliveries (optionally by brief or status)
 *
 * @param filters - Optional filters
 * @returns Total count
 * @throws {DatabaseError} If count fails
 *
 * @example
 * ```ts
 * const total = await count();
 * const briefCount = await count({ briefId: "brief-id" });
 * const failedCount = await count({ status: "failed" });
 * ```
 */
export async function count(filters?: {
  briefId?: string;
  status?: string;
}): Promise<number> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("brief_deliveries")
    .select("id", { count: "exact", head: true });

  if (filters?.briefId) {
    query = query.eq("brief_id", filters.briefId);
  }

  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  const { count: totalCount, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to count brief deliveries: ${error.message ?? "Unknown error"}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return totalCount ?? 0;
}

/**
 * Find completed brief deliveries for multiple briefs on a given date.
 * Batch alternative to calling findByBriefAndDate N times.
 */
export async function findCompletedByBriefIdsAndDate(
  briefIds: string[],
  runDate: Date | string
): Promise<BriefDelivery[]> {
  if (briefIds.length === 0) return [];

  const supabase = getSupabaseServerClient();
  const normalizedDate = normalizeDateToYYYYMMDD(runDate);

  const { data, error } = await supabase
    .from("brief_deliveries")
    .select("*")
    .in("brief_id", briefIds)
    .eq("run_date", normalizedDate)
    .eq("status", "completed");

  if (error) {
    throw new DatabaseError(
      `Failed to batch find brief deliveries: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

// ---------------------------------------------------------------------------
// Backward-compatibility re-exports and aliases
// ---------------------------------------------------------------------------

/** @deprecated Use BriefDelivery instead */
export type Digest = BriefDelivery;

/** @deprecated Use BriefDeliveryInsert instead */
export type DigestInsert = BriefDeliveryInsert;

/** @deprecated Use BriefDeliveryUpdate instead */
export type DigestUpdate = BriefDeliveryUpdate;

/** @deprecated Use deleteBriefDelivery instead */
export { deleteBriefDelivery as deleteDigest };

/** @deprecated Use findByBriefAndDate instead */
export { findByBriefAndDate as findByTrackerAndDate };

/** @deprecated Use findByBrief instead */
export { findByBrief as findByTracker };
