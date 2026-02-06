import { z } from "zod";

/**
 * API Contract for Digest Generation API
 * 
 * This file defines strict, shared API contracts using Zod schemas for:
 * - Request validation (POST /api/digest)
 * - Response validation (success and error cases)
 * - Type inference for TypeScript
 * 
 * Design decisions:
 * - Use .strict() to reject unknown keys (contract-first approach)
 * - Future-proof with optional caching/observability fields
 * - Aligned with feed UI that renders stories with title, summary bullets, "why it matters" bullets, and sources
 */

// ============================================================================
// REQUEST SCHEMAS
// ============================================================================

/**
 * Locale schema with country (required) and optional region/city/timezone
 * Country must be ISO 3166-1 alpha-2 (2 letters)
 */
const LocaleCountrySchema = z.string().length(2, "Country must be 2-letter ISO code").regex(/^[A-Z]{2}$/, "Country must be uppercase ISO 3166-1 alpha-2");

const LocaleSchema = z
  .object({
    country: LocaleCountrySchema,
    region: z.string().min(1).optional(),
    city: z.string().min(1).optional(),
    timezone: z.string().min(1).optional(),
  })
  .strict();

/**
 * Timeframe enum for digest generation
 */
const TimeframeSchema = z.enum(["today", "24h", "7d"], {
  message: "Timeframe must be 'today', '24h', or '7d'",
});

/**
 * Digest request schema
 * Validates user preferences for news aggregation
 */
export const DigestRequestSchema = z
  .object({
    topics: z
      .array(z.string().min(1, "Topic cannot be empty"))
      .min(1, "At least one topic is required"),
    locale: LocaleSchema,
    timeframe: TimeframeSchema,
    maxStories: z.number().int().min(3).max(10).default(5),
  })
  .strict();

export type DigestRequest = z.infer<typeof DigestRequestSchema>;

// ============================================================================
// KEY DEVELOPMENT SCHEMAS
// ============================================================================

/**
 * Source schema for a news source
 * URL is required and must be valid, title and publisher are optional
 */
const SourceSchema = z
  .object({
    url: z.string().url("Source URL must be a valid URL"),
    title: z.string().min(1).optional(),
    publisher: z.string().min(1).optional(),
  })
  .strict();

/**
 * KeyDevelopment schema representing a significant news development in the digest
 * A development may cluster multiple related sources covering the same event/trend.
 *
 * Aligned with feed UI that displays:
 * - Title (describes the development, not individual articles)
 * - Bullets (2-4 concise preview bullets for feed card)
 * - Full summary (3+ comprehensive bullets for detail page)
 * - "Why it matters" bullets (3+ bullets explaining significance)
 * - Sources (1-5+ sources that discuss this development)
 * - Source count badge for UI rendering
 * - Optional image and topics
 */
export const KeyDevelopmentSchema = z
  .object({
    id: z.string().min(1, "Development ID cannot be empty"),
    title: z.string().min(1, "Development title cannot be empty"),

    // Feed card preview (concise)
    bullets: z
      .array(z.string().min(1, "Bullet cannot be empty"))
      .min(2, "At least 2 preview bullets required")
      .max(4, "Maximum 4 preview bullets allowed"),

    // Detail page content (comprehensive)
    fullSummary: z
      .array(z.string().min(1, "Summary bullet cannot be empty"))
      .min(3, "At least 3 summary bullets required"),
    whyItMatters: z
      .array(z.string().min(1, "Why it matters bullet cannot be empty"))
      .min(3, "At least 3 'why it matters' bullets required"),

    // Source clustering (AI groups related articles)
    sources: z
      .array(SourceSchema)
      .min(1, "At least one source is required"),
    sourceCount: z.number().int().min(1, "Source count must be at least 1"),

    // Metadata
    publishedAt: z.string().datetime().optional(),
    imageUrl: z.string().url().optional(),
    topics: z.array(z.string()).optional(),
  })
  .strict();

export type KeyDevelopment = z.infer<typeof KeyDevelopmentSchema>;

/**
 * @deprecated Use KeyDevelopmentSchema instead
 * Kept for backward compatibility with cached digests
 */
export const DigestStorySchema = KeyDevelopmentSchema;

/**
 * @deprecated Use KeyDevelopment instead
 * Kept for backward compatibility with existing code
 */
export type DigestStory = KeyDevelopment;

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

/**
 * Timeframe schema for digest generation
 * Re-export from request schema for use in response
 */
const TimeframeResponseSchema = z.enum(["today", "24h", "7d"]);

/**
 * Locale schema with country (required) and optional region/city/timezone
 * Re-export from request schema for use in response
 */
const LocaleResponseSchema = z
  .object({
    country: z.string().length(2),
    region: z.string().min(1).optional(),
    city: z.string().min(1).optional(),
    timezone: z.string().min(1).optional(),
  })
  .strict();

/**
 * Topic configuration for digest response
 * Simplified version without locale/timeframe (stored at digest level)
 */
const TopicSchema = z.string().min(1);

/**
 * Digest response schema
 * Contains the generated key developments and metadata
 */
export const DigestResponseSchema = z
  .object({
    id: z.string().min(1, "Digest ID cannot be empty"),
    developments: z
      .array(KeyDevelopmentSchema)
      .min(1, "At least one development is required"),
    generatedAt: z
      .string()
      .refine(
        (val) => {
          const parsed = Date.parse(val);
          return !isNaN(parsed) && new Date(parsed).toISOString() === val;
        },
        { message: "generatedAt must be a valid ISO 8601 datetime string" }
      ),
    topics: z.array(TopicSchema).min(1, "At least one topic is required"),
    locale: LocaleResponseSchema,
    timeframe: TimeframeResponseSchema,
    summary: z.string().optional(),
    cacheKey: z.string().min(1).optional(),
  })
  .strict();

export type DigestResponse = z.infer<typeof DigestResponseSchema>;

/**
 * Legacy schema for backward compatibility with cached digests that use "stories"
 * This will transform old cached data to the new structure
 */
const LegacyDigestResponseSchema = z
  .object({
    id: z.string().min(1),
    stories: z.array(KeyDevelopmentSchema).min(1),
    generatedAt: z.string(),
    topics: z.array(TopicSchema).min(1),
    locale: LocaleResponseSchema,
    timeframe: TimeframeResponseSchema,
    summary: z.string().optional(),
    cacheKey: z.string().min(1).optional(),
  })
  .strict()
  .transform((data) => ({
    ...data,
    developments: data.stories,
  }));

/**
 * Union schema that accepts both new and legacy formats
 * Use this for parsing cached or external data
 */
export const DigestResponseUnionSchema = z.union([
  DigestResponseSchema,
  LegacyDigestResponseSchema,
]);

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
 * API success schema
 * Wraps the digest response with success flag and request ID
 */
export const ApiSuccessSchema = z
  .object({
    success: z.literal(true),
    data: DigestResponseSchema,
    requestId: z.string().min(1, "Request ID cannot be empty"),
  })
  .strict();

export type ApiSuccess = z.infer<typeof ApiSuccessSchema>;

/**
 * API envelope schema (union of success and error)
 * This is the top-level schema for all API responses
 */
export const ApiEnvelopeSchema = z.discriminatedUnion("success", [
  ApiSuccessSchema,
  ApiErrorSchema,
]);

export type ApiEnvelope = z.infer<typeof ApiEnvelopeSchema>;

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if an API response is a success
 * Lightweight, dependency-free type guard
 */
export function isApiSuccess(value: unknown): value is ApiSuccess {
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
