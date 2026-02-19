/**
 * Digest Repository
 *
 * Implements the repository pattern for digest data access with idempotency.
 *
 * Key Concepts:
 * - Upsert for idempotency: same tracker + date = update, not duplicate
 * - UNIQUE constraint on (tracker_id, run_date) enforces one digest per tracker per day
 * - Date normalization: run_date stored as YYYY-MM-DD (date, not timestamp)
 * - JSONB safe handling: content and sources stored as objects/arrays
 *
 * @see https://supabase.com/docs/reference/javascript/upsert
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/db/client";
import { DatabaseError } from "./tracker-repository";

/**
 * Digest row type from database
 */
export type Digest = Tables<"digests">;

/**
 * Digest insert type (for creating new digests)
 */
export type DigestInsert = TablesInsert<"digests">;

/**
 * Digest update type (for updating existing digests)
 */
export type DigestUpdate = TablesUpdate<"digests">;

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
 * Find a digest by tracker ID and date
 *
 * @param trackerId - Tracker UUID
 * @param runDate - Date (will be normalized to YYYY-MM-DD)
 * @returns Digest if found, null otherwise
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const digest = await findByTrackerAndDate(
 *   "tracker-id",
 *   new Date("2026-01-30")
 * );
 * if (digest) {
 *   console.log(digest.status); // "completed", "processing", "failed"
 *   console.log(digest.content); // JSONB object
 * }
 * ```
 */
export async function findByTrackerAndDate(
  trackerId: string,
  runDate: Date | string
): Promise<Digest | null> {
  const supabase = getSupabaseServerClient();
  const normalizedDate = normalizeDateToYYYYMMDD(runDate);

  const { data, error } = await supabase
    .from("digests")
    .select("*")
    .eq("tracker_id", trackerId)
    .eq("run_date", normalizedDate)
    .single();

  // PGRST116 = no rows match .single()
  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find digest by tracker and date: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Find a digest by ID
 *
 * @param id - Digest UUID
 * @returns Digest if found, null otherwise
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const digest = await findById("digest-uuid");
 * if (digest) {
 *   console.log(digest.content);
 * }
 * ```
 */
export async function findById(id: string): Promise<Digest | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("digests")
    .select("*")
    .eq("id", id)
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find digest by ID: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Find all digests for a tracker (ordered by run_date descending)
 *
 * @param trackerId - Tracker UUID
 * @param limit - Optional limit (default: no limit)
 * @returns Array of digests
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * // Get all digests for a tracker
 * const allDigests = await findByTracker("tracker-id");
 *
 * // Get most recent 10 digests
 * const recentDigests = await findByTracker("tracker-id", 10);
 * ```
 */
export async function findByTracker(
  trackerId: string,
  limit?: number
): Promise<Digest[]> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("digests")
    .select("*")
    .eq("tracker_id", trackerId)
    .order("run_date", { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to find digests by tracker: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Find digests by status
 *
 * @param status - Digest status ("pending", "processing", "completed", "failed")
 * @param limit - Optional limit
 * @returns Array of digests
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
): Promise<Digest[]> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("digests")
    .select("*")
    .eq("status", status)
    .order("created_at", { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to find digests by status: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Upsert a digest (insert or update based on tracker_id + run_date)
 *
 * This implements idempotency:
 * - If digest with same tracker_id + run_date exists → UPDATE
 * - Otherwise → INSERT
 *
 * The UNIQUE constraint on (tracker_id, run_date) makes this safe.
 *
 * @param digestData - Digest data to upsert
 * @returns Upserted digest
 * @throws {DatabaseError} If upsert fails
 *
 * @example
 * ```ts
 * // First call: INSERT
 * const digest1 = await upsert({
 *   tracker_id: "tracker-id",
 *   run_date: "2026-01-30",
 *   status: "processing",
 * });
 *
 * // Second call with same tracker + date: UPDATE
 * const digest2 = await upsert({
 *   tracker_id: "tracker-id",
 *   run_date: "2026-01-30",
 *   status: "completed",
 *   content: { stories: [...] },
 *   sources: [...],
 *   token_usage: 12500,
 * });
 *
 * // digest1.id === digest2.id (same record was updated)
 * ```
 */
export async function upsert(
  digestData: DigestInsert
): Promise<Digest> {
  const supabase = getSupabaseServerClient();

  // Normalize run_date
  const normalizedData: DigestInsert = {
    ...digestData,
    run_date: normalizeDateToYYYYMMDD(digestData.run_date),
  };

  const { data, error } = await supabase
    .from("digests")
    .upsert(normalizedData, {
      // Conflict on the unique constraint (tracker_id, run_date)
      onConflict: "tracker_id,run_date",
    })
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to upsert digest: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after digest upsert");
  }

  return data;
}

/**
 * Update a digest by ID
 *
 * Note: For most cases, use upsert() instead, which handles idempotency.
 * This method is useful when you have the ID and want to update specific fields.
 *
 * @param id - Digest UUID
 * @param updates - Partial digest data to update
 * @returns Updated digest, or null if not found
 * @throws {DatabaseError} If update fails
 *
 * @example
 * ```ts
 * const updated = await update("digest-id", {
 *   status: "failed",
 *   content: { error: "Rate limit exceeded" },
 * });
 * ```
 */
export async function update(
  id: string,
  updates: DigestUpdate
): Promise<Digest | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("digests")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to update digest: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Delete a digest (and all related shares via CASCADE)
 *
 * @param id - Digest UUID
 * @returns true if deleted, false if not found
 * @throws {DatabaseError} If deletion fails
 *
 * @example
 * ```ts
 * const deleted = await deleteDigest("digest-id");
 * ```
 */
export async function deleteDigest(id: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { error, count } = await supabase
    .from("digests")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    throw new DatabaseError(
      `Failed to delete digest: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return (count ?? 0) > 0;
}

/**
 * Update email_sent_at timestamp for a digest
 *
 * @param digestId - The digest ID
 * @returns Updated digest
 * @throws {DatabaseError} If update fails
 */
export async function updateEmailSentAt(digestId: string): Promise<Digest> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("digests")
    .update({
      email_sent_at: new Date().toISOString(),
    })
    .eq("id", digestId)
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to update digest email_sent_at: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data;
}

/**
 * Count digests (optionally by tracker or status)
 *
 * @param filters - Optional filters
 * @returns Total count
 * @throws {DatabaseError} If count fails
 *
 * @example
 * ```ts
 * const total = await count();
 * const trackerCount = await count({ trackerId: "tracker-id" });
 * const failedCount = await count({ status: "failed" });
 * ```
 */
export async function count(filters?: {
  trackerId?: string;
  status?: string;
}): Promise<number> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("digests")
    .select("id", { count: "exact", head: true });

  if (filters?.trackerId) {
    query = query.eq("tracker_id", filters.trackerId);
  }

  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  const { count: totalCount, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to count digests: ${error.message ?? "Unknown error"}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return totalCount ?? 0;
}

/**
 * Get count of completed digests (for landing page metrics)
 * @returns Total number of completed digests
 */
export async function getCompletedCount(): Promise<number> {
  return count({ status: "completed" });
}
