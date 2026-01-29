/**
 * Real Digest Generation with OpenAI Responses API
 *
 * This module implements production digest generation using:
 * - OpenAI Responses API (responses.parse)
 * - Web search tool for real-time information
 * - Structured output validation with Zod
 * - Source attribution from web search results
 *
 * Key Design Principles:
 * 1. Contract-first: All outputs validated against DigestResponseSchema
 * 2. Source grounding: Every story requires citations
 * 3. Deterministic IDs: Story IDs based on content hash
 * 4. Server-only: NEVER import in client code (contains API keys)
 *
 * @see https://platform.openai.com/docs/guides/migrate-to-responses
 * @see https://platform.openai.com/docs/guides/tools-web-search
 */

import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import { openai } from "@/lib/ai/client";
import { buildDigestPrompt, type DigestPromptParams } from "@/lib/ai/prompts/digest";
import { DigestResponseSchema, type DigestResponse } from "@/contracts/digest";
import { createLogger } from "@/lib/logging/logger";
import { createHash } from "crypto";
import {
  AI_MODEL,
  AI_MAX_OUTPUT_TOKENS,
  AI_TIMEOUT_MS,
  AI_RETRY_ATTEMPTS,
  AI_RETRY_BASE_DELAY_MS,
} from "@/lib/ai/config";
import {
  toAiError,
  calculateBackoff,
  sleep,
  AiError,
} from "@/lib/ai/errors";

/**
 * Zod schema for structured output (aligned with DigestResponseSchema)
 * Must be JSON-friendly for OpenAI structured outputs
 */
const DigestOutputSchema = z.object({
  stories: z.array(
    z.object({
      id: z.string().describe("Unique story identifier (hash-based)"),
      title: z.string().describe("Story headline (60-80 characters)"),
      summary: z
        .array(z.string())
        .min(1)
        .describe("Summary bullets (what happened, 3-5 bullets)"),
      whyItMatters: z
        .array(z.string())
        .min(1)
        .describe("Why it matters bullets (significance, 3-5 bullets)"),
      sources: z
        .array(
          z.object({
            url: z.string().describe("Source URL"),
            title: z.string().nullable().describe("Article title (nullable)"),
            publisher: z.string().nullable().describe("Publisher name (nullable)"),
          })
        )
        .min(1)
        .describe("Source citations (1-3 sources)"),
      publishedAt: z
        .string()
        .datetime()
        .nullable()
        .describe("Publication date (ISO 8601, nullable)"),
      imageUrl: z.string().nullable().describe("Story image URL (nullable)"),
      topics: z.array(z.string()).nullable().describe("Associated topics (nullable)"),
    })
  ),
  summary: z.string().nullable().describe("Optional digest-level summary (nullable)"),
});

type DigestOutputType = z.infer<typeof DigestOutputSchema>;

/**
 * Input parameters for digest generation
 */
export interface GenerateDigestInput {
  /** Topics to track (e.g., ["AI in healthcare", "FDA approvals"]) */
  topics: string[];
  /** Geographic scope for news relevance */
  locale: {
    country: string; // ISO 3166-1 alpha-2 (e.g., "US", "CA")
    region?: string;
    city?: string;
    timezone?: string;
  };
  /** Time window for news recency */
  timeframe: "today" | "24h" | "7d";
  /** Maximum number of stories to generate (default: 5) */
  maxStories?: number;
  /** Request ID for logging/tracing */
  requestId: string;
}

/**
 * Generate a news digest using OpenAI Responses API with web search
 *
 * This function:
 * 1. Builds a prompt from the tracker description and constraints
 * 2. Calls OpenAI Responses API with web_search tool enabled
 * 3. Enforces structured output using Zod schema
 * 4. Validates output against DigestResponseSchema
 * 5. Returns a fully-typed DigestResponse
 *
 * @param input - Configuration for digest generation
 * @returns Validated digest response
 * @throws {Error} If OpenAI API call fails
 * @throws {z.ZodError} If validation fails (schema mismatch)
 *
 * @example
 * ```ts
 * const digest = await generateDigest({
 *   topics: ["AI developments", "FDA approvals"],
 *   locale: { country: "US", region: "California" },
 *   timeframe: "7d",
 *   maxStories: 5,
 *   requestId: "req_123",
 * });
 * ```
 */
