/**
 * Development Core Repository
 *
 * Manages `developments_core` table for V2 pipeline.
 * Development cores are the clustered, de-duplicated story groupings
 * produced by the B1 stage (before personalization enrichment).
 *
 * Key Concepts:
 * - Bulk insert for all developments in a run
 * - Keyed by (run_id, development_id) — development_id is a pipeline-assigned string ID
 * - Uses type assertions since pipeline tables are not in generated Supabase types yet
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import { DatabaseError } from "./brief-config-repository";
import type { DevelopmentsCoreRow } from "@/lib/ai/pipelines/brief/v2/types";

// TODO: Remove `as any` casts once Supabase types are regenerated with pipeline tables

/**
 * Bulk insert development cores for a pipeline run
 *
 * @param runId - Pipeline run UUID
 * @param developments - Array of development core records
 * @returns Inserted development core rows
 * @throws {DatabaseError} If insert fails
 */
export async function insertDevelopments(
  runId: string,
  developments: Array<{
    development_id: string;
    headline_neutral: string;
    preview_bullets: string[];
    evidence_fact_ids: string[];
    source_ids: string[];
    source_count: number;
  }>,
): Promise<DevelopmentsCoreRow[]> {
  if (developments.length === 0) return [];

  const supabase = getSupabaseServerClient();

  const rows = developments.map((d) => ({ ...d, run_id: runId }));

  const { data, error } = await (supabase as any)
    .from("developments_core")
    .insert(rows)
    .select();

  if (error) {
    throw new DatabaseError(
      `Failed to insert development cores: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (data ?? []) as DevelopmentsCoreRow[];
}

/**
 * Find all development cores for a pipeline run
 *
 * @param runId - Pipeline run UUID
 * @returns Array of development core rows
 * @throws {DatabaseError} If query fails
 */
export async function findByRunId(
  runId: string,
): Promise<DevelopmentsCoreRow[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("developments_core")
    .select("*")
    .eq("run_id", runId);

  if (error) {
    throw new DatabaseError(
      `Failed to find development cores by run ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (data ?? []) as DevelopmentsCoreRow[];
}

/**
 * Find a specific development core by run ID and development ID
 *
 * @param runId - Pipeline run UUID
 * @param developmentId - Pipeline-assigned development ID string
 * @returns DevelopmentsCoreRow if found, null otherwise
 * @throws {DatabaseError} If query fails
 */
export async function findByDevelopmentId(
  runId: string,
  developmentId: string,
): Promise<DevelopmentsCoreRow | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("developments_core")
    .select("*")
    .eq("run_id", runId)
    .eq("development_id", developmentId)
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find development core by development ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data as DevelopmentsCoreRow | null;
}
