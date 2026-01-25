import { z } from "zod";

/**
 * API Contract for News Domain
 *
 * This file defines strict, shared API contracts using Zod schemas for:
 * - Domain schemas (stories, digests, sources)
 * - API request/response validation
 * - Type inference for TypeScript
 *
 * Design decisions:
 * - Use .strict() to reject unknown keys (contract-first approach)
 * - API envelope pattern with discriminated unions for success/error
 * - Type guards for runtime type checking
 */

// ============================================================================
// DOMAIN SCHEMAS
// ============================================================================

/**
 * Locale options for news sources
 * Simple enum for backward compatibility with existing code
 */
export const LocaleSchema = z.enum([
  "en-US",
  "en-GB",
  "es-ES",
  "fr-FR",
  "de-DE",
  "it-IT",
  "pt-BR",
  "ja-JP",
  "zh-CN",
  "ko-KR",
]);

/**
 * Timeframe options for news aggregation
 */
export const TimeframeSchema = z.enum([
  "1h",
  "6h",
  "24h",
  "7d",
  "30d",
]);

/**
 * Topic configuration with locale and timeframe
 */
export const TopicConfigSchema = z
  .object({
    topic: z.string().min(1).max(50),
    locale: LocaleSchema,
    timeframe: TimeframeSchema,
  })
  .strict();

/**
 * Digest request schema - validates user preferences for news aggregation
 */
export const DigestRequestSchema = z
  .object({
    topics: z
      .array(TopicConfigSchema)
      .min(1, "At least one topic is required")
      .max(10, "Maximum 10 topics allowed"),
  })
  .strict();

/**
 * Source schema - represents a news source
 */
export const SourceSchema = z
  .object({
    name: z.string().min(1, "Source name cannot be empty"),
    url: z.string().url("Source URL must be valid"),
  })
  .strict();

/**
 * Story card schema - represents a single news story
 */
export const StoryCardSchema = z
  .object({
    id: z.string().min(1, "Story ID cannot be empty"),
    title: z.string().min(1, "Story title cannot be empty"),
    summary: z.string().optional(),
    whyItMatters: z.string().optional(),
    source: z.string().min(1), // Primary source (for backward compatibility)
    url: z.string().url(), // Primary source URL (for backward compatibility)
    sources: z.array(SourceSchema).optional(), // List of sources that generated the summary
    publishedAt: z.string().datetime("Published date must be valid ISO 8601"),
    imageUrl: z.string().url().optional(),
    topics: z.array(z.string()).optional(),
  })
  .strict();

/**
 * Digest schema - represents a complete news digest
 */
export const DigestSchema = z
  .object({
    id: z.string().min(1, "Digest ID cannot be empty"),
    generatedAt: z.string().datetime("Generated date must be valid ISO 8601"),
    topics: z.array(TopicConfigSchema).min(1, "At least one topic is required"),
    stories: z.array(StoryCardSchema),
    summary: z.string().optional(),
  })
  .strict();

// ============================================================================
// API ENVELOPE SCHEMAS
// ============================================================================

/**
 * Error code enum for API error responses
 * Defines the taxonomy of errors the API can return
 */
const ApiErrorCodeSchema = z.enum([
  "BAD_REQUEST",
  "NOT_FOUND",
  "RATE_LIMITED",
  "UPSTREAM_ERROR",
  "SCHEMA_MISMATCH",
  "INTERNAL_ERROR",
]);

/**
 * API error schema
 * Standardized error response format
 */
export const ApiErrorSchema = z
  .object({
    success: z.literal(false),
    code: ApiErrorCodeSchema,
    message: z.string().min(1, "Error message cannot be empty"),
    requestId: z.string().min(1, "Request ID cannot be empty"),
    details: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export type ApiError = z.infer<typeof ApiErrorSchema>;

/**
 * API success schema for digest responses
 * Wraps the digest with success flag and request ID
 */
export const ApiSuccessDigestSchema = z
  .object({
    success: z.literal(true),
    data: DigestSchema,
    requestId: z.string().min(1, "Request ID cannot be empty"),
  })
  .strict();

export type ApiSuccessDigest = z.infer<typeof ApiSuccessDigestSchema>;

/**
 * API success schema for story responses
 * Wraps a single story with success flag and request ID
 */
export const ApiSuccessStorySchema = z
  .object({
    success: z.literal(true),
    data: StoryCardSchema,
    requestId: z.string().min(1, "Request ID cannot be empty"),
  })
  .strict();

export type ApiSuccessStory = z.infer<typeof ApiSuccessStorySchema>;

/**
 * API envelope schema for digest endpoints
 * Union of success and error responses
 */
export const ApiEnvelopeDigestSchema = z.discriminatedUnion("success", [
  ApiSuccessDigestSchema,
  ApiErrorSchema,
]);

export type ApiEnvelopeDigest = z.infer<typeof ApiEnvelopeDigestSchema>;

/**
 * API envelope schema for story endpoints
 * Union of success and error responses
 */
export const ApiEnvelopeStorySchema = z.discriminatedUnion("success", [
  ApiSuccessStorySchema,
  ApiErrorSchema,
]);

export type ApiEnvelopeStory = z.infer<typeof ApiEnvelopeStorySchema>;

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if an API response is a success
 * Lightweight, dependency-free type guard
 */
export function isApiSuccess<T>(
  value: unknown
): value is { success: true; data: T; requestId: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    value.success === true &&
    "data" in value &&
    "requestId" in value
  );
}

/**
 * Type guard to check if an API response is an error
 * Lightweight, dependency-free type guard
 */
export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    value.success === false &&
    "code" in value &&
    "message" in value &&
    "requestId" in value
  );
}

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type Locale = z.infer<typeof LocaleSchema>;
export type Timeframe = z.infer<typeof TimeframeSchema>;
export type TopicConfig = z.infer<typeof TopicConfigSchema>;
export type DigestRequest = z.infer<typeof DigestRequestSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type StoryCard = z.infer<typeof StoryCardSchema>;
export type Digest = z.infer<typeof DigestSchema>;
