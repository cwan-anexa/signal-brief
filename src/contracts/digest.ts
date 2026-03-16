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
const LocaleCountrySchema = z
  .string()
  .length(2, "Country must be 2-letter ISO code")
  .regex(/^[A-Z]{2}$/, "Country must be uppercase ISO 3166-1 alpha-2");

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
// SIGNAL SCHEMAS
// ============================================================================

/**
 * Source schema for a news source
 * URL is required and must be valid, title and publisher are optional/nullable
 */
export const SourceSchema = z
  .object({
    url: z.string().url("Source URL must be a valid URL"),
    title: z.string().min(1).nullish(),
    publisher: z.string().min(1).nullish(),
  })
  .strict();

/**
 * Signal schema representing a significant news development in the brief
 * A signal may cluster multiple related sources covering the same event/trend.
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
export const SignalSchema = z
  .object({
    id: z.string().min(1, "Signal ID cannot be empty"),
    title: z.string().min(1, "Signal title cannot be empty"),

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
    sources: z.array(SourceSchema).min(1, "At least one source is required"),
    sourceCount: z.number().int().min(1, "Source count must be at least 1"),

    // Metadata
    publishedAt: z.string().datetime().optional(),
    imageUrl: z.string().url().optional(),
    topics: z.array(z.string()).optional(),

    // Importance tier (AI-generated impact assessment)
    importance: z.enum(["high", "medium", "low"]).default("medium").optional(),

    // Decision-first card fields (Phase 2)
    significance: z.string().min(1).optional(),
    actionHint: z.string().min(1).optional(),

    // Signal detail page fields (Phase 2)
    actionItems: z.array(z.string().min(1)).min(1).max(4).optional(),
    outlook: z.array(z.string().min(1)).min(1).max(3).optional(),
    suggestedFollowUps: z
      .array(
        z.object({
          label: z.string().min(1),
          promptKey: z.string().min(1),
          contextAnswerable: z.boolean(),
        }),
      )
      .max(3)
      .optional(),
    freeFormExample: z.string().optional(),
  })
  .strict();

export type Signal = z.infer<typeof SignalSchema>;

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

/**
 * Timeframe schema for digest generation
 * Same as request schema - uses numeric durations for flexibility
 */
const TimeframeResponseSchema = z.enum(["today", "24h", "7d"]);

/**
 * Geographic focus schema for digest response
 * Simple string representing the geographic scope (e.g., "US", "GLOBAL", "REGION:North America")
 */
const GeographicFocusResponseSchema = z.string().min(1);

/**
 * Topic configuration for digest response
 * Simplified version without locale/timeframe (stored at digest level)
 */
const TopicSchema = z.string().min(1);

/**
 * Executive Summary schema with 4 decision-first fields
 * Provides structured summary for digest-level overview
 */
export const ExecutiveSummarySchema = z.object({
  bottomLine: z.string().min(1),
  whyItMatters: z.string().min(1),
  actionNeeded: z.string().min(1),
  whatToWatch: z.string().min(1),
});

export type ExecutiveSummary = z.infer<typeof ExecutiveSummarySchema>;

/**
 * Brief delivery response schema
 * Contains the generated signals and metadata
 */
export const BriefDeliveryResponseSchema = z
  .object({
    id: z.string().min(1, "Brief ID cannot be empty"),
    trackerId: z.string().min(1, "Tracker ID cannot be empty").optional(),
    trackerTitle: z.string().optional(),
    trackerDescription: z.string().optional(),
    isCuratedTracker: z.boolean().optional(),
    signals: z.array(SignalSchema).min(1, "At least one signal is required"),
    generatedAt: z.string().datetime(),
    topics: z.array(TopicSchema).min(1, "At least one topic is required"),
    locale: LocaleSchema,
    geographicFocus: GeographicFocusResponseSchema,
    timeframe: TimeframeResponseSchema,
    summary: z.union([z.string(), ExecutiveSummarySchema]).optional(),
    cacheKey: z.string().min(1).optional(),
    generation_cadence: z
      .enum(["daily", "weekly", "manual"])
      .nullable()
      .optional(),
  })
  .strict();

export type BriefDeliveryResponse = z.infer<typeof BriefDeliveryResponseSchema>;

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
 * Wraps the brief delivery response with success flag and request ID
 */
export const ApiSuccessSchema = z
  .object({
    success: z.literal(true),
    data: BriefDeliveryResponseSchema,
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

// ============================================================================
// BACKWARD COMPATIBILITY ALIASES
// ============================================================================

/** @deprecated Use Signal instead */
export type KeyDevelopment = Signal;

/** @deprecated Use SignalSchema instead */
export { SignalSchema as KeyDevelopmentSchema };

/** @deprecated Use BriefDeliveryResponseSchema instead */
export { BriefDeliveryResponseSchema as DigestResponseSchema };

/** @deprecated Use BriefDeliveryResponse instead */
export type DigestResponse = BriefDeliveryResponse;
