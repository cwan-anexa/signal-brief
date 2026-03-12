"use server";

/**
 * Server Actions for Digest Generation
 *
 * Replaces HTTP endpoint /api/digest/generate with type-safe server actions.
 * Cannot be called externally - only from server components or client components.
 */

import type { DigestResponse } from "@/contracts/digest";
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
  deductCredits,
  refundCredits,
  getCreditBalance,
  type DeductCreditsResult,
} from "@/lib/db/repositories/credit-repository";
import { CREDIT_COSTS } from "@/lib/tier/limits";
import * as rateLimit from "@/lib/rate-limit";
import { DIGEST_GENERATION_RATE_LIMITS } from "@/lib/rate-limit";
import { buildDigestResponse } from "@/lib/services/digest-response-factory";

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
      try {
        const digestResponse = buildDigestResponse(cached, tracker);

        // Get current credit balance for response
        const balance = await getCreditBalance(supabase, actor.userId);
        const creditsRemaining = balance?.remaining ?? 0;

        return {
          success: true,
          data: digestResponse,
          cache_hit: true,
          credits_deducted: 0,
          credits_remaining: creditsRemaining,
          requestId,
        };
      } catch (error) {
        log.error(
          error instanceof Error ? error : new Error(String(error)),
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

    // For user-owned trackers, deduct credits BEFORE generation (unless first brief)
    const requiredCredits = CREDIT_COSTS.manual_refresh;
    let deductResult: DeductCreditsResult | null = null;

    if (tracker.owner_user_id && !isFirstBriefFree) {
      // User-owned tracker - deduct credits atomically
      deductResult = await deductCredits(
        supabase,
        actor.userId,
        "manual_refresh",
        trackerId,
        {
          tracker_title: tracker.title,
          requested_at: new Date().toISOString(),
        }
      );

      if (!deductResult.success) {
        log.warn(
          {
            required: requiredCredits,
            error: deductResult.error,
          },
          "insufficient_credits"
        );
        return {
          success: false,
          error:
            deductResult.error ||
            `Insufficient credits. Required: ${requiredCredits}`,
          code: "INSUFFICIENT_CREDITS",
          credits_required: requiredCredits,
          credits_available: deductResult.new_balance,
          requestId,
        };
      }

      log.info(
        {
          tracker_id: trackerId,
          transaction_id: deductResult.transaction_id,
          credits_deducted: requiredCredits,
          new_balance: deductResult.new_balance,
        },
        "credits_deducted_for_generation"
      );
    } else if (tracker.owner_user_id && isFirstBriefFree) {
      log.info(
        { tracker_id: trackerId, user_id: actor.userId },
        "first_brief_free_no_deduction"
      );
    } else {
      log.info(
        { tracker_id: trackerId, user_id: actor.userId },
        "curated_tracker_generation_free"
      );
    }

    // Generate digest using core service (credits already deducted)
    let result;
    try {
      result = await generateDigestWithContext(trackerId, runDate, {
        actor,
        supabase,
        requestId,
      });
    } catch (genError) {
      // Generation failed - refund credits
      if (deductResult?.success) {
        const refundResult = await refundCredits(
          supabase,
          actor.userId,
          requiredCredits,
          "manual_refresh",
          trackerId,
          genError instanceof Error ? genError.message : "generation_failed",
          deductResult.transaction_id ?? undefined
        );

        if (!refundResult.success) {
          log.error(
            new Error(refundResult.error || "Refund failed"),
            {
              tracker_id: trackerId,
              transaction_id: deductResult.transaction_id,
              credits_lost: requiredCredits,
            },
            "credit_refund_failed"
          );

          captureException(
            new Error("Credit refund failed after generation failure"),
            {
              feature: "digest_generation",
              action: "generateDigestAction",
              userId: actor.userId,
              trackerId,
              transactionId: deductResult.transaction_id,
              creditsLost: requiredCredits,
            }
          );
        } else {
          log.info(
            {
              tracker_id: trackerId,
              transaction_id: deductResult.transaction_id,
              new_balance: refundResult.new_balance,
            },
            "credits_refunded_after_generation_failure"
          );
        }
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
    let validatedResponse: DigestResponse;
    try {
      validatedResponse = buildDigestResponse(result.digest, result.tracker);
    } catch (error) {
      log.error(
        error instanceof Error ? error : new Error(String(error)),
        { tracker_id: trackerId },
        "schema_validation_failed"
      );

      return {
        success: false,
        error: "Generated digest does not match response schema",
        code: "SCHEMA_MISMATCH",
        requestId,
      };
    }

    // Get final credit balance for response
    let creditsRemaining = 0;
    let creditsDeducted = 0;

    if (isFirstBriefFree && tracker.owner_user_id) {
      const balance = await getCreditBalance(supabase, actor.userId);
      creditsRemaining = balance?.remaining ?? 0;
      creditsDeducted = 0;
    } else if (deductResult?.success) {
      creditsRemaining = deductResult.new_balance;
      creditsDeducted = requiredCredits;
    } else {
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
        developmentCount: validatedResponse.signals.length,
        cacheHit: result.cacheHit,
        creditsDeducted,
        paymentStatus: deductResult?.success ? "success" : "not_required",
      },
      "action_succeeded"
    );

    return {
      success: true,
      data: validatedResponse,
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
