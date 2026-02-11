/**
 * Trackers API
 *
 * GET /api/trackers
 * - Returns user's trackers with slot assignments
 * - Includes tier limit information
 *
 * POST /api/trackers
 * - Creates a new tracker
 * - Enforces tier-based tracker limits
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  getTrackersWithSlots,
  canCreateTrackerCheck,
  create as createTracker,
} from "@/lib/db/repositories/tracker-repository";
import type { TrackerInsert } from "@/lib/db/repositories/tracker-repository";
import { getRecommendedUpgradeTier } from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";

/**
 * GET /api/trackers
 *
 * Returns user's trackers with automation slot assignments.
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     trackers: TrackerWithSlot[],
 *     limits: {
 *       used: number,
 *       max: number,
 *       tier: SubscriptionTier
 *     }
 *   }
 * }
 */
export async function GET() {
  try {
    const supabase = await createServerClient();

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

    // Get trackers with slots
    const trackers = await getTrackersWithSlots(supabase, user.id);

    // Get tracker limits
    const limitCheck = await canCreateTrackerCheck(supabase, user.id);

    return NextResponse.json({
      success: true,
      data: {
        trackers,
        limits: {
          used: limitCheck.currentCount,
          max: limitCheck.maxAllowed,
          tier: limitCheck.tier,
        },
      },
    });
  } catch (error) {
    console.error("Error in GET /api/trackers:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/trackers
 *
 * Creates a new tracker for the authenticated user.
 * Enforces tier-based tracker limits.
 *
 * Request body:
 * {
 *   title: string,
 *   description?: string,
 *   settings: { topics: string[] },
 *   template_type: string
 * }
 *
 * Response:
 * {
 *   success: true,
 *   data: Tracker
 * }
 *
 * Error responses:
 * - 401: Unauthorized
 * - 403: Tracker limit exceeded
 * - 400: Invalid request body
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();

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
    const { title, description, settings, template_type } = body;

    // Validate required fields
    if (!title || !settings || !template_type) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields: title, settings, template_type",
        },
        { status: 400 }
      );
    }

    // Check tracker creation limit
    const limitCheck = await canCreateTrackerCheck(supabase, user.id);

    if (!limitCheck.allowed) {
      const recommendedTier = getRecommendedUpgradeTier(
        limitCheck.tier,
        "trackers"
      );

      return NextResponse.json(
        {
          success: false,
          error: limitCheck.reason,
          code: "TRACKER_LIMIT_EXCEEDED",
          meta: {
            currentCount: limitCheck.currentCount,
            maxAllowed: limitCheck.maxAllowed,
            currentTier: limitCheck.tier,
            recommendedTier,
          },
        },
        { status: 403 }
      );
    }

    // Create tracker
    const trackerData: TrackerInsert = {
      owner_user_id: user.id,
      title,
      description: description ?? null,
      settings,
      template_type,
      is_active: true,
      is_curated: false,
      generation_cadence: null,
    };

    const tracker = await createTracker(supabase, trackerData);

    return NextResponse.json(
      {
        success: true,
        data: tracker,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error in POST /api/trackers:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
