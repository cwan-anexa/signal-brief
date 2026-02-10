import { NextRequest, NextResponse } from "next/server";
import { createSuccessResponse, generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { clientEnv, serverEnv } from "@/lib/env";
import { setSentryRequestContext, captureException } from "@/lib/monitoring/sentry";

export const dynamic = "force-dynamic";

/**
 * Health check endpoint - verifies app is running and env vars are loaded
 * GET /api/health
 *
 * Returns:
 * - status: "ok"
 * - timestamp: ISO timestamp
 * - env: Object indicating presence (not values!) of environment variables
 */
export async function GET(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  // Set Sentry context for error tracking
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });

  log.info({}, "request_received");

  try {
    // Check environment variables are loaded (without exposing values)
    const envStatus = {
      supabase: {
        url: !!clientEnv.NEXT_PUBLIC_SUPABASE_URL,
        publishableKey: !!clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        secretKey: !!serverEnv.SUPABASE_SECRET_KEY,
      },
      openai: {
        apiKey: !!serverEnv.OPENAI_API_KEY,
      },
    };

    const payload = {
      status: "ok",
      timestamp: new Date().toISOString(),
      env: envStatus,
    };

    log.info({ env: envStatus }, "request_succeeded");

    return NextResponse.json(createSuccessResponse(payload, requestId));
  } catch (error) {
    // Capture error in Sentry
    captureException(error, {
      feature: "health_check",
      endpoint: "/api/health",
    });

    log.error(error, {}, "request_failed");

    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message: "Unexpected error",
        requestId,
      },
      { status: 500 }
    );
  }
}
