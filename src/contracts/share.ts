import { z } from "zod";

/**
 * API Contract for Share Link Creation API
 *
 * This file defines strict, shared API contracts using Zod schemas for:
 * - Request validation (POST /api/share)
 * - Response validation (success and error cases)
 * - Type inference for TypeScript
 *
 * Design decisions:
 * - Use .strict() to reject unknown keys (contract-first approach)
 * - Include rate limit information in response for upgrade prompts
 * - Support both digest-level and story-level shares
 */

// ============================================================================
// REQUEST SCHEMAS
// ============================================================================

/**
 * Share creation request schema
 * Validates share creation parameters
 */
export const ShareRequestSchema = z
  .object({
    digestId: z.string().uuid("digestId must be a valid UUID"),
    storyId: z.string().min(1).optional(),
  })
  .strict();

export type ShareRequest = z.infer<typeof ShareRequestSchema>;

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

/**
 * Share creation response schema
 * Contains the generated share URL and rate limit info
 */
export const ShareResponseSchema = z
  .object({
    url: z.string().url("Share URL must be a valid URL"),
    token: z.string().min(21, "Share token must be at least 21 characters"),
    expiresAt: z
      .string()
      .datetime("expiresAt must be a valid ISO 8601 datetime string"),
    rateLimit: z
      .object({
        used: z.number().int().min(0),
        limit: z.number().int().min(-1), // -1 = unlimited
        remaining: z.number().int().min(-1), // -1 = unlimited
      })
      .strict(),
  })
  .strict();

export type ShareResponse = z.infer<typeof ShareResponseSchema>;

// ============================================================================
// API ENVELOPE SCHEMAS
// ============================================================================

/**
 * Error code enum for share API error responses
 * Extends the base error codes with share-specific errors
 */
const ShareApiErrorCodeSchema = z.enum([
  "BAD_REQUEST",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
]);

export type ShareApiErrorCode = z.infer<typeof ShareApiErrorCodeSchema>;

/**
 * Share API error schema
 * Standardized error response format
 */
export const ShareApiErrorSchema = z
  .object({
    success: z.literal(false),
    code: ShareApiErrorCodeSchema,
    message: z.string().min(1, "Error message cannot be empty"),
    requestId: z.string().min(1, "Request ID cannot be empty"),
    details: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export type ShareApiError = z.infer<typeof ShareApiErrorSchema>;

/**
 * Share API success schema
 * Wraps the share response with success flag and request ID
 */
export const ShareApiSuccessSchema = z
  .object({
    success: z.literal(true),
    data: ShareResponseSchema,
    requestId: z.string().min(1, "Request ID cannot be empty"),
  })
  .strict();

export type ShareApiSuccess = z.infer<typeof ShareApiSuccessSchema>;

/**
 * Share API envelope schema (union of success and error)
 * This is the top-level schema for all share API responses
 */
export const ShareApiEnvelopeSchema = z.discriminatedUnion("success", [
  ShareApiSuccessSchema,
  ShareApiErrorSchema,
]);

export type ShareApiEnvelope = z.infer<typeof ShareApiEnvelopeSchema>;

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if a share API response is a success
 */
export function isShareApiSuccess(
  value: unknown
): value is ShareApiSuccess {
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
 * Type guard to check if a share API response is an error
 */
export function isShareApiError(value: unknown): value is ShareApiError {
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
