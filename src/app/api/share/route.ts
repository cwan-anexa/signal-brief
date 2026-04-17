import { NextRequest, NextResponse } from "next/server";
import {
  ShareRequestSchema,
  ShareResponseSchema,
  type ShareResponse,
  type ShareApiError,
} from "@/contracts/share";
import {
  generateRequestId,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";
import { getActor } from "@/lib/auth/get-user";
import * as shareRepo from "@/lib/db/repositories/share-repository";
import * as briefRepo from "@/lib/db/repositories/brief-repository";
import * as briefConfigRepo from "@/lib/db/repositories/brief-config-repository";
import { DatabaseError } from "@/lib/db/repositories/brief-config-repository";
import * as rateLimit from "@/lib/rate-limit";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Build absolute share URL from token
 *
 * Uses NEXT_PUBLIC_APP_URL if set, otherwise defaults to localhost:3000
 *
 * @param token - Share token
 * @returns Absolute URL to share page
 */
function buildShareUrl(token: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  // Remove trailing slash if present
  const cleanBase = baseUrl.replace(/\/$/, "");
  return `${cleanBase}/share/${token}`;
}

/**
 * POST /api/share
 *
 * Creates a share link for a digest or story.
 *
 * Auth: Optional (both authenticated and anonymous users can create shares)
 * Rate Limits:
 * - Anonymous: 5 shares/day
 * - Authenticated Free: 20 shares/day
 * - Authenticated Pro: Unlimited
 *
 * Request Body:
 * - briefId (required): UUID of brief to share
 * - storyId (optional): ID of specific story within digest
 *
 * Response:
 * - url: Absolute URL to share page
 * - token: Share token (for client-side URL building if needed)
 * - expiresAt: ISO timestamp when share expires
 * - rateLimit: Current usage stats (used/limit/remaining)
 *
 * Error Codes:
 * - BAD_REQUEST (400): Invalid request body or digest not found
 * - RATE_LIMITED (429): Daily share limit exceeded
 * - INTERNAL_ERROR (500): Database or unexpected error
 */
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

  log.info({}, "share_request_received");

  try {
    // Get actor (authenticated or anonymous)
    const actor = await getActor();

    log.info(
      {
        actorType: actor.actorType,
        actorId: actor.actorType === "user" ? actor.userId : actor.anonId,
      },
      "actor_identified",
    );

    // Check rate limit BEFORE doing any work
    // Get tier once and reuse to avoid redundant DB calls
    const rateLimitStatus = await rateLimit.checkRateLimit(actor);

    if (rateLimitStatus.exceeded) {
      log.warn(
        {
          actorType: actor.actorType,
          used: rateLimitStatus.used,
          limit: rateLimitStatus.limit,
        },
        "rate_limit_exceeded",
      );

      return NextResponse.json(
        createErrorResponse(
          "RATE_LIMITED",
          `Rate limit exceeded. You've used ${rateLimitStatus.used}/${rateLimitStatus.limit} shares today. ${
            actor.actorType === "anon"
              ? "Sign up for more shares!"
              : actor.actorType === "user"
                ? "Upgrade to Pro for unlimited shares!"
                : ""
          }`,
          requestId,
          {
            rateLimit: rateLimitStatus,
          },
        ),
        { status: 429 },
      );
    }

    // Parse JSON body
    const body = await request.json();

    // Validate request with Zod
    const parsed = ShareRequestSchema.safeParse(body);

    if (!parsed.success) {
      log.warn(
        { validationErrors: parsed.error.flatten().fieldErrors },
        "request_validation_failed",
      );

      return NextResponse.json(
        createErrorResponse("BAD_REQUEST", "Invalid request body", requestId, {
          validationErrors: parsed.error.flatten().fieldErrors,
        }),
        { status: 400 },
      );
    }

    const { briefId, storyId } = parsed.data;

    // Verify brief exists before creating share
    const brief = await briefRepo.findById(briefId);

    if (!brief) {
      log.warn({ briefId }, "brief_not_found");

      return NextResponse.json(
        createErrorResponse("BAD_REQUEST", "Brief not found", requestId, {
          briefId,
        }),
        { status: 400 },
      );
    }

    // Validate ownership: users can only share briefs from their own brief configs
    const supabase = await createServerClient();
    const tracker = await briefConfigRepo.findById(supabase, brief.brief_id);

    if (!tracker) {
      log.error(
        new Error("Brief config not found for brief"),
        { briefId, briefConfigId: brief.brief_id },
        "brief_config_not_found_for_brief",
      );
      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Brief config not found",
          requestId,
        ),
        { status: 500 },
      );
    }

    // Authorization logic
    if (actor.actorType === "user") {
      // Authenticated users can share:
      // 1. Their own brief configs (owner_user_id === actor.userId)
      // 2. Curated brief configs (owner_user_id === null AND is_curated === true)
      const canShare =
        tracker.owner_user_id === actor.userId ||
        (tracker.owner_user_id === null && tracker.is_curated === true);

      if (!canShare) {
        log.warn(
          {
            actorId: actor.userId,
            briefId,
            briefConfigId: tracker.id,
            briefConfigOwner: tracker.owner_user_id,
            isCurated: tracker.is_curated,
          },
          "unauthorized_share_attempt",
        );

        const errorResponse: ShareApiError = {
          success: false,
          code: "FORBIDDEN",
          message:
            "You can only create shares for your own brief configs or curated brief configs",
          requestId,
          details: {
            briefId,
            briefConfigId: tracker.id,
          },
        };

        return NextResponse.json(errorResponse, { status: 403 });
      }
    } else {
      // Anonymous users can only share curated brief configs
      // (owner_user_id === null AND is_curated === true)
      if (tracker.owner_user_id !== null || tracker.is_curated !== true) {
        log.warn(
          {
            anonId: actor.anonId,
            briefId,
            briefConfigId: tracker.id,
            briefConfigOwner: tracker.owner_user_id,
            isCurated: tracker.is_curated,
          },
          "unauthorized_anon_share_attempt",
        );

        const errorResponse: ShareApiError = {
          success: false,
          code: "FORBIDDEN",
          message: "You can only create shares for curated brief configs",
          requestId,
          details: {
            briefId,
            briefConfigId: tracker.id,
          },
        };

        return NextResponse.json(errorResponse, { status: 403 });
      }
    }

    // Create share
    const createdBy = actor.actorType === "user" ? actor.userId : null;

    const share = await shareRepo.create({
      briefDeliveryId: briefId,
      createdBy,
      signalId: storyId ?? null,
    });

    log.info(
      {
        shareId: share.id,
        shareToken: share.share_token,
        briefId,
        storyId,
        createdBy,
        isAuthenticated: actor.actorType === "user",
      },
      "share_created",
    );

    // Calculate updated usage (no DB query needed)
    // For unlimited tiers, don't increment used count
    const updatedUsed =
      rateLimitStatus.limit === -1 ? 0 : rateLimitStatus.used + 1;
    const updatedRemaining =
      rateLimitStatus.limit === -1
        ? -1
        : Math.max(0, rateLimitStatus.limit - updatedUsed);

    // Build response
    const shareUrl = buildShareUrl(share.share_token);

    const shareResponse: ShareResponse = {
      url: shareUrl,
      token: share.share_token,
      expiresAt: share.expires_at
        ? new Date(share.expires_at).toISOString()
        : new Date().toISOString(),
      rateLimit: {
        used: updatedUsed,
        limit: rateLimitStatus.limit,
        remaining: updatedRemaining,
      },
    };

    // Validate response against schema (defensive programming)
    const validatedResponse = ShareResponseSchema.safeParse(shareResponse);

    if (!validatedResponse.success) {
      log.error(
        validatedResponse.error,
        {},
        "response_schema_validation_failed",
      );

      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Generated share response does not match schema",
          requestId,
          {
            validationErrors: validatedResponse.error.flatten().fieldErrors,
          },
        ),
        { status: 500 },
      );
    }

    log.info(
      {
        shareId: share.id,
        shareToken: share.share_token,
        url: shareUrl,
        expiresAt: share.expires_at,
        rateLimitUsed: updatedUsed,
        rateLimitRemaining: updatedRemaining,
      },
      "share_request_succeeded",
    );

    // Return success envelope
    return NextResponse.json(
      createSuccessResponse(validatedResponse.data, requestId),
    );
  } catch (error) {
    // Handle database errors
    if (error instanceof DatabaseError) {
      log.error(
        error,
        {
          errorCode: error.code,
          errorDetails: error.details,
        },
        "database_error",
      );
      captureException(error, {
        context: "share-database-error",
        errorCode: error.code,
      });

      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Database error occurred",
          requestId,
        ),
        { status: 500 },
      );
    }

    // Handle unexpected errors
    log.error(error, {}, "share_request_failed");
    captureException(error, { context: "share" });

    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Unknown error occurred",
        requestId,
      ),
      { status: 500 },
    );
  }
}