export async function generateDigest(
  input: GenerateDigestInput
): Promise<DigestResponse> {
  const { topics, locale, timeframe, maxStories = 5, requestId } = input;

  const log = createLogger({
    requestId,
    method: "POST",
    path: "/api/digest/generate",
  });

  log.info(
    {
      function: "generateDigest",
      topics,
      locale: locale.country,
      timeframe,
      maxStories,
    },
    "digest_generation_started"
  );

  const startTime = Date.now();

  try {
    // Step 1: Build tracker description from topics
    const trackerDescription = buildTrackerDescription(topics);

    // Step 2: Build prompt using template
    const promptParams: DigestPromptParams = {
      trackerDescription,
      locale,
      timeframe,
      maxStories,
    };
    const userPrompt = buildDigestPrompt(promptParams);

    // Step 3: Call OpenAI Responses API with web search (with retry + timeout)
    log.info(
      {
        model: AI_MODEL,
        maxOutputTokens: AI_MAX_OUTPUT_TOKENS,
        timeoutMs: AI_TIMEOUT_MS,
        maxRetries: AI_RETRY_ATTEMPTS,
      },
      "calling_openai_responses_api"
    );

    const response = await withRetryAndTimeout(
      async () => {
        return openai.responses.parse({
          model: AI_MODEL,
          max_output_tokens: AI_MAX_OUTPUT_TOKENS,
          input: [
            {
              role: "user",
              content: [
                {
                  type: "input_text",
                  text: userPrompt,
                },
              ],
            },
          ],
          tools: [
            {
              type: "web_search",
            },
          ],
          text: {
            format: zodTextFormat(DigestOutputSchema, "digest"),
          },
          // Include web search sources in response for debugging/citation
          include: ["web_search_call.action.sources"],
        });
      },
      {
        maxAttempts: AI_RETRY_ATTEMPTS + 1, // +1 for initial attempt
        timeoutMs: AI_TIMEOUT_MS,
        log,
        requestId,
      }
    );

    const duration = Date.now() - startTime;

    // Step 4: Log token usage for cost tracking
    const usage = response.usage;
    if (usage) {
      log.info(
        {
          inputTokens: usage.input_tokens,
          outputTokens: usage.output_tokens,
          totalTokens: usage.total_tokens,
          requestId,
        },
        "token_usage"
      );
    }

    log.info(
      {
        duration,
        storyCount: response.output_parsed?.stories?.length ?? 0,
        inputTokens: usage?.input_tokens,
        outputTokens: usage?.output_tokens,
      },
      "openai_response_received"
    );

    // Step 5: Parse output (already typed by zodTextFormat)
    const parsedOutput = response.output_parsed as DigestOutputType;

    if (!parsedOutput) {
      throw new Error("No output_parsed in OpenAI response");
    }

    // Step 6: Generate deterministic IDs and build final response
    const digestId = generateDigestId(topics, locale.country, timeframe);
    const generatedAt = new Date().toISOString();

    const digestResponse: DigestResponse = {
      id: digestId,
      stories: parsedOutput.stories.map((story) => ({
        ...story,
        id: generateStoryId(story.title, story.sources[0]?.url),
        // Convert null to undefined to match contract (OpenAI uses .nullable(), contract uses .optional())
        publishedAt: story.publishedAt
          ? new Date(story.publishedAt).toISOString()
          : undefined,
        imageUrl: story.imageUrl ?? undefined,
        topics: story.topics ?? undefined,
        sources: story.sources.map(source => ({
          url: source.url,
          title: source.title ?? undefined,
          publisher: source.publisher ?? undefined,
        })),
      })),
      generatedAt,
      topics,
      locale,
      timeframe,
      summary: parsedOutput.summary ?? undefined,
    };

    // Step 7: Validate against contract schema (defensive programming)
    const validated = DigestResponseSchema.parse(digestResponse);

    log.info(
      {
        duration,
        storyCount: validated.stories.length,
      },
      "digest_generation_succeeded"
    );

    return validated;
  } catch (error) {
    const duration = Date.now() - startTime;

    // Convert to AiError for consistent error handling
    const aiError = toAiError(error);

    log.error(
      aiError,
      {
        duration,
        topics,
        locale: locale.country,
        timeframe,
        errorCode: aiError.code,
        errorStatus: aiError.status,
        retryable: aiError.retryable,
      },
      "digest_generation_failed"
    );

    throw aiError;
  }
}

