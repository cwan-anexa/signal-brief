import { NextRequest, NextResponse } from "next/server";
import { createSuccessResponse, generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { clientEnv, serverEnv } from "@/lib/env";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";
import { getSupabaseServerClient } from "@/lib/db/client";
import { getRedisClient } from "@/lib/redis";

export const dynamic = "force-dynamic";

const SERVICE_TIMEOUT_MS = 5000;

type ServiceStatus =
  | { status: "ok" }
  | { status: "error"; message: string }
  | { status: "unconfigured" };

/** Wraps a promise with a timeout, resolving to an error status on timeout. */
async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string,
): Promise<T> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs),
  );
  return Promise.race([promise, timeout]);
}

async function checkDatabase(): Promise<ServiceStatus> {
  try {
    const supabase = getSupabaseServerClient();
    const query = Promise.resolve(
      supabase.from("profiles").select("user_id").limit(1),
    );
    const result = await withTimeout(
      query,
      SERVICE_TIMEOUT_MS,
      "Database ping timed out",
    );
    if (result.error) return { status: "error", message: result.error.message };
    return { status: "ok" };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Unknown database error",
    };
  }
}

async function checkRedis(): Promise<ServiceStatus> {
  const redis = getRedisClient();
  if (!redis) return { status: "unconfigured" };
  try {
    await withTimeout(redis.ping(), SERVICE_TIMEOUT_MS, "Redis ping timed out");
    return { status: "ok" };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Unknown Redis error",
    };
  }
}

/**
 * Health check endpoint - verifies app is running, env vars are loaded,
 * and connectivity to Supabase (DB) and Upstash Redis.
 * GET /api/health
 *
 * Returns 200 if all configured services are healthy, 503 if any are degraded.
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

    // Run service connectivity checks in parallel
    const [database, redis] = await Promise.all([
      checkDatabase(),
      checkRedis(),
    ]);

    const services = { database, redis };

    const allHealthy = Object.values(services).every(
      (s) => s.status === "ok" || s.status === "unconfigured",
    );

    const payload = {
      status: allHealthy ? "healthy" : "degraded",
      services,
      timestamp: new Date().toISOString(),
      env: envStatus,
    };

    log.info({ status: payload.status, services }, "request_succeeded");

    return NextResponse.json(createSuccessResponse(payload, requestId), {
      status: allHealthy ? 200 : 503,
    });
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
      { status: 500 },
    );
  }
}
