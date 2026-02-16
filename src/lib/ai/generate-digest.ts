/**
 * Real Digest Generation with OpenAI Responses API
 *
 * This module implements production digest generation with intelligent source clustering:
 * - OpenAI Responses API (responses.parse)
 * - Web search tool for real-time information
 * - Source clustering: Groups related articles into key developments
 * - Structured output validation with Zod
 * - Multi-level summaries: Preview bullets for feed + full summary for detail page
 *
 * Key Design Principles:
 * 1. Development-first: Focus on events/trends, not individual articles
 * 2. Contract-first: All outputs validated against DigestResponseSchema
 * 3. Source grounding: Every development requires citations from ALL relevant sources
 * 4. Deterministic IDs: Development IDs based on title + sorted source URLs hash
 * 5. Server-only: NEVER import in client code (contains API keys)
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
  AI_REASONING_EFFORT,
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
 * Uses development-centric structure with source clustering
 */
const DigestOutputSchema = z.object({
  developments: z.array(
    z.object({
      id: z.string().describe("Unique development identifier (hash-based)"),
      title: z
        .string()
        .describe("Development headline (60-80 chars, describes the event not an article)"),
      bullets: z
        .array(z.string())
        .min(2)
        .max(4)
        .describe("Preview bullets for feed card (2-4 bullets, max 15 words each)"),
      fullSummary: z
        .array(z.string())
        .min(3)
        .max(6)
        .describe("Full summary bullets for detail page (3-6 bullets, comprehensive)"),
      whyItMatters: z
        .array(z.string())
        .min(3)
        .describe("Why it matters bullets (3+ bullets, significance/implications)"),
      sources: z
        .array(
          z.object({
            url: z.string().describe("Source URL"),
            title: z.string().nullable().describe("Article title (nullable)"),
            publisher: z.string().nullable().describe("Publisher name (nullable)"),
          })
        )
        .min(1)
        .describe("All sources covering this development (1-5+ sources)"),
      sourceCount: z.number().int().min(1).describe("Number of sources (must equal sources.length)"),
      publishedAt: z
        .string()
        .datetime()
        .nullable()
        .describe("Publication date (ISO 8601, nullable)"),
      imageUrl: z.string().nullable().describe("Development image URL (nullable)"),
      topics: z.array(z.string()).nullable().describe("Associated topics (nullable)"),
      importance: z.enum(["high", "medium", "low"])
        .describe("Impact tier: 'high' = must-read (max 1-2 per digest), 'medium' = should-read, 'low' = background/minor"),
      significance: z.string().describe("1-2 sentence synthesis of facts + business impact for card display"),
      actionHint: z.string().describe("1 sentence: what the reader should do about this development"),
      actionItems: z.array(z.string()).max(4).nullable().describe("2-4 actionable items with role attribution"),
      outlook: z.array(z.string()).max(3).nullable().describe("1-3 forward-looking signals or trends to monitor"),
      suggestedFollowUps: z.array(z.object({
        label: z.string(),
        promptKey: z.string(),
        contextAnswerable: z.boolean(),
      })).max(3).nullable().describe("2-3 suggested follow-up questions with context-answerability flags"),
      freeFormExample: z.string().nullable().describe("Example question for free-form input placeholder"),
    })
  ),
  summary: z.object({
    bottomLine: z.string().nullable().optional(),
    whyItMatters: z.string().nullable().optional(),
    actionNeeded: z.string().nullable().optional(),
    whatToWatch: z.string().nullable().optional(),
  }).nullable().optional().describe("Structured executive summary with 4 decision-first fields"),
});

type DigestOutputType = z.infer<typeof DigestOutputSchema>;

/**
 * Input parameters for digest generation
 */
export interface GenerateDigestInput {
  /** Natural language description of what to track (e.g., "Track AI developments in healthcare and FDA approvals") */
  trackerDescription: string;
  /** Geographic scope for news relevance (e.g., "US", "GLOBAL", "REGION:North America") */
  geographicFocus: string;
  /** Time window for news recency */
  timeframe: "today" | "24h" | "7d";
  /** Maximum number of key developments to generate (default: 5) */
  maxStories?: number; // Keep param name for API compatibility, but semantically means "max developments"
  /** Request ID for logging/tracing */
  requestId: string;
  /** Optional enriched context for AI-enhanced digest generation */
  enrichedContext?: {
    whyItMatters: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
  };
}

