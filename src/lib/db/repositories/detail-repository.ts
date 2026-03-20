/**
 * Detail Repository
 *
 * Manages `development_details` table for V2 pipeline.
 * Development details are the on-demand deep-dive expansions generated when a user
 * clicks into a specific development. Stored as a cache to avoid re-generating.
 *
 * Key Concepts:
 * - Cached by (run_id, development_id) — UNIQUE constraint prevents duplicates
 * - Upsert pattern: re-requesting detail overwrites previous generation
 * - detail column is JSONB (DevelopmentDetailOutput shape)
 * - Uses type assertions since pipeline tables are not in generated Supabase types yet
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import { DatabaseError } from "./brief-config-repository";
import type { DevelopmentDetailRow } from "@/lib/ai/pipelines/brief/v2/types";

// TODO: Remove `as any` casts once Supabase types are regenerated with pipeline tables

/**
 * Insert or update a development detail (cached)
 *
 * @param runId - Pipeline run UUID
 * @param developmentId - Pipeline-assigned development ID string
 * @param detail - Detail output object (JSONB)
 * @returns Upserted development detail row
 * @throws {DatabaseError} If upsert fails
 *
 * @example
 * ```ts
 * const detail = await upsertDetail(
 *   "run-uuid",
 *   "dev-1",
 *   { fullAnalysis: "...", keyPlayers: [...], timeline: [...] },
 * );
 * ```
 */
export async function upsertDetail(
  runId: string,
  developmentId: string,
  detail: Record<string, unknown>,
): Promise<DevelopmentDetailRow> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("development_details")
    .upsert(
      { run_id: runId, development_id: developmentId, detail },
      { onConflict: "run_id,development_id" },
    )
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to upsert development detail: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after development detail upsert");
  }

  return data as DevelopmentDetailRow;
}

/**
 * Find a cached development detail
 *
 * @param runId - Pipeline run UUID
 * @param developmentId - Pipeline-assigned development ID string
 * @returns DevelopmentDetailRow if cached, null otherwise
 * @throws {DatabaseError} If query fails
 */
export async function findDetail(
  runId: string,
  developmentId: string,
): Promise<DevelopmentDetailRow | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("development_details")
    .select("*")
    .eq("run_id", runId)
    .eq("development_id", developmentId)
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find development detail: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data as DevelopmentDetailRow | null;
}
