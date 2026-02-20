/**
 * Briefs API
 *
 * GET /api/briefs
 * - Returns user's briefs with slot assignments
 * - Includes tier limit information
 *
 * POST /api/briefs
 * - Creates a new brief
 * - Enforces tier-based brief limits
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  getBriefsWithSlots,
  canCreateBriefCheck,
  create as createBrief,
  update,
} from "@/lib/db/repositories/tracker-repository";
import type { BriefInsert } from "@/lib/db/repositories/tracker-repository";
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
 * GET /api/briefs
 *
 * Returns user's briefs with automation slot assignments.
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     trackers: BriefWithSlot[],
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

    // Get briefs with slots
    const briefs = await getBriefsWithSlots(supabase, userId);

    // Get brief limits
    const limitCheck = await canCreateBriefCheck(supabase, userId);

    return NextResponse.json({
      success: true,
      data: {
        trackers: briefs,
        limits: {
          used: limitCheck.currentCount,
          max: limitCheck.maxAllowed,
          tier: limitCheck.tier,
        },
      },
    });
  } catch (error) {
    console.error("Error in GET /api/briefs:", error);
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
 * POST /api/briefs
 *
 * Creates a new brief for the authenticated user.
 * Enforces tier-based brief limits.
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
 *   data: Brief
 * }
 *
 * Error responses:
 * - 401: Unauthorized
 * - 403: Brief limit exceeded or slot limit exceeded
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

    // Check brief creation limit
    const limitCheck = await canCreateBriefCheck(supabase, userId);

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

    // Create brief
    const briefData: BriefInsert = {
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

    const brief = await createBrief(supabase, briefData);

    // Attempt to create automation slot if cadence is daily or weekly
    if (cadence === "daily" || cadence === "weekly") {
      try {
        await assignSlot(supabase, userId, brief.id, cadence);
      } catch (error) {
        // Slot assignment failed - update brief to manual to keep state consistent
        // This ensures generation_cadence matches the actual slot state
        console.error(
          `Failed to assign ${cadence} slot to brief ${brief.id}:`,
          error
        );

        // Update brief generation_cadence to null (manual)
        await update(supabase, brief.id, { generation_cadence: null });

        slotValidationError = `Brief created but ${cadence} slot assignment failed. Defaulting to manual generation.`;
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: brief,
        ...(slotValidationError && { warning: slotValidationError }),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error in POST /api/briefs:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