/**
 * Extended input parameters for testing with custom AI model and reasoning
 */
export interface GenerateDigestWithOptionsInput extends GenerateDigestInput {
  /** Optional override for AI model (e.g., "gpt-4o", "o1", "gpt-4o-mini") */
  model?: string;
  /** Optional override for reasoning effort level ("low" | "medium" | "high") */
  reasoningStrength?: "low" | "medium" | "high";
  /** Optional enriched context for AI-enhanced digest generation (inherited from GenerateDigestInput) */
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
 *   trackerDescription: "Track AI developments in healthcare and FDA approvals",
 *   geographicFocus: "US",
 *   timeframe: "7d",
 *   maxStories: 5,
 *   requestId: "req_123",
 * });
 * ```
 */
export async function generateDigest(
  input: GenerateDigestInput
): Promise<DigestResponse> {
  const { trackerDescription, geographicFocus, timeframe, maxStories = 5, requestId, enrichedContext } = input;

  const log = createLogger({
    requestId,
    method: "POST",
    path: "/api/digest/generate",
  });

  log.info(
    {
      function: "generateDigest",
      trackerDescription,
      geographicFocus,
      timeframe,
      maxStories,
    },
    "digest_generation_started"
  );

  const startTime = Date.now();

  try {
    // Step 1: Build prompt using template (trackerDescription provided by caller)
    const promptParams: DigestPromptParams = {
      trackerDescription,
      geographicFocus,
      timeframe,
      maxStories,
      enrichedContext,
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
          // reasoning_effort: AI_REASONING_EFFORT, // Disabled for testing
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
        developmentCount: response.output_parsed?.developments?.length ?? 0,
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
    const digestId = generateDigestId(trackerDescription, geographicFocus, timeframe);
    const generatedAt = new Date().toISOString();

    // Parse geographicFocus to create locale (simple country code extraction)
    const countryMatch = geographicFocus.match(/^([A-Z]{2})/);
    const locale = { country: countryMatch ? countryMatch[1] : "US" };

    const digestResponse: DigestResponse = {
      id: digestId,
      developments: parsedOutput.developments.map((dev) => {
        const sourceUrls = dev.sources.map((s) => s.url);
        return {
          ...dev,
          id: generateDevelopmentId(dev.title, sourceUrls),
          // Ensure sourceCount matches sources.length (validation)
          sourceCount: dev.sources.length,
          // Convert null to undefined to match contract (OpenAI uses .nullable(), contract uses .optional())
          publishedAt: dev.publishedAt
            ? new Date(dev.publishedAt).toISOString()
            : undefined,
          imageUrl: dev.imageUrl ?? undefined,
          topics: dev.topics ?? undefined,
          importance: dev.importance,
          significance: dev.significance,
          actionHint: dev.actionHint,
          actionItems: dev.actionItems ?? undefined,
          outlook: dev.outlook ?? undefined,
          suggestedFollowUps: dev.suggestedFollowUps ?? undefined,
          freeFormExample: dev.freeFormExample ?? undefined,
          sources: dev.sources.map((source) => ({
            url: source.url,
            title: source.title ?? undefined,
            publisher: source.publisher ?? undefined,
          })),
        };
      }),
      generatedAt,
      topics: [], // Topics are AI-generated output tags, not input settings
      locale,
      geographicFocus,
      timeframe,
      summary:
        parsedOutput.summary &&
        parsedOutput.summary.bottomLine &&
        parsedOutput.summary.whyItMatters &&
        parsedOutput.summary.actionNeeded &&
        parsedOutput.summary.whatToWatch
          ? {
              bottomLine: parsedOutput.summary.bottomLine,
              whyItMatters: parsedOutput.summary.whyItMatters,
              actionNeeded: parsedOutput.summary.actionNeeded,
              whatToWatch: parsedOutput.summary.whatToWatch,
            }
          : undefined,
    };

    // Step 7: Validate against contract schema (defensive programming)
    const validationResult = DigestResponseSchema.safeParse(digestResponse);
    if (!validationResult.success) {
      log.error(
        validationResult.error,
        { digestResponse },
        "digest_schema_validation_failed"
      );
      throw validationResult.error;
    }
    const validated = validationResult.data;

    log.info(
      {
        duration,
        developmentCount: validated.developments.length,
        totalSources: validated.developments.reduce((acc, dev) => acc + dev.sourceCount, 0),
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
        trackerDescription,
        geographicFocus,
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
 * Generate deterministic digest ID from tracker description, geographic focus, and timeframe
 * Same inputs → same ID (enables caching and deep linking)
 */
function generateDigestId(
  trackerDescription: string,
  geographicFocus: string,
  timeframe: string
): string {
  const key = `${trackerDescription}:${geographicFocus}:${timeframe}`;
  const hash = createHash("sha256").update(key).digest("hex");
  return `digest_${hash.slice(0, 12)}`;
}

/**
 * Generate deterministic development ID from title and source URLs
 * Same title + sorted sources → same ID (enables stable references with clustering)
 *
 * Uses sorted source URLs to ensure determinism even if sources are in different order
 */
function generateDevelopmentId(title: string, sourceUrls: string[]): string {
  const sortedUrls = [...sourceUrls].sort().join("|");
  const key = `${title}:${sortedUrls}`;
  const hash = createHash("sha256").update(key).digest("hex");
  return `dev_${hash.slice(0, 12)}`;
}

/**
 * @deprecated Use generateDevelopmentId instead
 * Kept for backward compatibility with old code
 */
function generateStoryId(title: string, sourceUrl: string): string {
  return generateDevelopmentId(title, [sourceUrl]);
}

/**
 * Generate a news digest with custom AI model and reasoning strength options
 *
 * This is a testing/development function that allows overriding the default
 * AI model and reasoning strength configuration. It's identical to generateDigest()
 * but accepts optional model and reasoningStrength parameters.
 *
 * @param input - Extended configuration including optional model and reasoning overrides
 * @returns Validated digest response with generation metadata
 * @throws {Error} If OpenAI API call fails
 * @throws {z.ZodError} If validation fails (schema mismatch)
 *
 * @example
 * ```ts
 * const digest = await generateDigestWithOptions({
 *   trackerDescription: "Track AI developments in healthcare and FDA approvals",
 *   geographicFocus: "US",
 *   timeframe: "7d",
 *   maxStories: 5,
 *   requestId: "req_123",
 *   model: "gpt-4o", // Override default model
 *   reasoningStrength: "high", // Override reasoning effort
 * });
 * ```
 */
export async function generateDigestWithOptions(
  input: GenerateDigestWithOptionsInput
): Promise<{
  digest: DigestResponse;
  metadata: {
    duration: number;
    usage?: {
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
    };
  };
}> {
  const {
    trackerDescription,
    geographicFocus,
    timeframe,
    maxStories = 5,
    requestId,
    model = AI_MODEL,
    reasoningStrength,
    enrichedContext,
  } = input;

  const log = createLogger({
    requestId,
    method: "POST",
    path: "/api/digest/generate-with-options",
  });

  log.info(
    {
      function: "generateDigestWithOptions",
      trackerDescription,
      geographicFocus,
      timeframe,
      maxStories,
      model,
      reasoningStrength,
    },
    "digest_generation_with_options_started"
  );

  const startTime = Date.now();

  try {
    // Step 1: Build prompt using template (trackerDescription provided by caller)
    const promptParams: DigestPromptParams = {
      trackerDescription,
      geographicFocus,
      timeframe,
      maxStories,
      enrichedContext,
    };
    const userPrompt = buildDigestPrompt(promptParams);

    // Step 3: Call OpenAI Responses API with web search (with retry + timeout)
    log.info(
      {
        model,
        maxOutputTokens: AI_MAX_OUTPUT_TOKENS,
        timeoutMs: AI_TIMEOUT_MS,
        maxRetries: AI_RETRY_ATTEMPTS,
        reasoningStrength,
      },
      "calling_openai_responses_api_with_options"
    );

    const response = await withRetryAndTimeout(
      async () => {
        const requestConfig: any = {
          model,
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
        };

        // Only add reasoning.effort if specified (reasoning models like o1)
        // Note: API changed from reasoning_effort to reasoning.effort
        if (reasoningStrength) {
          requestConfig.reasoning = {
            effort: reasoningStrength,
          };
        }

        return openai.responses.parse(requestConfig);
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
    let usageMetadata;
    if (usage) {
      usageMetadata = {
        inputTokens: usage.input_tokens,
        outputTokens: usage.output_tokens,
        totalTokens: usage.total_tokens,
      };
      log.info(
        {
          ...usageMetadata,
          requestId,
        },
        "token_usage"
      );
    }

    // Step 5: Parse output (already typed by zodTextFormat)
    const parsedOutput = response.output_parsed as DigestOutputType;

    log.info(
      {
        duration,
        developmentCount: parsedOutput?.developments?.length ?? 0,
        inputTokens: usage?.input_tokens,
        outputTokens: usage?.output_tokens,
      },
      "openai_response_received_with_options"
    );

    if (!parsedOutput) {
      throw new Error("No output_parsed in OpenAI response");
    }

    // Step 6: Generate deterministic IDs and build final response
    const digestId = generateDigestId(trackerDescription, geographicFocus, timeframe);
    const generatedAt = new Date().toISOString();

    // Parse geographicFocus to create locale (simple country code extraction)
    const countryMatch = geographicFocus.match(/^([A-Z]{2})/);
    const locale = { country: countryMatch ? countryMatch[1] : "US" };

    const digestResponse: DigestResponse = {
      id: digestId,
      developments: parsedOutput.developments.map((dev) => {
        const sourceUrls = dev.sources.map((s) => s.url);
        return {
          ...dev,
          id: generateDevelopmentId(dev.title, sourceUrls),
          // Ensure sourceCount matches sources.length (validation)
          sourceCount: dev.sources.length,
          // Convert null to undefined to match contract (OpenAI uses .nullable(), contract uses .optional())
          publishedAt: dev.publishedAt
            ? new Date(dev.publishedAt).toISOString()
            : undefined,
          imageUrl: dev.imageUrl ?? undefined,
          topics: dev.topics ?? undefined,
          importance: dev.importance,
          significance: dev.significance,
          actionHint: dev.actionHint,
          actionItems: dev.actionItems ?? undefined,
          outlook: dev.outlook ?? undefined,
          suggestedFollowUps: dev.suggestedFollowUps ?? undefined,
          freeFormExample: dev.freeFormExample ?? undefined,
          sources: dev.sources.map((source) => ({
            url: source.url,
            title: source.title ?? undefined,
            publisher: source.publisher ?? undefined,
          })),
        };
      }),
      generatedAt,
      topics: [], // Topics are AI-generated output tags, not input settings
      locale,
      geographicFocus,
      timeframe,
      summary:
        parsedOutput.summary &&
        parsedOutput.summary.bottomLine &&
        parsedOutput.summary.whyItMatters &&
        parsedOutput.summary.actionNeeded &&
        parsedOutput.summary.whatToWatch
          ? {
              bottomLine: parsedOutput.summary.bottomLine,
              whyItMatters: parsedOutput.summary.whyItMatters,
              actionNeeded: parsedOutput.summary.actionNeeded,
              whatToWatch: parsedOutput.summary.whatToWatch,
            }
          : undefined,
    };

    // Step 7: Validate against contract schema (defensive programming)
    const validationResult = DigestResponseSchema.safeParse(digestResponse);
    if (!validationResult.success) {
      log.error(
        validationResult.error,
        { digestResponse },
        "digest_schema_validation_failed"
      );
      throw validationResult.error;
    }
    const validated = validationResult.data;

    log.info(
      {
        duration,
        developmentCount: validated.developments.length,
        totalSources: validated.developments.reduce((acc, dev) => acc + dev.sourceCount, 0),
      },
      "digest_generation_with_options_succeeded"
    );

    return {
      digest: validated,
      metadata: {
        duration,
        usage: usageMetadata,
      },
    };
  } catch (error) {
    const duration = Date.now() - startTime;

    // Convert to AiError for consistent error handling
    const aiError = toAiError(error);

    log.error(
      aiError,
      {
        duration,
        trackerDescription,
        geographicFocus,
        timeframe,
        model,
        reasoningStrength,
        errorCode: aiError.code,
        errorStatus: aiError.status,
        retryable: aiError.retryable,
      },
      "digest_generation_with_options_failed"
    );

    throw aiError;
  }
}
