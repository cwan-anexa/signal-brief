/**
 * OpenAI Embeddings Provider
 *
 * Uses text-embedding-3-small (1536 dimensions) for converting text to vectors.
 * Batch processing in chunks of 100 for efficiency.
 * Cost: ~$0.02 per 1M tokens
 */

import { openai } from "../client";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSIONS = 1536;
const BATCH_SIZE = 100;

export interface EmbeddingResult {
  text: string;
  embedding: number[];
}

/**
 * Generate embeddings for an array of texts.
 * Processes in batches of 100 for API efficiency.
 *
 * @param texts - Array of strings to embed
 * @returns Array of { text, embedding } in same order as input
 */
export async function batchEmbed(texts: string[]): Promise<EmbeddingResult[]> {
  if (texts.length === 0) return [];

  const results: EmbeddingResult[] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);

    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: batch,
      dimensions: EMBEDDING_DIMENSIONS,
    });

    for (let j = 0; j < batch.length; j++) {
      results.push({
        text: batch[j],
        embedding: response.data[j].embedding,
      });
    }
  }

  console.log(
    JSON.stringify({
      msg: "embeddings_generated",
      textCount: texts.length,
      batchCount: Math.ceil(texts.length / BATCH_SIZE),
    }),
  );

  return results;
}

/**
 * Generate a single embedding for one text.
 * Convenience wrapper around batchEmbed.
 */
export async function embed(text: string): Promise<number[]> {
  const [result] = await batchEmbed([text]);
  return result.embedding;
}

export { EMBEDDING_MODEL, EMBEDDING_DIMENSIONS };
