"use server";

/**
 * Server Actions for Digest Generation
 *
 * Replaces HTTP endpoint /api/digest/generate with type-safe server actions.
 * Cannot be called externally - only from server components or client components.
 */

import {
  DigestResponseSchema,
  type DigestResponse,
} from "@/contracts/digest";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { AiError, AiErrorCode } from "@/lib/ai/errors";
import { getCachedDigest } from "@/lib/services/digest-service";
import {
  generateDigestWithContext,
  DigestGenerationError,
  GenerationErrorCode,
} from "@/lib/services/digest-generation-service";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { DatabaseError } from "@/lib/db/repositories/tracker-repository";
import { getActor } from "@/lib/auth/get-user";
import { setSentryRequestContext, captureException } from "@/lib/monitoring/sentry";
import { createServerClient } from "@/lib/supabase/server";
import {
  reserveCredits,
  confirmReservation,
  releaseReservation,
  getCreditBalance,
} from "@/lib/db/repositories/credit-repository";
import { CREDIT_COSTS } from "@/lib/tier/limits";
import * as rateLimit from "@/lib/rate-limit";
import { DIGEST_GENERATION_RATE_LIMITS } from "@/lib/rate-limit";
import { extractDigestSettingsWithFallback } from "@/lib/services/settings-extractor";
import {
  type DigestContent,
  isValidDigestContent,
} from "@/lib/db/types/digest-types";

/**
 * Result type for digest generation action
 */
export type GenerateDigestResult =
  | {
      success: true;
      data: DigestResponse;
      cache_hit: boolean;
      credits_deducted: number;
      credits_remaining: number;
      requestId: string;
    }
  | {
      success: false;
      error: string;
      code:
        | "UNAUTHORIZED"
        | "RATE_LIMITED"
        | "BAD_REQUEST"
        | "NOT_FOUND"
        | "FORBIDDEN"
        | "INSUFFICIENT_CREDITS"
        | "SCHEMA_MISMATCH"
        | "INTERNAL_ERROR"
        | "UPSTREAM_ERROR";
      requestId: string;
      credits_required?: number;
      credits_available?: number;
      validationErrors?: Record<string, string[]>;
    };

/**
 * Generate digest for a tracker (Server Action)
 *
 * @param trackerId - UUID of the tracker
 * @returns Result with digest data or error
 */
