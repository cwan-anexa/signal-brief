/**
 * POST /api/digest/generate
 *
 * Unified digest generation endpoint.
 * Requires explicit tracker_id - no implicit tracker creation.
 *
 * Behavior:
 * 1. Auth required - anonymous users rejected
 * 2. Check cache first (free if exists)
 * 3. If cache miss → reserve credits → generate → confirm/release
 * 4. Credit reservation is atomic (prevents TOCTOU race conditions)
 *
 * Request body:
 * {
 *   tracker_id: string
 * }
 *
 * Response: DigestResponse with cache hit status and credits info
 */

import { NextRequest, NextResponse } from "next/server";
import {
  DigestResponseSchema,
  type DigestResponse,
} from "@/contracts/digest";
import {
  generateRequestId,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { AiError, AiErrorCode } from "@/lib/ai/errors";
import { getOrGenerateDigest, getCachedDigest } from "@/lib/services/digest-service";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { DatabaseError } from "@/lib/db/repositories/tracker-repository";
import { getActor } from "@/lib/auth/get-user";
import { setSentryRequestContext, captureException } from "@/lib/monitoring/sentry";
import { createServerClient } from "@/lib/supabase/server";
import { reserveCredits, confirmReservation, releaseReservation, getCreditBalance } from "@/lib/db/repositories/credit-repository";
import { CREDIT_COSTS } from "@/lib/tier/limits";
import * as rateLimit from "@/lib/rate-limit";
import { DIGEST_GENERATION_RATE_LIMITS } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

interface GenerateDigestRequest {
  tracker_id: string;
}

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });

  log.info({}, "request_received");

  try {
    const supabase = await createServerClient();
    const actor = await getActor();

    if (actor.actorType === "user") {
      setSentryRequestContext({
        requestId,
        path: request.nextUrl.pathname,
        method: request.method,
        userId: actor.userId,
      });
    }

    log.info(
      {
        actorType: actor.actorType,
        actorId: actor.actorType === "user" ? actor.userId : actor.anonId,
      },
      "actor_identified"
    );

    // Authentication required - anonymous users cannot generate digests
    if (actor.actorType !== "user") {
      log.warn(
        { actorType: actor.actorType, anonId: actor.actorType === "anon" ? actor.anonId : null },
        "anonymous_user_attempted_generation"
      );
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "You must be signed in to generate digests. Sign up for free to get started.",
          requestId
        ),
        { status: 401 }
      );
    }

    // Check rate limit BEFORE any processing
    const rateLimitStatus = await rateLimit.checkRateLimit(
      actor,
      "digest",
      DIGEST_GENERATION_RATE_LIMITS
    );

    if (rateLimitStatus.exceeded) {
      log.warn(
        {
          user_id: actor.userId,
          used: rateLimitStatus.used,
          limit: rateLimitStatus.limit,
        },
        "rate_limit_exceeded"
      );

      return NextResponse.json(
        createErrorResponse(
          "RATE_LIMITED",
          `Rate limit exceeded. You have generated ${rateLimitStatus.used} digests today. Limit: ${rateLimitStatus.limit}.`,
          requestId
        ),
        { status: 429 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const { tracker_id } = body as GenerateDigestRequest;

    // Input validation: tracker_id required
    if (!tracker_id) {
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "tracker_id is required",
          requestId
        ),
        { status: 400 }
      );
    }

    // Input validation: tracker_id must be a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(tracker_id)) {
      log.warn(
        {
          tracker_id,
          user_id: actor.userId,
        },
        "invalid_tracker_id_format"
      );

      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "tracker_id must be a valid UUID",
          requestId
        ),
        { status: 400 }
      );
    }

    // Load tracker
    const tracker = await trackerRepo.findById(supabase, tracker_id);

    if (!tracker) {
      log.warn({ tracker_id }, "tracker_not_found");
      return NextResponse.json(
        createErrorResponse(
          "NOT_FOUND",
          `Tracker with ID "${tracker_id}" not found`,
          requestId
        ),
        { status: 404 }
      );
    }

    if (!tracker.is_active) {
      log.warn({ tracker_id }, "tracker_inactive");
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "Tracker is inactive",
          requestId
        ),
        { status: 400 }
      );
    }

    // Check ownership for user-owned trackers
    // (At this point, we know actor is authenticated due to check above)
    if (tracker.owner_user_id && tracker.owner_user_id !== actor.userId) {
      log.warn({ tracker_id, user_id: actor.userId }, "unauthorized_tracker_access");
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "You don't have permission to generate this tracker",
          requestId
        ),
        { status: 403 }
      );
    }

    log.info(
      {
        trackerId: tracker.id,
        trackerTitle: tracker.title,
      },
      "tracker_loaded"
    );

    // Check cache first - free for everyone
    const runDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const cached = await getCachedDigest(tracker_id, runDate);

    if (cached) {
      // Record rate limit for cache hits too (prevent enumeration attacks)
      rateLimit.recordAttempt(actor, "digest", rateLimitStatus.tier);

      log.info(
        {
          digest_id: cached.id,
          cache_hit: true,
        },
        "cache_hit_no_generation_needed"
      );

      // Transform cached digest to API response
      const content = cached.content as any;
      const settings = tracker.settings as any;

      const digestResponse: DigestResponse = {
        id: cached.id,
        trackerId: tracker.id,
        trackerTitle: content?.trackerTitle ?? tracker.title,
        trackerDescription: content?.trackerDescription ?? tracker.description ?? undefined,
        developments: content?.developments ?? [],
        generatedAt: content?.generatedAt ?? cached.created_at,
        topics: settings?.topics ?? [],
        locale: {
          country: settings?.locale?.country?.toUpperCase() ?? "US",
          region: settings?.locale?.region,
        },
        timeframe: settings?.timeframe ?? "today",
        summary: content?.summary,
      };

      const validatedResponse = DigestResponseSchema.safeParse(digestResponse);

      if (!validatedResponse.success) {
        log.error(
          validatedResponse.error,
          { tracker_id },
          "cached_digest_schema_validation_failed"
        );

        return NextResponse.json(
          createErrorResponse(
            "SCHEMA_MISMATCH",
            "Cached digest does not match response schema",
            requestId
          ),
          { status: 500 }
        );
      }

      // Get current credit balance for response
      // (At this point, we know actor is authenticated)
      const balance = await getCreditBalance(supabase, actor.userId);
      const creditsRemaining = balance?.remaining ?? 0;

      return NextResponse.json({
        ...createSuccessResponse(validatedResponse.data, requestId),
        cache_hit: true,
        credits_deducted: 0,
        credits_remaining: creditsRemaining,
      });
    }

    // Cache miss - need to generate
    // For user-owned trackers, reserve credits BEFORE generation
    // (At this point, we know actor is authenticated)
    const requiredCredits = CREDIT_COSTS.manual_refresh;
    let reservationId: string | null = null;

    if (tracker.owner_user_id) {
      // User-owned tracker - reserve credits atomically
      const reservation = await reserveCredits(
        supabase,
        actor.userId,
        "manual_refresh",
        tracker_id,
        {
          tracker_title: tracker.title,
          requested_at: new Date().toISOString(),
        }
      );

      if (!reservation.success) {
        log.warn(
          { required: requiredCredits, available: reservation.credits_available, error: reservation.error },
          "insufficient_credits"
        );
        return NextResponse.json(
          {
            error: reservation.error || `Insufficient credits. Required: ${requiredCredits}`,
            credits_required: requiredCredits,
            credits_available: reservation.credits_available,
          },
          { status: 402 } // Payment Required
        );
      }

      reservationId = reservation.reservation_id;
      log.info(
        {
          tracker_id,
          reservation_id: reservationId,
          credits_reserved: requiredCredits,
          credits_available: reservation.credits_available,
        },
        "credits_reserved_for_generation"
      );
    } else {
      // Curated tracker (no owner) - free for authenticated users
      log.info({ tracker_id, user_id: actor.userId }, "curated_tracker_generation_free");
    }

    // Generate digest (credits are reserved, preventing concurrent overspend)
    let result;
    try {
      result = await getOrGenerateDigest({
        trackerId: tracker_id,
        runDate,
        requestId,
      });
    } catch (genError) {
      // Generation failed - release reservation to return credits
      if (reservationId) {
        const releaseResult = await releaseReservation(
          supabase,
          reservationId,
          genError instanceof Error ? genError.message : "generation_failed"
        );

        log.info(
          {
            tracker_id,
            reservation_id: reservationId,
            credits_released: releaseResult.credits_released,
          },
          "credits_released_after_generation_failure"
        );
      }

      // Re-throw to be handled by outer catch
      throw genError;
    }

    // Generation succeeded - confirm reservation (converts reserved → deducted)
    let confirmResult: { success: boolean; new_balance: number; credits_deducted: number; transaction_id: string | null; error?: string } | null = null;

    if (reservationId) {
      confirmResult = await confirmReservation(
        supabase,
        reservationId,
        {
          digest_id: result.digest.id,
          cache_hit: result.cacheHit,
        }
      );

      if (!confirmResult.success) {
        // Reservation confirm failed (e.g., expired) - log but return digest
        log.error(
          new Error(confirmResult.error || "Reservation confirm failed"),
          {
            tracker_id,
            reservation_id: reservationId,
            digest_id: result.digest.id,
            credits_owed: requiredCredits,
          },
          "credit_reservation_confirm_failed"
        );

        captureException(new Error("Credit reservation confirm failed after digest generation"), {
          feature: "digest_generation",
          endpoint: "/api/digest/generate",
          userId: actor.userId,
          trackerId: tracker_id,
          digestId: result.digest.id,
          reservationId,
          creditsOwed: requiredCredits,
        });
      } else {
        log.info(
          {
            tracker_id,
            reservation_id: reservationId,
            digest_id: result.digest.id,
            credits_deducted: confirmResult.credits_deducted,
            new_balance: confirmResult.new_balance,
          },
          "credits_confirmed_after_successful_generation"
        );
      }
    }

    // Transform to API response format
    const content = result.digest.content as any;
    const settings = tracker.settings as any;

    const digestResponse: DigestResponse = {
      id: result.digest.id,
      trackerId: tracker.id,
      trackerTitle: content?.trackerTitle ?? tracker.title,
      trackerDescription: content?.trackerDescription ?? tracker.description ?? undefined,
      developments: content?.developments ?? [],
      generatedAt: content?.generatedAt ?? result.digest.created_at,
      topics: settings?.topics ?? [],
      locale: {
        country: settings?.locale?.country?.toUpperCase() ?? "US",
        region: settings?.locale?.region,
      },
      timeframe: settings?.timeframe ?? "today",
      summary: content?.summary,
    };

    // Validate response
    const validatedResponse = DigestResponseSchema.safeParse(digestResponse);

    if (!validatedResponse.success) {
      log.error(
        validatedResponse.error,
        { tracker_id },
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

    // Get final credit balance for response
    let creditsRemaining = 0;
    let creditsDeducted = 0;

    if (confirmResult?.success) {
      creditsRemaining = confirmResult.new_balance;
      creditsDeducted = confirmResult.credits_deducted;
    } else {
      // No reservation, confirm failed, or curated tracker - get current balance
      const balance = await getCreditBalance(supabase, actor.userId);
      creditsRemaining = balance?.remaining ?? 0;
    }

    // Record rate limit attempt AFTER successful generation
    // Only count actual generations (not cache hits) to be fair
    if (!result.cacheHit) {
      rateLimit.recordAttempt(actor, "digest", rateLimitStatus.tier);
    }

    log.info(
      {
        digestId: result.digest.id,
        trackerId: tracker.id,
        developmentCount: validatedResponse.data.developments.length,
        cacheHit: result.cacheHit,
        creditsDeducted,
        paymentStatus: reservationId ? (confirmResult?.success ? "success" : "failed") : "not_required",
      },
      "request_succeeded"
    );

    return NextResponse.json({
      ...createSuccessResponse(validatedResponse.data, requestId),
      cache_hit: result.cacheHit,
      credits_deducted: creditsDeducted,
      credits_remaining: creditsRemaining,
    });
  } catch (error) {
    captureException(error, {
      feature: "digest_generation",
      endpoint: "/api/digest/generate",
    });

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
