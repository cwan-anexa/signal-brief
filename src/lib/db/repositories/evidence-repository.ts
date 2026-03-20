/**
 * Evidence Repository
 *
 * Manages `evidence_sources` and `evidence_facts` tables for V2 pipeline.
 * Sources are URLs/articles fetched during the evidence stage.
 * Facts are atomic claims extracted from sources, optionally enriched with embeddings.
 *
 * Key Concepts:
 * - Bulk inserts for performance (pass arrays to .insert())
 * - Embeddings updated separately after generation (batch updates)
 * - Uses type assertions since pipeline tables are not in generated Supabase types yet
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import { DatabaseError } from "./brief-config-repository";
import type {
  EvidenceSourceRow,
  EvidenceFactRow,
} from "@/lib/ai/pipelines/brief/v2/types";

// TODO: Remove `as any` casts once Supabase types are regenerated with pipeline tables

/** Embedding batch size to avoid excessively large single queries */
const EMBEDDING_BATCH_SIZE = 50;

/**
 * Bulk insert sources for a pipeline run
 *
 * @param runId - Pipeline run UUID
 * @param sources - Array of source records to insert
 * @returns Inserted source rows
 * @throws {DatabaseError} If insert fails
 */
export async function insertSources(
  runId: string,
  sources: Array<{
    source_id: string;
    url: string;
    title: string | null;
    publisher: string | null;
    published_at: string | null;
  }>,
): Promise<EvidenceSourceRow[]> {
  if (sources.length === 0) return [];

  const supabase = getSupabaseServerClient();

  const rows = sources.map((s) => ({ ...s, run_id: runId }));

  const { data, error } = await (supabase as any)
    .from("evidence_sources")
    .insert(rows)
    .select();

  if (error) {
    throw new DatabaseError(
      `Failed to insert evidence sources: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (data ?? []) as EvidenceSourceRow[];
}

/**
 * Bulk insert facts for a pipeline run
 *
 * @param runId - Pipeline run UUID
 * @param facts - Array of fact records to insert
 * @returns Inserted fact rows
 * @throws {DatabaseError} If insert fails
 */
export async function insertFacts(
  runId: string,
  facts: Array<{
    fact_id: string;
    text: string;
    source_ids: string[];
    entities: string[];
    tags: string[];
    event_date: string | null;
    numbers: string[] | null;
    confidence: "high" | "medium" | "low";
  }>,
): Promise<EvidenceFactRow[]> {
  if (facts.length === 0) return [];

  const supabase = getSupabaseServerClient();

  const rows = facts.map((f) => ({ ...f, run_id: runId }));

  const { data, error } = await (supabase as any)
    .from("evidence_facts")
    .insert(rows)
    .select();

  if (error) {
    throw new DatabaseError(
      `Failed to insert evidence facts: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (data ?? []) as EvidenceFactRow[];
}

/**
 * Update embeddings for facts (bulk update, processed in batches)
 *
 * @param updates - Array of { id, embedding } pairs
 * @throws {DatabaseError} If any batch update fails
 *
 * @example
 * ```ts
 * await updateFactEmbeddings([
 *   { id: "fact-uuid-1", embedding: [0.1, 0.2, ...] },
 *   { id: "fact-uuid-2", embedding: [0.3, 0.4, ...] },
 * ]);
 * ```
 */
export async function updateFactEmbeddings(
  updates: Array<{ id: string; embedding: number[] }>,
): Promise<void> {
  if (updates.length === 0) return;

  const supabase = getSupabaseServerClient();

  // Process in batches of 50, sequentially within each batch
  // Avoids N+1 concurrent connections; each batch is an ordered sequence of awaits
  for (let i = 0; i < updates.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = updates.slice(i, i + EMBEDDING_BATCH_SIZE);

    for (const { id, embedding } of batch) {
      const { error } = await (supabase as any)
        .from("evidence_facts")
        .update({ embedding })
        .eq("id", id);

      if (error) {
        throw new DatabaseError(
          `Failed to update embedding for fact ${id}: ${error.message}`,
          error.code,
          error.details,
          error.hint,
        );
      }
    }
  }
}

/**
 * Get all facts for a pipeline run
 *
 * @param runId - Pipeline run UUID
 * @returns Array of evidence fact rows
 * @throws {DatabaseError} If query fails
 */
export async function findFactsByRunId(
  runId: string,
): Promise<EvidenceFactRow[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("evidence_facts")
    .select("*")
    .eq("run_id", runId);

  if (error) {
    throw new DatabaseError(
      `Failed to find facts by run ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (data ?? []) as EvidenceFactRow[];
}

/**
 * Get facts without embeddings for a pipeline run
 *
 * @param runId - Pipeline run UUID
 * @returns Array of fact rows where embedding IS NULL
 * @throws {DatabaseError} If query fails
 */
export async function findFactsWithoutEmbeddings(
  runId: string,
): Promise<EvidenceFactRow[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("evidence_facts")
    .select("*")
    .eq("run_id", runId)
    .is("embedding", null);

  if (error) {
    throw new DatabaseError(
      `Failed to find facts without embeddings: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (data ?? []) as EvidenceFactRow[];
}

/**
 * Get all sources for a pipeline run
 *
 * @param runId - Pipeline run UUID
 * @returns Array of evidence source rows
 * @throws {DatabaseError} If query fails
 */
export async function findSourcesByRunId(
  runId: string,
): Promise<EvidenceSourceRow[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("evidence_sources")
    .select("*")
    .eq("run_id", runId);

  if (error) {
    throw new DatabaseError(
      `Failed to find sources by run ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (data ?? []) as EvidenceSourceRow[];
}

/**
 * Get sources by source IDs for a pipeline run
 *
 * @param runId - Pipeline run UUID
 * @param sourceIds - Array of source_id values (not primary key IDs)
 * @returns Matching source rows
 * @throws {DatabaseError} If query fails
 */
export async function findSourcesByIds(
  runId: string,
  sourceIds: string[],
): Promise<EvidenceSourceRow[]> {
  if (sourceIds.length === 0) return [];

  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("evidence_sources")
    .select("*")
    .eq("run_id", runId)
    .in("source_id", sourceIds);

  if (error) {
    throw new DatabaseError(
      `Failed to find sources by IDs: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (data ?? []) as EvidenceSourceRow[];
}
