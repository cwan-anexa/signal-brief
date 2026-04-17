/**
 * Pipeline Repository
 *
 * Manages `pipeline_runs` table for V2 pipeline orchestration.
 * Each run represents one execution of the pipeline for a brief on a given date.
 *
 * Key Concepts:
 * - Idempotent via upsert on (brief_id, run_date) unique constraint
 * - Status transitions: pending → evidence_ready → core_ready → brief_ready | error
 * - Uses type assertions since pipeline tables are not in generated Supabase types yet
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import { DatabaseError } from "./brief-config-repository";
import type {
  PipelineRunRow,
  PipelineStatus,
} from "@/lib/ai/pipelines/brief/v2/types";

// TODO: Remove `as any` casts once Supabase types are regenerated with pipeline tables

/**
 * Find or create a pipeline run for a brief + date (idempotent)
 *
 * Uses SELECT-first pattern to avoid resetting status on conflict.
 * If a run already exists (any status), it is returned as-is.
 * Only inserts when no run exists for the given brief + date.
 *
 * @param briefId - Brief UUID
 * @param runDate - Date in YYYY-MM-DD format
 * @returns Existing or newly created pipeline run
 * @throws {DatabaseError} If select or insert fails
 *
 * @example
 * ```ts
 * const run = await findOrCreateRun("brief-uuid", "2026-03-17");
 * console.log(run.status); // preserves existing status, or "pending" if new
 * ```
 */
export async function findOrCreateRun(
  briefId: string,
  runDate: string,
): Promise<PipelineRunRow> {
  // SELECT first — avoids resetting status on conflict
  const existing = await findRunByBriefAndDate(briefId, runDate);
  if (existing) {
    return existing;
  }

  // No existing run — insert a fresh one
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("pipeline_runs")
    .insert({ brief_id: briefId, run_date: runDate, status: "pending" })
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to create pipeline run: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after pipeline run insert");
  }

  return data as PipelineRunRow;
}

/**
 * Update pipeline run status
 *
 * @param runId - Pipeline run UUID
 * @param status - New status
 * @param errorMessage - Optional error message (set when status is "error")
 * @returns Updated pipeline run
 * @throws {DatabaseError} If update fails
 *
 * @example
 * ```ts
 * const run = await updateRunStatus("run-uuid", "evidence_ready");
 * const failed = await updateRunStatus("run-uuid", "error", "Rate limit exceeded");
 * ```
 */
export async function updateRunStatus(
  runId: string,
  status: PipelineStatus,
  errorMessage?: string,
): Promise<PipelineRunRow> {
  const supabase = getSupabaseServerClient();

  const updates: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
  };

  if (errorMessage !== undefined) {
    updates.error_message = errorMessage;
  }

  const { data, error } = await (supabase as any)
    .from("pipeline_runs")
    .update(updates)
    .eq("id", runId)
    .select()
    .single();

  if (error?.code === "PGRST116") {
    throw new DatabaseError(`Pipeline run not found: ${runId}`);
  }

  if (error) {
    throw new DatabaseError(
      `Failed to update pipeline run status: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data as PipelineRunRow;
}

/**
 * Find a pipeline run by ID
 *
 * @param runId - Pipeline run UUID
 * @returns PipelineRunRow if found, null otherwise
 * @throws {DatabaseError} If query fails
 */
export async function findRunById(
  runId: string,
): Promise<PipelineRunRow | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("pipeline_runs")
    .select("*")
    .eq("id", runId)
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find pipeline run by ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data as PipelineRunRow | null;
}

/**
 * Find a pipeline run by brief ID and date
 *
 * @param briefId - Brief UUID
 * @param runDate - Date in YYYY-MM-DD format
 * @returns PipelineRunRow if found, null otherwise
 * @throws {DatabaseError} If query fails
 */
export async function findRunByBriefAndDate(
  briefId: string,
  runDate: string,
): Promise<PipelineRunRow | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("pipeline_runs")
    .select("*")
    .eq("brief_id", briefId)
    .eq("run_date", runDate)
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find pipeline run by brief and date: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data as PipelineRunRow | null;
}
