/**
 * Digest Output Repository
 *
 * Manages `digest_outputs` table for V2 pipeline.
 * One digest output per pipeline run — stores the final assembled digest
 * including the executive summary and all development cards.
 *
 * Key Concepts:
 * - One-to-one with pipeline_run (enforced by UNIQUE constraint on run_id)
 * - Upsert pattern: re-running the pipeline overwrites the previous output
 * - JSONB columns: executive_summary and development_cards stored as JSON objects/arrays
 * - Uses type assertions since pipeline tables are not in generated Supabase types yet
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import { DatabaseError } from "./tracker-repository";
import type { DigestOutputRow } from "@/lib/ai/pipelines/brief/v2/types";

// TODO: Remove `as any` casts once Supabase types are regenerated with pipeline tables

/**
 * Insert or update digest output for a run (one per run)
 *
 * Idempotent: re-running the digest stage updates the existing row.
 *
 * @param runId - Pipeline run UUID
 * @param executiveSummary - Executive summary object (JSONB)
 * @param developmentCards - Array of development card objects (JSONB)
 * @returns Upserted digest output row
 * @throws {DatabaseError} If upsert fails
 *
 * @example
 * ```ts
 * const output = await upsertDigestOutput(
 *   "run-uuid",
 *   { headline: "Markets rally on Fed signals", themes: ["finance"] },
 *   [{ developmentId: "dev-1", headline: "Fed holds rates", tier: "high" }],
 * );
 * ```
 */
export async function upsertDigestOutput(
  runId: string,
  executiveSummary: Record<string, unknown>,
  developmentCards: Record<string, unknown>[],
): Promise<DigestOutputRow> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("digest_outputs")
    .upsert(
      {
        run_id: runId,
        executive_summary: executiveSummary,
        development_cards: developmentCards,
      },
      { onConflict: "run_id" },
    )
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to upsert digest output: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after digest output upsert");
  }

  return data as DigestOutputRow;
}

/**
 * Find digest output by pipeline run ID
 *
 * @param runId - Pipeline run UUID
 * @returns DigestOutputRow if found, null otherwise
 * @throws {DatabaseError} If query fails
 */
export async function findByRunId(
  runId: string,
): Promise<DigestOutputRow | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("digest_outputs")
    .select("*")
    .eq("run_id", runId)
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find digest output by run ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data as DigestOutputRow | null;
}