export async function generateDigestAction(
  trackerId: string
): Promise<GenerateDigestResult> {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "SERVER_ACTION",
    path: "generateDigestAction",
  });

  setSentryRequestContext({
    requestId,
    path: "generateDigestAction",
    method: "SERVER_ACTION",
  });

  log.info({}, "action_invoked");

  try {
    const supabase = await createServerClient();
    const actor = await getActor();

    if (actor.actorType === "user") {
      setSentryRequestContext({
        requestId,
        path: "generateDigestAction",
        method: "SERVER_ACTION",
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

    // Authentication required
    if (actor.actorType !== "user") {
      log.warn(
        {
          actorType: actor.actorType,
          anonId: actor.actorType === "anon" ? actor.anonId : null,
        },
        "anonymous_user_attempted_generation"
      );
      return {
        success: false,
        error: "You must be signed in to generate digests. Sign up for free to get started.",
        code: "UNAUTHORIZED",
        requestId,
      };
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

      return {
        success: false,
        error: `Rate limit exceeded. You have generated ${rateLimitStatus.used} digests today. Limit: ${rateLimitStatus.limit}.`,
        code: "RATE_LIMITED",
        requestId,
      };
    }

    // Input validation: tracker_id required
    if (!trackerId) {
      return {
        success: false,
        error: "tracker_id is required",
        code: "BAD_REQUEST",
        requestId,
      };
    }

    // Input validation: tracker_id must be a valid UUID
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(trackerId)) {
      log.warn(
        {
          tracker_id: trackerId,
          user_id: actor.userId,
        },
        "invalid_tracker_id_format"
      );

      return {
        success: false,
        error: "tracker_id must be a valid UUID",
        code: "BAD_REQUEST",
        requestId,
      };
    }

    // Check cache first - free for everyone (optimization to avoid credit reservation)
    const runDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const cached = await getCachedDigest(trackerId, runDate);

    if (cached) {
      // Cache hit - load tracker for response transformation
      // Note: We still validate ownership to prevent unauthorized access to cached digests
      const tracker = await trackerRepo.findById(supabase, trackerId);

      if (!tracker) {
        log.warn({ tracker_id: trackerId }, "tracker_not_found_for_cached_digest");
        return {
          success: false,
          error: `Tracker with ID "${trackerId}" not found`,
          code: "NOT_FOUND",
          requestId,
        };
      }

      // Check ownership for user-owned trackers (prevent unauthorized cache access)
      if (tracker.owner_user_id && tracker.owner_user_id !== actor.userId) {
        log.warn(
          { tracker_id: trackerId, user_id: actor.userId },
          "unauthorized_cached_digest_access"
        );
        return {
          success: false,
          error: "You don't have permission to access this tracker",
          code: "FORBIDDEN",
          requestId,
        };
      }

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
      // Type-safe casting with runtime validation
      if (!isValidDigestContent(cached.content)) {
        throw new Error(`Invalid digest content structure for cached digest ${cached.id}`);
      }
      const content = cached.content as DigestContent;

      // Extract settings using unified extractor with fallback for legacy format
      const normalized = extractDigestSettingsWithFallback(
        tracker.settings,
        tracker.description
      );

      const digestResponse: DigestResponse = {
        id: cached.id,
        trackerId: tracker.id,
        trackerTitle: content?.trackerTitle ?? tracker.title,
        trackerDescription:
          content?.trackerDescription ?? (normalized.trackerDescription || undefined),
        developments: content?.developments ?? [],
        generatedAt: content?.generatedAt ?? cached.created_at,
        topics: normalized.topics,
        geographicFocus:
          normalized.enrichedContext.geographicFocus ??
          (normalized.locale.region
            ? `${normalized.locale.country}:${normalized.locale.region}`
            : normalized.locale.country),
        timeframe: normalized.timeframe,
        summary: content?.summary as
          | string
          | { bottomLine: string; whyItMatters: string; actionNeeded: string; whatToWatch: string }
          | undefined,
      };

      const validatedResponse = DigestResponseSchema.safeParse(digestResponse);

      if (!validatedResponse.success) {
        log.error(
          validatedResponse.error,
          { tracker_id: trackerId },
          "cached_digest_schema_validation_failed"
        );

        return {
          success: false,
          error: "Cached digest does not match response schema",
          code: "SCHEMA_MISMATCH",
          requestId,
        };
      }

      // Get current credit balance for response
      const balance = await getCreditBalance(supabase, actor.userId);
      const creditsRemaining = balance?.remaining ?? 0;

      return {
        success: true,
        data: validatedResponse.data,
        cache_hit: true,
        credits_deducted: 0,
        credits_remaining: creditsRemaining,
        requestId,
      };
    }

    // Cache miss - need to generate
    // First, load tracker to determine if credit reservation is needed
    const tracker = await trackerRepo.findById(supabase, trackerId);

    if (!tracker) {
      log.warn({ tracker_id: trackerId }, "tracker_not_found");
      return {
        success: false,
        error: `Tracker with ID "${trackerId}" not found`,
        code: "NOT_FOUND",
        requestId,
      };
    }

    // Check if this is the user's first brief (free)
    const { data: profile } = await supabase
      .from("profiles")
      .select("first_brief_used, subscription_tier")
      .eq("user_id", actor.userId)
      .single();

    const isFirstBriefFree = !profile?.first_brief_used;

    // For user-owned trackers, reserve credits BEFORE generation (unless first brief)
    const requiredCredits = CREDIT_COSTS.manual_refresh;
    let reservationId: string | null = null;

    if (tracker.owner_user_id && !isFirstBriefFree) {
      // User-owned tracker - reserve credits atomically
      const reservation = await reserveCredits(
        supabase,
        actor.userId,
        "manual_refresh",
        trackerId,
        {
          tracker_title: tracker.title,
          requested_at: new Date().toISOString(),
        }
      );

      if (!reservation.success) {
        log.warn(
          {
            required: requiredCredits,
            available: reservation.credits_available,
            error: reservation.error,
          },
          "insufficient_credits"
        );
        return {
          success: false,
          error:
            reservation.error ||
            `Insufficient credits. Required: ${requiredCredits}`,
          code: "INSUFFICIENT_CREDITS",
          credits_required: requiredCredits,
          credits_available: reservation.credits_available,
          requestId,
        };
      }

      reservationId = reservation.reservation_id;
      log.info(
        {
          tracker_id: trackerId,
          reservation_id: reservationId,
          credits_reserved: requiredCredits,
          credits_available: reservation.credits_available,
        },
        "credits_reserved_for_generation"
      );
    } else if (tracker.owner_user_id && isFirstBriefFree) {
      // First brief is free - no reservation needed
      log.info(
        { tracker_id: trackerId, user_id: actor.userId },
        "first_brief_free_no_reservation"
      );
    } else {
      // Curated tracker (no owner) - free for authenticated users
      log.info(
        { tracker_id: trackerId, user_id: actor.userId },
        "curated_tracker_generation_free"
      );
    }

    // Generate digest using core service (credits are reserved, preventing concurrent overspend)
    let result;
    try {
      result = await generateDigestWithContext(trackerId, runDate, {
        actor,
        supabase,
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
            tracker_id: trackerId,
            reservation_id: reservationId,
            credits_released: releaseResult.credits_released,
          },
          "credits_released_after_generation_failure"
        );
      }

      // Handle DigestGenerationError from core service
      if (genError instanceof DigestGenerationError) {
        switch (genError.code) {
          case GenerationErrorCode.TRACKER_NOT_FOUND:
            return {
              success: false,
              error: genError.message,
              code: "NOT_FOUND",
              requestId,
            };
          case GenerationErrorCode.TRACKER_FORBIDDEN:
            return {
              success: false,
              error: genError.message,
              code: "FORBIDDEN",
              requestId,
            };
          case GenerationErrorCode.TRACKER_INACTIVE:
          case GenerationErrorCode.TRACKER_MISSING_DESCRIPTION:
            return {
              success: false,
              error: genError.message,
              code: "BAD_REQUEST",
              requestId,
            };
          case GenerationErrorCode.DATABASE_ERROR:
            return {
              success: false,
              error: "Database error occurred",
              code: "INTERNAL_ERROR",
              requestId,
            };
          case GenerationErrorCode.AI_ERROR:
            // Let it fall through to be handled by outer catch as AiError
            throw genError.cause || genError;
        }
      }

      // Re-throw to be handled by outer catch
      throw genError;
    }

    // Generation succeeded - confirm reservation (converts reserved → deducted)
    let confirmResult: {
      success: boolean;
      new_balance: number;
      credits_deducted: number;
      transaction_id: string | null;
      error?: string;
    } | null = null;

    if (reservationId) {
      confirmResult = await confirmReservation(supabase, reservationId, {
        digest_id: result.digest.id,
        cache_hit: result.cacheHit,
      });

      if (!confirmResult.success) {
        // Reservation confirm failed (e.g., expired) - log but return digest
        log.error(
          new Error(confirmResult.error || "Reservation confirm failed"),
          {
            tracker_id: trackerId,
            reservation_id: reservationId,
            digest_id: result.digest.id,
            credits_owed: requiredCredits,
          },
          "credit_reservation_confirm_failed"
        );

        captureException(
          new Error(
            "Credit reservation confirm failed after digest generation"
          ),
          {
            feature: "digest_generation",
            action: "generateDigestAction",
            userId: actor.userId,
            trackerId,
            digestId: result.digest.id,
            reservationId,
            creditsOwed: requiredCredits,
          }
        );
      } else {
        log.info(
          {
            tracker_id: trackerId,
            reservation_id: reservationId,
            digest_id: result.digest.id,
            credits_deducted: confirmResult.credits_deducted,
            new_balance: confirmResult.new_balance,
          },
          "credits_confirmed_after_successful_generation"
        );
      }
    }

    // If this was the first brief (free), set the flag after successful generation
    if (isFirstBriefFree && tracker.owner_user_id) {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ first_brief_used: true })
        .eq("user_id", actor.userId);

      if (updateError) {
        log.error(
          updateError,
          { user_id: actor.userId, digest_id: result.digest.id },
          "failed_to_set_first_brief_used_flag"
        );
        // Don't fail the request - digest was generated successfully
      } else {
        log.info(
          { user_id: actor.userId, digest_id: result.digest.id },
          "first_brief_used_flag_set"
        );
      }
    }

    // Transform to API response format
    // Type-safe casting with runtime validation
    if (!isValidDigestContent(result.digest.content)) {
      throw new Error(`Invalid digest content structure for digest ${result.digest.id}`);
    }
    const content = result.digest.content as DigestContent;

    // Extract settings using unified extractor with fallback for legacy format
    const normalized = extractDigestSettingsWithFallback(
      result.tracker.settings,
      result.tracker.description
    );

    const digestResponse: DigestResponse = {
      id: result.digest.id,
      trackerId: result.tracker.id,
      trackerTitle: content?.trackerTitle ?? result.tracker.title,
      trackerDescription:
        content?.trackerDescription ?? (normalized.trackerDescription || undefined),
      developments: content?.developments ?? [],
      generatedAt: content?.generatedAt ?? result.digest.created_at,
      topics: normalized.topics,
      geographicFocus:
        normalized.enrichedContext.geographicFocus ??
        (normalized.locale.region
          ? `${normalized.locale.country}:${normalized.locale.region}`
          : normalized.locale.country),
      timeframe: normalized.timeframe,
      summary: content?.summary as
        | string
        | { bottomLine: string; whyItMatters: string; actionNeeded: string; whatToWatch: string }
        | undefined,
    };

    // Validate response
    const validatedResponse = DigestResponseSchema.safeParse(digestResponse);

    if (!validatedResponse.success) {
      log.error(
        validatedResponse.error,
        { tracker_id: trackerId },
        "schema_validation_failed"
      );

      return {
        success: false,
        error: "Generated digest does not match response schema",
        code: "SCHEMA_MISMATCH",
        validationErrors: validatedResponse.error.flatten().fieldErrors,
        requestId,
      };
    }

    // Get final credit balance for response
    let creditsRemaining = 0;
    let creditsDeducted = 0;

    if (isFirstBriefFree && tracker.owner_user_id) {
      // First brief was free - no credits deducted
      const balance = await getCreditBalance(supabase, actor.userId);
      creditsRemaining = balance?.remaining ?? 0;
      creditsDeducted = 0;
    } else if (confirmResult?.success) {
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
        trackerId: result.tracker.id,
        developmentCount: validatedResponse.data.developments.length,
        cacheHit: result.cacheHit,
        creditsDeducted,
        paymentStatus: reservationId
          ? confirmResult?.success
            ? "success"
            : "failed"
          : "not_required",
      },
      "action_succeeded"
    );

    return {
      success: true,
      data: validatedResponse.data,
      cache_hit: result.cacheHit,
      credits_deducted: creditsDeducted,
      credits_remaining: creditsRemaining,
      requestId,
    };
  } catch (error) {
    captureException(error, {
      feature: "digest_generation",
      action: "generateDigestAction",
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

      return {
        success: false,
        error: "Database error occurred",
        code: "INTERNAL_ERROR",
        requestId,
      };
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
          return {
            success: false,
            error: error.message,
            code: "RATE_LIMITED",
            requestId,
          };

        case AiErrorCode.TIMEOUT:
        case AiErrorCode.UPSTREAM_5XX:
          return {
            success: false,
            error: error.message,
            code: "UPSTREAM_ERROR",
            requestId,
          };

        case AiErrorCode.BAD_REQUEST:
          return {
            success: false,
            error: error.message,
            code: "BAD_REQUEST",
            requestId,
          };

        case AiErrorCode.AUTH:
          return {
            success: false,
            error: "Service configuration error. Please contact support.",
            code: "INTERNAL_ERROR",
            requestId,
          };

        default:
          return {
            success: false,
            error: error.message,
            code: "INTERNAL_ERROR",
            requestId,
          };
      }
    }

    log.error(error, {}, "action_failed");

    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
      code: "INTERNAL_ERROR",
      requestId,
    };
  }
}
