/**
 * API Response Utilities
 *
 * Utilities for creating standardized API responses with request IDs.
 * Implements the envelope pattern defined in src/contracts/digest.ts
 */

import type { ApiError } from "@/contracts/digest";

/**
 * Generates a unique request ID for observability
 * Format: timestamp-random (e.g., "1234567890-abc123")
 */
export function generateRequestId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${timestamp}-${random}`;
}

/**
 * Creates a standardized success response envelope
 * @param data - The response payload
 * @param requestId - Optional request ID (auto-generated if not provided)
 */
export function createSuccessResponse<T>(data: T, requestId?: string) {
  return {
    success: true as const,
    data,
    requestId: requestId ?? generateRequestId(),
  };
}

/**
 * Creates a standardized error response envelope
 * @param code - Error code from ApiErrorCodeSchema
 * @param message - Human-readable error message
 * @param requestId - Optional request ID (auto-generated if not provided)
 * @param details - Optional additional error details
 */
export function createErrorResponse(
  code: ApiError["code"],
  message: string,
  requestId?: string,
  details?: Record<string, unknown>
): ApiError {
  return {
    success: false,
    code,
    message,
    requestId: requestId ?? generateRequestId(),
    ...(details && { details }),
  };
}
