/**
 * Q&A Cache Repository
 *
 * Manages `qa_cache` table for V2 pipeline.
 * Caches Q&A answers to avoid re-generating identical questions against the same run.
 *
 * Key Concepts:
 * - Cache key: (run_id, question_hash) — hash is a SHA-256 of normalized question text
 * - scope_type differentiates digest-level vs development-level questions
 * - scope_id is the development_id for development-scoped questions, null for digest-level
 * - answer column is JSONB (QAResponse shape)
 * - Uses type assertions since pipeline tables are not in generated Supabase types yet
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import { DatabaseError } from "./brief-config-repository";
import type { QaCacheRow } from "@/lib/ai/pipelines/brief/v2/types";

// TODO: Remove `as any` casts once Supabase types are regenerated with pipeline tables

/**
 * Insert a Q&A cache entry
 *
 * @param runId - Pipeline run UUID
 * @param scopeType - "digest" for digest-level Q&A, "development" for development-level
 * @param scopeId - Development ID for development-scoped Q&A, null for digest-level
 * @param questionHash - SHA-256 hash of the normalized question text
 * @param answer - Q&A response object (JSONB)
 * @returns Inserted Q&A cache row
 * @throws {DatabaseError} If insert fails
 *
 * @example
 * ```ts
 * const entry = await insertQACache(
 *   "run-uuid",
 *   "development",
 *   "dev-1",
 *   "a3f5c8...",
 *   { answer: "The Fed held rates at 5.25-5.5%...", citations: [...] },
 * );
 * ```
 */
export async function insertQACache(
  runId: string,
  scopeType: "digest" | "development",
  scopeId: string | null,
  questionHash: string,
  answer: Record<string, unknown>,
): Promise<QaCacheRow> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("qa_cache")
    .insert({
      run_id: runId,
      scope_type: scopeType,
      scope_id: scopeId,
      question_hash: questionHash,
      answer,
    })
    .select()
    .single();

  if (error) {
    throw new DatabaseError(
      `Failed to insert Q&A cache entry: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  if (!data) {
    throw new DatabaseError("No data returned after Q&A cache insert");
  }

  return data as QaCacheRow;
}

/**
 * Find a cached Q&A answer by run ID and question hash
 *
 * @param runId - Pipeline run UUID
 * @param questionHash - SHA-256 hash of the normalized question text
 * @returns QaCacheRow if cached, null otherwise
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const cached = await findCachedAnswer("run-uuid", "a3f5c8...");
 * if (cached) {
 *   return cached.answer; // Skip re-generation
 * }
 * ```
 */
export async function findCachedAnswer(
  runId: string,
  questionHash: string,
): Promise<QaCacheRow | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await (supabase as any)
    .from("qa_cache")
    .select("*")
    .eq("run_id", runId)
    .eq("question_hash", questionHash)
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find cached Q&A answer: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data as QaCacheRow | null;
}
