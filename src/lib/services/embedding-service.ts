/**
 * Embedding Service
 *
 * Generates OpenAI embeddings for evidence facts and stores them in the database.
 * Called after Call A (EvidencePackStage) stores facts.
 *
 * Cost: ~120 facts × ~50 tokens = 6000 tokens per run → $0.00012
 */

import { batchEmbed } from "@/lib/ai/provider/openai-embeddings";
import * as evidenceRepo from "@/lib/db/repositories/evidence-repository";
import { createLogger } from "@/lib/logging/logger";

/**
 * Generate and store embeddings for all un-embedded facts in a pipeline run.
 *
 * @param runId - Pipeline run UUID
 * @param requestId - Request ID for logging
 */
export async function embedFactsForRun(
  runId: string,
  requestId: string,
): Promise<{ embeddedCount: number }> {
  const log = createLogger({
    requestId,
    method: "POST",
    path: "/services/embedding",
  });

  // Load facts without embeddings
  const facts = await evidenceRepo.findFactsWithoutEmbeddings(runId);

  if (facts.length === 0) {
    log.info({ runId }, "embedding_skipped_no_facts");
    return { embeddedCount: 0 };
  }

  log.info({ runId, factCount: facts.length }, "embedding_started");
  const startTime = Date.now();

  // Generate embeddings via OpenAI
  const texts = facts.map((f) => f.text);
  const embeddings = await batchEmbed(texts);

  // Build update array matching facts to their embeddings
  const updates = facts.map((fact, i) => ({
    id: fact.id,
    embedding: embeddings[i].embedding,
  }));

  // Store embeddings in database
  await evidenceRepo.updateFactEmbeddings(updates);

  const duration = Date.now() - startTime;
  log.info(
    { runId, embeddedCount: facts.length, duration },
    "embedding_succeeded",
  );

  return { embeddedCount: facts.length };
}
