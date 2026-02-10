import { NextRequest, NextResponse } from "next/server";
import { generateRequestId, createErrorResponse } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { setSentryRequestContext, captureException } from "@/lib/monitoring/sentry";

export const dynamic = "force-dynamic";

/**
 * Test endpoint for verifying Sentry error tracking
 * GET /api/dev/test-sentry
 *
 * This endpoint intentionally throws an error to verify:
 * - Sentry is capturing errors
 * - Request ID is attached to error context
 * - Error appears in Sentry dashboard
 *
 * ⚠️ THIS IS A TEST ENDPOINT - Remove or gate behind auth in production
 */
export async function GET(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  // Set Sentry context for this request
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });

  log.info({}, "test_error_triggered");

  try {
    // Intentionally throw an error to test Sentry
    throw new Error("Test error from Sentry test endpoint");
  } catch (error) {
    // Capture with additional context
    captureException(error, {
      feature: "sentry_test",
      testType: "manual_verification",
    });

    log.error(error, {}, "test_error_captured");

    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        "Test error successfully captured by Sentry. Check your Sentry dashboard.",
        requestId
      ),
      { status: 500 }
    );
  }
}
