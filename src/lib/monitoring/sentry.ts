/**
 * Sentry monitoring utilities
 *
 * Centralized helpers for error tracking with Sentry.
 * Ensures consistent context (requestId, userId, etc.) across all captured errors.
 */

import * as Sentry from "@sentry/nextjs";

/**
 * Set request context for Sentry error tracking
 *
 * Call this at the start of each API route to ensure all errors
 * captured during the request include the requestId and other metadata.
 *
 * @param requestId - Unique identifier for this request
 * @param path - Request path (e.g., "/api/digest/generate")
 * @param method - HTTP method (e.g., "POST")
 * @param userId - Optional authenticated user ID
 *
 * @example
 * ```ts
 * export async function POST(request: NextRequest) {
 *   const requestId = generateRequestId();
 *   setSentryRequestContext({ requestId, path: request.nextUrl.pathname, method: request.method });
 *
 *   // ... rest of handler
 * }
 * ```
 */
export function setSentryRequestContext({
  requestId,
  path,
  method,
  userId,
}: {
  requestId: string;
  path: string;
  method: string;
  userId?: string;
}) {
  // Set as tag for easy filtering in Sentry UI
  Sentry.setTag("request_id", requestId);

  // Set as context for detailed view
  Sentry.setContext("request", {
    requestId,
    path,
    method,
  });

  // Set user context if available
  if (userId) {
    Sentry.setUser({ id: userId });
  }
}

/**
 * Capture an exception with Sentry
 *
 * Wrapper around Sentry.captureException that ensures consistent error reporting.
 * Use this instead of calling Sentry.captureException directly.
 *
 * @param error - The error to capture
 * @param context - Additional context to attach to the error
 *
 * @example
 * ```ts
 * try {
 *   await dangerousOperation();
 * } catch (error) {
 *   captureException(error, { feature: "digest_generation", trackerId });
 *   throw error; // Re-throw if you want the error to propagate
 * }
 * ```
 */
export function captureException(
  error: unknown,
  context?: Record<string, unknown>
) {
  if (context) {
    Sentry.setContext("additional", context);
  }

  Sentry.captureException(error);
}

/**
 * Clear Sentry context
 *
 * Call this at the end of a request to prevent context bleed
 * between requests (especially important in serverless environments).
 *
 * Note: In Next.js App Router, this is usually not needed as each
 * request runs in isolation. But it's good practice for long-running
 * processes or background jobs.
 */
export function clearSentryContext() {
  Sentry.setUser(null);
  Sentry.setContext("request", null);
  Sentry.setContext("additional", null);
}
