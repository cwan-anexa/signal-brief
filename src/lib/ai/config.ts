/**
 * AI Configuration - Centralized Constants
 *
 * This module provides centralized configuration for all AI operations.
 * All AI-related constants should be defined here to enable easy tuning
 * and cost control across the application.
 *
 * Key Principles:
 * 1. Cost Control: max_output_tokens prevents runaway costs
 * 2. Reliability: Timeout and retry settings ensure robustness
 * 3. Single Source of Truth: All AI configs in one place
 */

/**
 * OpenAI model to use for digest generation
 * Using gpt-4o-mini for cost-effective digest generation
 */
export const AI_MODEL = "gpt-4o-mini";

/**
 * Reasoning effort level for GPT-5 models
 * Options: "low", "medium", "high"
 * Higher effort = better quality but slower and more expensive
 * Currently disabled for testing
 */
export const AI_REASONING_EFFORT = "high";

/**
 * Maximum output tokens per request
 * Enforces cost control by capping response length
 *
 * Typical digest with 5 developments:
 * - Core fields (bullets, fullSummary, whyItMatters, sources): ~400 tokens/development
 * - Rich fields (significance, actionHint, actionItems, outlook, suggestedFollowUps, freeFormExample): ~230 tokens/development
 * - 5 developments × 630 = 3150 tokens
 * - Summary + JSON structure overhead = ~500 tokens
 * - Safety margin (2x) = 8000 tokens total
 *
 * @see https://platform.openai.com/docs/api-reference/responses/create#max-output-tokens
 */
export const AI_MAX_OUTPUT_TOKENS = 8000;

/**
 * Request timeout in milliseconds
 * Prevents hanging requests from blocking the system
 *
 * Typical digest generation takes 10-20 seconds with web search.
 * 60s provides enough headroom for complex queries.
 */
export const AI_TIMEOUT_MS = 60_000; // 60 seconds

/**
 * Number of retry attempts for transient failures
 * Total attempts = 1 initial + 2 retries = 3
 *
 * Retry only for transient errors (429, 500, 503, timeouts)
 * Non-retryable errors (400, 401, 403) fail immediately
 */
export const AI_RETRY_ATTEMPTS = 2;

/**
 * Base delay for exponential backoff (milliseconds)
 * Actual delays: 250ms, 500ms, 1000ms (with jitter)
 */
export const AI_RETRY_BASE_DELAY_MS = 250;

/**
 * Pipeline version selector
 * "v1" = single-call pipeline (current default)
 * "v2" = staged pipeline (evidence → cluster → digest)
 */
export const AI_PIPELINE_VERSION: "v1" | "v2" =
  (process.env.AI_PIPELINE_VERSION as "v1" | "v2") || "v1";
