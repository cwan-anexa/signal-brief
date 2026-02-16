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
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  getTrackersWithSlots,
  canCreateTrackerCheck,
  create as createTracker,
  update,
} from "@/lib/db/repositories/tracker-repository";
import type { TrackerInsert } from "@/lib/db/repositories/tracker-repository";
import { getOrCreate as getOrCreateProfile } from "@/lib/db/repositories/profile-repository";
import {
  getRecommendedUpgradeTier,
  canAssignSlot,
} from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";
import {
  assignSlot,
  countSlotsByType,
} from "@/lib/db/repositories/automation-slot-repository";
import { CreateWatchRequestSchema } from "@/contracts/watch";
import { generateWatchTitle } from "@/lib/ai/generate-title";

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
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const supabase = await createServerClient();

    // Get trackers with slots
    const trackers = await getTrackersWithSlots(supabase, userId);

    // Get tracker limits
    const limitCheck = await canCreateTrackerCheck(supabase, userId);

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
 * Atomically creates automation slot if cadence is daily/weekly.
 *
 * Request body:
 * {
 *   settings: WatchSettings,
 *   cadence?: 'daily' | 'weekly' | 'manual',
 *   template_type?: string,
 *   title_source?: string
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
 * - 403: Tracker limit exceeded or slot limit exceeded
 * - 400: Invalid request body
 */
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const supabase = await createServerClient();

    // Parse request body
    const body = await request.json();

    // Validate request using CreateWatchRequestSchema
    const validation = CreateWatchRequestSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request body",
          code: "VALIDATION_ERROR",
          details: validation.error.format(),
        },
        { status: 400 }
      );
    }

    const { settings, cadence, template_type } = validation.data;

    // Generate title from settings.watchFor if enriched format
    let title: string;
    let title_source: string = "user_edited";

    if (settings.watchFor) {
      // Enriched watch format - generate AI title
      try {
        title = await generateWatchTitle({
          watchFor: settings.watchFor,
          industry: settings.industry ?? null,
          geographicFocus: settings.geographicFocus ?? null,
        });
        title_source = "ai_generated";
      } catch (error) {
        // Fallback to first 100 chars of watchFor
        console.error("AI title generation failed, using fallback:", error);
        title = settings.watchFor.substring(0, 100);
        title_source = "user_edited";
      }
    } else {
      // Legacy format or explicit title provided
      title = body.title ?? "Untitled Watch";
    }

    // Set description = watchFor for card recipe display
    const description = settings.watchFor ?? null;

    // Ensure profile exists (auto-create for Clerk users on first access)
    await getOrCreateProfile(userId);

    // Check tracker creation limit
    const limitCheck = await canCreateTrackerCheck(supabase, userId);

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

    // Validate slot availability if cadence is daily or weekly
    let slotValidationError: string | null = null;
    if (cadence === "daily" || cadence === "weekly") {
      const currentCount = await countSlotsByType(supabase, userId, cadence);
      const canAssign = canAssignSlot(
        limitCheck.tier,
        cadence,
        currentCount
      );

      if (!canAssign) {
        const recommendedTier = getRecommendedUpgradeTier(
          limitCheck.tier,
          cadence === "daily" ? "daily_slots" : "weekly_slots"
        );

        return NextResponse.json(
          {
            success: false,
            error: `${cadence} slot limit exceeded`,
            code: "SLOT_LIMIT_EXCEEDED",
            meta: {
              slotType: cadence,
              currentCount,
              maxAllowed:
                cadence === "daily"
                  ? limitCheck.tier === "free"
                    ? 0
                    : 1
                  : limitCheck.tier === "free"
                    ? 0
                    : 4,
              currentTier: limitCheck.tier,
              recommendedTier,
            },
          },
          { status: 403 }
        );
      }
    }

    // Create tracker
    const trackerData: TrackerInsert = {
      owner_user_id: userId,
      title,
      description,
      settings,
      template_type,
      is_active: true,
      is_curated: false,
      generation_cadence: cadence === "manual" ? null : cadence,
      title_source,
    };

    const tracker = await createTracker(supabase, trackerData);

    // Attempt to create automation slot if cadence is daily or weekly
    if (cadence === "daily" || cadence === "weekly") {
      try {
        await assignSlot(supabase, userId, tracker.id, cadence);
      } catch (error) {
        // Slot assignment failed - update tracker to manual to keep state consistent
        // This ensures generation_cadence matches the actual slot state
        console.error(
          `Failed to assign ${cadence} slot to tracker ${tracker.id}:`,
          error
        );

        // Update tracker generation_cadence to null (manual)
        await update(supabase, tracker.id, { generation_cadence: null });

        slotValidationError = `Tracker created but ${cadence} slot assignment failed. Defaulting to manual generation.`;
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: tracker,
        ...(slotValidationError && { warning: slotValidationError }),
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
