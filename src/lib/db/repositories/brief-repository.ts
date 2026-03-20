/**
 * Brief Repository
 *
 * Implements the repository pattern for brief data access with idempotency.
 *
 * Key Concepts:
 * - Upsert for idempotency: same brief config + date = update, not duplicate
 * - UNIQUE constraint on (brief_id, run_date) enforces one delivery per brief config per day
 * - Date normalization: run_date stored as YYYY-MM-DD (date, not timestamp)
 * - JSONB safe handling: content and sources stored as objects/arrays
 *
 * @see https://supabase.com/docs/reference/javascript/upsert
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/db/client";
import { DatabaseError } from "./brief-config-repository";

/**
 * Brief row type from database
 */
export type Brief = Tables<"brief_deliveries">;

/**
 * Brief insert type (for creating new briefs)
 */
export type BriefInsert = TablesInsert<"brief_deliveries">;

/**
 * Brief update type (for updating existing briefs)
 */
export type BriefUpdate = TablesUpdate<"brief_deliveries">;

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
 * Find a brief by brief config ID and date
 *
 * @param briefId - Brief config UUID
 * @param runDate - Date (will be normalized to YYYY-MM-DD)
 * @returns Brief if found, null otherwise
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const brief = await findByBriefAndDate(
 *   "brief-config-id",
 *   new Date("2026-01-30")
 * );
 * if (brief) {
 *   console.log(brief.status); // "completed", "processing", "failed"
 *   console.log(brief.content); // JSONB object
 * }
 * ```
 */
export async function findByBriefAndDate(
  briefId: string,
  runDate: Date | string,
): Promise<Brief | null> {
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
      `Failed to find brief by brief config and date: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Find a brief by ID
 *
 * @param id - Brief UUID
 * @returns Brief if found, null otherwise
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const brief = await findById("brief-uuid");
 * if (brief) {
 *   console.log(brief.content);
 * }
 * ```
 */
export async function findById(id: string): Promise<Brief | null> {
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
      `Failed to find brief by ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Find all briefs for a brief config (ordered by run_date descending)
 *
 * @param briefId - Brief config UUID
 * @param limit - Optional limit (default: no limit)
 * @returns Array of briefs
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * // Get all briefs for a brief config
 * const allBriefs = await findByBrief("brief-config-id");
 *
 * // Get most recent 10 briefs
 * const recentBriefs = await findByBrief("brief-config-id", 10);
 * ```
 */
export async function findByBrief(
  briefId: string,
  limit?: number,
): Promise<Brief[]> {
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
      `Failed to find briefs by brief config: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data ?? [];
}

/**
 * Find briefs by status
 *
 * @param status - Brief status ("pending", "processing", "completed", "failed")
 * @param limit - Optional limit
 * @returns Array of briefs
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
  limit?: number,
): Promise<Brief[]> {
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
      `Failed to find briefs by status: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data ?? [];
}

/**
 * Upsert a brief (insert or update based on brief_id + run_date)
 *
 * This implements idempotency:
 * - If brief with same brief_id + run_date exists → UPDATE
 * - Otherwise → INSERT
 *
 * The UNIQUE constraint on (brief_id, run_date) makes this safe.
 *
 * @param briefData - Brief data to upsert
 * @returns Upserted brief
 * @throws {DatabaseError} If upsert fails
 *
 * @example
 * ```ts
 * // First call: INSERT
 * const brief1 = await upsert({
 *   brief_id: "brief-config-id",
 *   run_date: "2026-01-30",
 *   status: "processing",
 * });
 *
 * // Second call with same brief config + date: UPDATE
 * const brief2 = await upsert({
 *   brief_id: "brief-config-id",
 *   run_date: "2026-01-30",
 *   status: "completed",
 *   content: { signals: [...] },
 *   sources: [...],
 *   token_usage: 12500,
 * });
 *
 * // brief1.id === brief2.id (same record was updated)
 * ```
 */
export async function upsert(briefData: BriefInsert): Promise<Brief> {
  const supabase = getSupabaseServerClient();

  // Normalize run_date
  const normalizedData: BriefInsert = {
    ...briefData,
    run_date: normalizeDateToYYYYMMDD(briefData.run_date),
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
      `Failed to upsert brief: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after brief upsert");
  }

  return data;
}

/**
 * Update a brief by ID
 *
 * Note: For most cases, use upsert() instead, which handles idempotency.
 * This method is useful when you have the ID and want to update specific fields.
 *
 * @param id - Brief UUID
 * @param updates - Partial brief data to update
 * @returns Updated brief, or null if not found
 * @throws {DatabaseError} If update fails
 *
 * @example
 * ```ts
 * const updated = await update("brief-id", {
 *   status: "failed",
 *   content: { error: "Rate limit exceeded" },
 * });
 * ```
 */
export async function update(
  id: string,
  updates: BriefUpdate,
): Promise<Brief | null> {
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
      `Failed to update brief: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Delete a brief (and all related shares via CASCADE)
 *
 * @param id - Brief UUID
 * @returns true if deleted, false if not found
 * @throws {DatabaseError} If deletion fails
 *
 * @example
 * ```ts
 * const deleted = await deleteBrief("brief-id");
 * ```
 */
export async function deleteBrief(id: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { error, count } = await supabase
    .from("brief_deliveries")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    throw new DatabaseError(
      `Failed to delete brief: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (count ?? 0) > 0;
}

/**
 * Update email_sent_at timestamp for a brief
 *
 * @param briefId - The brief ID
 * @returns Updated brief
 * @throws {DatabaseError} If update fails
 */
export async function updateEmailSentAt(briefId: string): Promise<Brief> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("brief_deliveries")
    .update({
      email_sent_at: new Date().toISOString(),
    })
    .eq("id", briefId)
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to update brief email_sent_at: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Count briefs (optionally by brief config or status)
 *
 * @param filters - Optional filters
 * @returns Total count
 * @throws {DatabaseError} If count fails
 *
 * @example
 * ```ts
 * const total = await count();
 * const briefConfigCount = await count({ briefId: "brief-config-id" });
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
      `Failed to count briefs: ${error.message ?? "Unknown error"}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return totalCount ?? 0;
}

/**
 * Find completed briefs for multiple brief configs on a given date.
 * Batch alternative to calling findByBriefAndDate N times.
 */
export async function findCompletedByBriefIdsAndDate(
  briefIds: string[],
  runDate: Date | string,
): Promise<Brief[]> {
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
      `Failed to batch find briefs: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data ?? [];
}
