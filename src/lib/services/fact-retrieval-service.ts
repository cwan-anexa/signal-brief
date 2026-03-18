/**
 * Fact Retrieval Service
 *
 * Hybrid vector + keyword retrieval for Q&A.
 * Uses the retrieve_relevant_facts SQL function with:
 * - 0.5 vector similarity + 0.3 keyword match + 0.2 development membership (when scoped)
 * - 0.7 vector similarity + 0.3 keyword match (digest-scoped, no development)
 */

import { embed } from "@/lib/ai/provider/openai-embeddings";
import { getSupabaseServerClient } from "@/lib/db/client";
import { createLogger } from "@/lib/logging/logger";

export interface RetrievedFact {
  id: string;
  factId: string;
  text: string;
  sourceIds: string[];
  entities: string[];
  tags: string[];
  confidence: string;
  score: number;
}

export interface RetrievalOptions {
  developmentId?: string;
  limit?: number;
}

/**
 * Retrieve relevant facts for a query using hybrid scoring.
 *
 * @param runId - Pipeline run ID
 * @param query - User's question text
 * @param options - Optional development scope and limit
 * @param requestId - For logging
 */
export async function retrieveRelevantFacts(
  runId: string,
  query: string,
  options?: RetrievalOptions,
  requestId?: string,
): Promise<RetrievedFact[]> {
  const log = createLogger({
    requestId: requestId ?? "fact-retrieval",
    method: "POST",
    path: "/services/fact-retrieval",
  });

  const startTime = Date.now();

  // 1. Embed the query
  const queryEmbedding = await embed(query);

  // 2. Extract keywords (simple tokenizer)
  const keywords = extractKeywords(query);

  // 3. Call SQL function via RPC
  const supabase = getSupabaseServerClient();
  const { data, error } = await (supabase as any).rpc(
    "retrieve_relevant_facts",
    {
      p_run_id: runId,
      p_query_embedding: JSON.stringify(queryEmbedding),
      p_entity_filter: keywords.entities,
      p_tag_filter: keywords.tags,
      p_development_id: options?.developmentId ?? null,
      p_limit: options?.limit ?? 20,
    },
  );

  if (error) {
    log.error(error, { runId }, "fact_retrieval_failed");
    throw new Error(`Fact retrieval failed: ${error.message}`);
  }

  // Parse the JSON result
  const facts: RetrievedFact[] = (data ?? []).map((row: any) => ({
    id: row.id,
    factId: row.fact_id,
    text: row.text,
    sourceIds: row.source_ids ?? [],
    entities: row.entities ?? [],
    tags: row.tags ?? [],
    confidence: row.confidence,
    score: row.score,
  }));

  const duration = Date.now() - startTime;
  log.info(
    { runId, query: query.slice(0, 100), factCount: facts.length, duration },
    "fact_retrieval_succeeded",
  );

  return facts;
}

// ---------------------------------------------------------------------------
// Keyword extraction (simple tokenizer + stopwords)
// ---------------------------------------------------------------------------

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "could",
  "should",
  "may",
  "might",
  "can",
  "shall",
  "must",
  "need",
  "i",
  "me",
  "my",
  "we",
  "our",
  "you",
  "your",
  "he",
  "she",
  "it",
  "they",
  "them",
  "their",
  "this",
  "that",
  "these",
  "those",
  "what",
  "which",
  "who",
  "whom",
  "whose",
  "where",
  "when",
  "why",
  "how",
  "not",
  "no",
  "nor",
  "but",
  "or",
  "and",
  "if",
  "then",
  "else",
  "of",
  "in",
  "on",
  "at",
  "to",
  "for",
  "with",
  "by",
  "from",
  "about",
  "into",
  "through",
  "during",
  "before",
  "after",
  "above",
  "below",
  "between",
  "under",
  "over",
  "up",
  "down",
  "out",
  "off",
  "so",
  "than",
  "too",
  "very",
  "just",
  "also",
  "more",
  "most",
  "some",
  "any",
  "all",
]);

function extractKeywords(query: string): {
  entities: string[];
  tags: string[];
} {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));

  // Simple heuristic: capitalized words (not the first word) are likely entities
  const originalWords = query.split(/\s+/);
  const entities: string[] = [];

  for (let i = 1; i < originalWords.length; i++) {
    const clean = originalWords[i].replace(/[^a-zA-Z0-9-]/g, "");
    if (clean.length > 2 && /^[A-Z]/.test(clean)) {
      entities.push(clean);
    }
  }

  // Remaining non-stop tokens become tags (excluding already captured entities)
  const entitySet = new Set(entities.map((e) => e.toLowerCase()));
  const tags = tokens.filter((t) => !entitySet.has(t));

  return {
    entities: entities.slice(0, 10),
    tags: tags.slice(0, 10),
  };
}
