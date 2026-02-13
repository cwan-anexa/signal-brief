/**
 * POST /api/digest/generate
 *
 * Unified digest generation endpoint.
 * Requires explicit tracker_id - no implicit tracker creation.
 *
 * Behavior:
 * 1. Check cache first (free if exists)
 * 2. If cache miss AND authenticated user → deduct credits → generate
 * 3. If cache miss AND anonymous → reject (cannot generate without credits)
 * 4. Credit deduction is atomic with generation (rollback on failure)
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
import { deductCredits, getCreditBalance, addCredits } from "@/lib/db/repositories/credit-repository";
import { hasEnoughCredits, CREDIT_COSTS } from "@/lib/tier/limits";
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
    // For user-owned trackers, check credits first but don't deduct yet
    // (At this point, we know actor is authenticated)
    const requiredCredits = CREDIT_COSTS.manual_refresh;
    let shouldChargeCredits = false;

    if (tracker.owner_user_id) {
      // User-owned tracker - requires credits
      const balance = await getCreditBalance(supabase, actor.userId);
      if (!balance) {
        return NextResponse.json(
          createErrorResponse(
            "INTERNAL_ERROR",
            "Failed to check credit balance",
            requestId
          ),
          { status: 500 }
        );
      }

      if (!hasEnoughCredits(balance.remaining, requiredCredits)) {
        log.warn(
          { required: requiredCredits, available: balance.remaining },
          "insufficient_credits"
        );
        return NextResponse.json(
          {
            error: `Insufficient credits. Required: ${requiredCredits}, Available: ${balance.remaining}`,
            credits_required: requiredCredits,
            credits_available: balance.remaining,
          },
          { status: 402 } // Payment Required
        );
      }

      // User has enough credits - will charge after successful generation
      shouldChargeCredits = true;
      log.info(
        { tracker_id, credits_required: requiredCredits, balance: balance.remaining },
        "credit_check_passed_will_charge_after_generation"
      );
    } else if (!tracker.owner_user_id) {
      // Curated tracker (no owner) - free for authenticated users
      log.info({ tracker_id, user_id: actor.userId }, "curated_tracker_generation_free");
    }

    // Generate digest FIRST (before charging)
    const result = await getOrGenerateDigest({
      trackerId: tracker_id,
      runDate,
      requestId,
    });

    // Generation succeeded - now deduct credits atomically
    // (At this point, we know actor is authenticated)
    let deductionResult: { success: boolean; new_balance: number; transaction_id: string | null; error?: string } | null = null;

    if (shouldChargeCredits) {
      deductionResult = await deductCredits(
        supabase,
        actor.userId,
        "manual_refresh",
        tracker_id,
        {
          tracker_title: tracker.title,
          digest_id: result.digest.id,
          requested_at: new Date().toISOString(),
        }
      );

      if (!deductionResult.success) {
        // Generation succeeded but payment failed
        // User gets the digest, we log the payment failure for follow-up
        log.error(
          new Error(deductionResult.error || "Credit deduction failed after successful generation"),
          {
            tracker_id,
            digest_id: result.digest.id,
            credits_owed: requiredCredits,
          },
          "credit_deduction_failed_after_generation"
        );

        captureException(new Error("Payment failed after digest generation"), {
          feature: "digest_generation",
          endpoint: "/api/digest/generate",
          userId: actor.userId,
          trackerId: tracker_id,
          digestId: result.digest.id,
          creditsOwed: requiredCredits,
        });

        // Continue to return the digest - payment can be retried separately
      } else {
        log.info(
          {
            tracker_id,
            digest_id: result.digest.id,
            credits_deducted: requiredCredits,
            new_balance: deductionResult.new_balance,
          },
          "credits_deducted_after_successful_generation"
        );
      }
    }

    // Transform to API response format
    const content = result.digest.content as any;
    const settings = tracker.settings as any;

    const digestResponse: DigestResponse = {
      id: result.digest.id,
      trackerId: tracker.id,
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
    // (At this point, we know actor is authenticated)
    let creditsRemaining = 0;
    let creditsDeducted = 0;

    if (deductionResult?.success) {
      creditsRemaining = deductionResult.new_balance;
      creditsDeducted = requiredCredits;
    } else if (shouldChargeCredits) {
      // Deduction failed - get current balance for response
      const balance = await getCreditBalance(supabase, actor.userId);
      creditsRemaining = balance?.remaining ?? 0;
      creditsDeducted = 0; // Payment failed, so no credits were actually deducted
    } else {
      // Curated tracker - get current balance for response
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
        paymentStatus: shouldChargeCredits ? (deductionResult?.success ? "success" : "failed") : "not_required",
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
