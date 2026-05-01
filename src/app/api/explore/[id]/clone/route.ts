/**
 * Clone Curated Tracker API
 *
 * POST /api/explore/[id]/clone
 * - Requires authentication
 * - Clones curated tracker to user's account
 * - Enforces tier limits
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { cloneCuratedBriefConfig } from "@/lib/db/repositories/curated-brief-config-repository";
import { getRecommendedUpgradeTier } from "@/lib/tier/limits";
import { DatabaseError } from "@/lib/db/repositories/brief-config-repository";
import { getActor } from "@/lib/auth/get-user";
import {
  checkRateLimit,
  DIGEST_GENERATION_RATE_LIMITS,
} from "@/lib/rate-limit";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/**
 * POST /api/explore/[id]/clone
 *
 * Clones a curated tracker to user's account.
 * Enforces tier limits.
 *
 * Request body:
 * {
 *   title?: string,           // Optional custom title
 *   replaceTrackerId?: string // Required if user at limit
 * }
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     tracker: Tracker,
 *     message: string
 *   }
 * }
 *
 * Error responses:
 * - 401: Not authenticated
 * - 403: Tracker limit reached (include upgrade prompt + available tiers)
 * - 404: Curated tracker not found
 * - 400: Invalid tracker ID to replace
 */
export async function POST(request: NextRequest, context: RouteContext) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "POST",
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: "POST",
  });

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 },
      );
    }

    setSentryRequestContext({
      requestId,
      path: request.nextUrl.pathname,
      method: "POST",
      userId,
    });
    log.info({}, "clone_tracker_request");

    // Rate limit check
    const actor = await getActor();
    const rateLimitStatus = await checkRateLimit(
      actor,
      "clone",
      DIGEST_GENERATION_RATE_LIMITS,
    );
    if (rateLimitStatus.exceeded) {
      return NextResponse.json(
        { success: false, error: "Rate limit exceeded. Try again later." },
        { status: 429 },
      );
    }

    const supabase = await createServerClient();
    const { id } = await context.params;

    // Parse request body
    const body = await request.json();
    const { title, replaceTrackerId } = body;

    // Clone tracker
    try {
      const result = await cloneCuratedBriefConfig(supabase, userId, id, {
        title,
        replaceTrackerId,
      });

      const message = result.replacedTrackerId
        ? "Tracker cloned successfully and replaced existing tracker"
        : "Tracker cloned successfully";

      return NextResponse.json({
        success: true,
        data: {
          tracker: result.tracker,
          message,
        },
      });
    } catch (error) {
      if (error instanceof DatabaseError) {
        // Handle specific error cases
        if (error.message === "Curated tracker not found") {
          return NextResponse.json(
            {
              success: false,
              error: "Curated tracker not found",
            },
            { status: 404 },
          );
        }

        // Handle tracker limit exceeded
        if (error.message.includes("Tracker limit reached")) {
          // Get user's tier for upgrade recommendation
          const { data: profile } = await supabase
            .from("profiles")
            .select("subscription_tier")
            .eq("user_id", userId)
            .single();

          const currentTier = profile?.subscription_tier ?? "free";
          const recommendedTier = getRecommendedUpgradeTier(
            currentTier as "free" | "starter" | "pro" | "business",
            "weekly_slots",
          );

          return NextResponse.json(
            {
              success: false,
              error: error.message,
              code: "TRACKER_LIMIT_EXCEEDED",
              meta: {
                currentTier,
                recommendedTier,
                upgradeMessage: `Upgrade to ${recommendedTier} to create more trackers`,
              },
            },
            { status: 403 },
          );
        }

        // Handle invalid replace tracker ID
        if (error.message.includes("delete tracker to replace")) {
          return NextResponse.json(
            {
              success: false,
              error:
                "Invalid tracker ID to replace or tracker not owned by user",
            },
            { status: 400 },
          );
        }
      }

      throw error;
    }
  } catch (error) {
    log.error(error, {}, "clone_tracker_failed");
    captureException(error, { context: "POST /api/explore/[id]/clone" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
