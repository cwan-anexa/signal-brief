/**
 * Clone Curated Tracker API
 *
 * POST /api/explore/[id]/clone
 * - Requires authentication
 * - Clones curated tracker to user's account
 * - Enforces tier limits
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { cloneCuratedTracker } from "@/lib/db/repositories/curated-tracker-repository";
import { getRecommendedUpgradeTier } from "@/lib/tier/limits";
import { DatabaseError } from "@/lib/db/repositories/tracker-repository";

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
 *   topics?: string[],        // Optional custom topics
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
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const supabase = await createServerClient();
    const { id } = await context.params;

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { title, topics, replaceTrackerId } = body;

    // Clone tracker
    try {
      const result = await cloneCuratedTracker(supabase, user.id, id, {
        title,
        topics,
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
            { status: 404 }
          );
        }

        // Handle tracker limit exceeded
        if (error.message.includes("Tracker limit reached")) {
          // Get user's tier for upgrade recommendation
          const { data: profile } = await supabase
            .from("profiles")
            .select("subscription_tier")
            .eq("user_id", user.id)
            .single();

          const currentTier = profile?.subscription_tier ?? "free";
          const recommendedTier = getRecommendedUpgradeTier(
            currentTier as "free" | "starter" | "pro" | "business",
            "trackers"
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
            { status: 403 }
          );
        }

        // Handle invalid replace tracker ID
        if (error.message.includes("delete tracker to replace")) {
          return NextResponse.json(
            {
              success: false,
              error: "Invalid tracker ID to replace or tracker not owned by user",
            },
            { status: 400 }
          );
        }
      }

      throw error;
    }
  } catch (error) {
    console.error("Error in POST /api/explore/[id]/clone:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