/**
 * Execute a function with retry logic and timeout
 *
 * Implements:
 * 1. Timeout via AbortController
 * 2. Exponential backoff for transient failures
 * 3. Detailed logging per attempt
 *
 * @param fn - Async function to execute
 * @param options - Retry configuration
 * @returns Result of successful execution
 * @throws {AiError} If all attempts fail or error is non-retryable
 */
async function withRetryAndTimeout<T>(
  fn: () => Promise<T>,
  options: {
    maxAttempts: number;
    timeoutMs: number;
    log: ReturnType<typeof createLogger>;
    requestId: string;
  }
): Promise<T> {
  const { maxAttempts, timeoutMs, log, requestId } = options;
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      // Create timeout controller
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        // Execute with timeout (note: OpenAI SDK doesn't support AbortSignal directly,
        // so we use Promise.race as a fallback)
        const result = await Promise.race([
          fn(),
          new Promise<never>((_, reject) => {
            controller.signal.addEventListener("abort", () => {
              const timeoutError = new Error("Request timed out");
              timeoutError.name = "AbortError";
              reject(timeoutError);
            });
          }),
        ]);

        clearTimeout(timeoutId);
        return result;
      } catch (error) {
        clearTimeout(timeoutId);
        throw error;
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Debug: Log raw error from OpenAI before conversion
      console.log("=== RAW OPENAI ERROR ===");
      console.log("Error type:", error?.constructor?.name);
      console.log("Error status:", (error as any)?.status);
      console.log("Error code:", (error as any)?.code);
      console.log("Error message:", error instanceof Error ? error.message : String(error));
      console.log("Full error:", JSON.stringify(error, null, 2));
      console.log("========================");

      const aiError = toAiError(error);

      log.warn(
        {
          attempt: attempt + 1,
          maxAttempts,
          errorCode: aiError.code,
          errorStatus: aiError.status,
          retryable: aiError.retryable,
          requestId,
        },
        "ai_request_attempt_failed"
      );

      // Don't retry if error is not retryable
      if (!aiError.retryable) {
        log.error(
          aiError,
          {
            errorCode: aiError.code,
            errorStatus: aiError.status,
            requestId,
          },
          "non_retryable_error_encountered"
        );
        throw aiError;
      }

      // Don't retry if this was the last attempt
      if (attempt === maxAttempts - 1) {
        log.error(
          aiError,
          {
            errorCode: aiError.code,
            finalAttempt: attempt + 1,
            requestId,
          },
          "max_retries_exceeded"
        );
        throw aiError;
      }

      // Calculate backoff and wait before retry
      const delayMs = calculateBackoff(attempt, AI_RETRY_BASE_DELAY_MS);
      log.info(
        {
          attempt: attempt + 1,
          nextAttempt: attempt + 2,
          delayMs,
          requestId,
        },
        "retrying_after_backoff"
      );

      await sleep(delayMs);
    }
  }

  // Should never reach here, but TypeScript needs this
  throw toAiError(lastError ?? new Error("Unknown error in retry loop"));
}

/**
 * Build a tracker description from topics array
 * Combines multiple topics into a natural language description
 */
function buildTrackerDescription(topics: string[]): string {
  if (topics.length === 1) {
    return topics[0];
  }

  if (topics.length === 2) {
    return `${topics[0]} and ${topics[1]}`;
  }

  const lastTopic = topics[topics.length - 1];
  const otherTopics = topics.slice(0, -1).join(", ");
  return `${otherTopics}, and ${lastTopic}`;
}

/**
 * Generate deterministic digest ID from topics, locale, and timeframe
 * Same inputs → same ID (enables caching and deep linking)
 */
function generateDigestId(
  topics: string[],
  country: string,
  timeframe: string
): string {
  const sortedTopics = [...topics].sort();
  const key = `${sortedTopics.join("|")}:${country}:${timeframe}`;
  const hash = createHash("sha256").update(key).digest("hex");
  return `digest_${hash.slice(0, 12)}`;
}

/**
 * Generate deterministic story ID from title and source URL
 * Same title + source → same ID (enables stable references)
 */
function generateStoryId(title: string, sourceUrl: string): string {
  const key = `${title}:${sourceUrl}`;
  const hash = createHash("sha256").update(key).digest("hex");
  return `story_${hash.slice(0, 12)}`;
}
