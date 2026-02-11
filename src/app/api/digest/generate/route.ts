import { NextRequest, NextResponse } from "next/server";
import {
  DigestRequestSchema,
  DigestResponseSchema,
  type DigestRequest,
  type DigestResponse,
} from "@/contracts/digest";
import {
  generateRequestId,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { AiError, AiErrorCode } from "@/lib/ai/errors";
import { getOrGenerateDigest } from "@/lib/services/digest-service";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { DatabaseError } from "@/lib/db/repositories/tracker-repository";
import { getActor } from "@/lib/auth/get-user";
import { setSentryRequestContext, captureException } from "@/lib/monitoring/sentry";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60; // Increased for AI generation

/**
 * Helper to find or create a tracker for the given settings
 *
 * Strategy:
 * - Creates a deterministic title from topics
 * - For authenticated users: finds existing tracker with same title for that user
 * - For anonymous users: finds existing tracker with same title (global)
 * - If not found, creates new tracker with appropriate ownership
 * - Allows cache hits across sessions for same settings
 */
async function findOrCreateTracker(
  supabase: any,
  topics: string[],
  locale: DigestRequest["locale"],
  timeframe: DigestRequest["timeframe"],
  maxStories: number,
  userId: string | null
): Promise<trackerRepo.Tracker> {
  // Create deterministic title from topics
  const title = topics.length === 1
    ? topics[0]
    : topics.length === 2
      ? `${topics[0]} and ${topics[1]}`
      : `${topics.slice(0, -1).join(", ")}, and ${topics[topics.length - 1]}`;

  // Try to find existing tracker with same title for this user
  // For authenticated users: search their trackers
  // For anonymous users: search unowned trackers
  const allTrackers = await trackerRepo.findByUserId(supabase, userId);
  const existing = allTrackers.find((t) => t.title === title);

  if (existing) {
    return existing;
  }

  // Create new tracker with ownership
  return trackerRepo.create(supabase, {
    title,
    description: `Tracking ${topics.join(", ")}`,
    template_type: "daily_digest",
    settings: {
      topics,
      locale: `${locale.country}-${locale.region ?? "US"}`,
      timeframe,
      maxStories,
    },
    is_active: true,
    owner_user_id: userId, // Set userId for authenticated users, null for anonymous
  });
}

/**
 * POST /api/digest/generate
 * Generates a news digest based on user preferences
 *
 * Now uses database-backed cache-first logic:
 * 1. Find or create tracker for settings
 * 2. Check cache (findByTrackerAndDate)
 * 3. If hit → return cached digest
 * 4. If miss → generate → save → return
 */
export async function POST(request: NextRequest) {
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
    // Create Supabase client
    const supabase = await createServerClient();

    // Get actor (authenticated user or anonymous)
    const actor = await getActor();

    // Update Sentry user context if authenticated
    if (actor.actorType === "user") {
      setSentryRequestContext({
        requestId,
        path: request.nextUrl.pathname,
        method: request.method,
        userId: actor.userId,
      });
    }

    // Log actor identity (for monitoring and debugging)
    log.info(
      {
        actorType: actor.actorType,
        actorId: actor.actorType === "user" ? actor.userId : actor.anonId,
      },
      "actor_identified"
    );

    // Parse JSON body
    const body = await request.json();

    // Validate request with Zod
    const parsed = DigestRequestSchema.safeParse(body);

    if (!parsed.success) {
      log.warn(
        { validationErrors: parsed.error.flatten().fieldErrors },
        "request_validation_failed"
      );

      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "Invalid request body",
          requestId,
          {
            validationErrors: parsed.error.flatten().fieldErrors,
          }
        ),
        { status: 400 }
      );
    }

    const { topics, locale, timeframe, maxStories } = parsed.data;

    // Determine userId for tracker ownership
    const userId = actor.actorType === "user" ? actor.userId : null;

    // Step 1: Find or create tracker for these settings
    const tracker = await findOrCreateTracker(supabase, topics, locale, timeframe, maxStories, userId);

    log.info(
      {
        trackerId: tracker.id,
        trackerTitle: tracker.title,
        trackerExists: !!tracker.created_at,
      },
      "tracker_resolved"
    );

    // Step 2: Get or generate digest (cache-first logic)
    const result = await getOrGenerateDigest({
      trackerId: tracker.id,
      runDate: new Date(),
      requestId,
    });

    // Step 3: Transform database digest to API response format
    const content = result.digest.content as any;

    const digestResponse: DigestResponse = {
      id: result.digest.id,
      trackerId: tracker.id,
      developments: content?.developments ?? [],
      generatedAt: content?.generatedAt ?? result.digest.created_at,
      topics,
      locale,
      timeframe,
      summary: content?.summary,
    };

    // Validate response against schema (defensive programming)
    const validatedResponse = DigestResponseSchema.safeParse(digestResponse);

    if (!validatedResponse.success) {
      log.error(
        validatedResponse.error,
        {},
        "schema_validation_failed"
      );

      return NextResponse.json(
        createErrorResponse(
          "SCHEMA_MISMATCH",
          "Generated digest does not match response schema",
          requestId,
          {
            validationErrors: validatedResponse.error.flatten().fieldErrors,
          }
        ),
        { status: 500 }
      );
    }

    log.info(
      {
        digestId: result.digest.id,
        topicCount: topics.length,
        developmentCount: validatedResponse.data.developments.length,
        cacheHit: result.cacheHit,
        locale: locale.country,
        timeframe,
      },
      "request_succeeded"
    );

    // Return success envelope
    // Note: cacheHit is logged but not exposed to client for now
    return NextResponse.json(
      createSuccessResponse(validatedResponse.data, requestId)
    );
  } catch (error) {
    // Capture error in Sentry for all error types
    captureException(error, {
      feature: "digest_generation",
      endpoint: "/api/digest/generate",
    });

    // Handle database errors
    if (error instanceof DatabaseError) {
      log.error(
        error,
        {
          errorCode: error.code,
          errorDetails: error.details,
        },
        "database_error"
      );

      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Database error occurred",
          requestId
        ),
        { status: 500 }
      );
    }

    // Handle AI-specific errors
    if (error instanceof AiError) {
      log.error(
        error,
        {
          errorCode: error.code,
          errorStatus: error.status,
          retryable: error.retryable,
        },
        "ai_generation_failed"
      );

      switch (error.code) {
        case AiErrorCode.RATE_LIMITED:
          return NextResponse.json(
            createErrorResponse("RATE_LIMITED", error.message, requestId),
            { status: 429 }
          );

        case AiErrorCode.TIMEOUT:
          return NextResponse.json(
            createErrorResponse("UPSTREAM_ERROR", error.message, requestId),
            { status: 504 }
          );

        case AiErrorCode.UPSTREAM_5XX:
          return NextResponse.json(
            createErrorResponse("UPSTREAM_ERROR", error.message, requestId),
            { status: 502 }
          );

        case AiErrorCode.BAD_REQUEST:
          return NextResponse.json(
            createErrorResponse("BAD_REQUEST", error.message, requestId),
            { status: 400 }
          );

        case AiErrorCode.AUTH:
          return NextResponse.json(
            createErrorResponse(
              "INTERNAL_ERROR",
              "Service configuration error. Please contact support.",
              requestId
            ),
            { status: 500 }
          );

        default:
          return NextResponse.json(
            createErrorResponse("INTERNAL_ERROR", error.message, requestId),
            { status: 500 }
          );
      }
    }

    // Handle unexpected errors
    log.error(error, {}, "request_failed");

    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Unknown error occurred",
        requestId
      ),
      { status: 500 }
    );
  }
}
