/**
 * Individual Brief API
 *
 * DELETE /api/briefs/[id]
 * - Deletes a brief
 * - Cascades to automation slots
 *
 * PATCH /api/briefs/[id]
 * - Updates brief settings
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  findById,
  update,
  deleteBrief,
} from "@/lib/db/repositories/tracker-repository";
import type { BriefUpdate } from "@/lib/db/repositories/tracker-repository";
import {
  assignSlot,
  removeSlot,
  getTrackerSlot,
  countSlotsByType,
} from "@/lib/db/repositories/automation-slot-repository";
import { canAssignSlot, getRecommendedUpgradeTier } from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";
import type { CadenceType } from "@/contracts/watch";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * DELETE /api/briefs/[id]
 *
 * Deletes a brief and all related data (deliveries, slots).
 * User must own the brief.
 *
 * Response:
 * - 204: Success (no content)
 * - 401: Unauthorized
 * - 403: Forbidden (not owner)
 * - 404: Brief not found
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const supabase = await createServerClient();
    const { id } = await context.params;

    // Verify brief exists and ownership
    const brief = await findById(supabase, id);

    if (!brief) {
      return NextResponse.json(
        { success: false, error: "Brief not found" },
        { status: 404 }
      );
    }

    if (brief.owner_user_id !== userId) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Not the brief owner" },
        { status: 403 }
      );
    }

    // Delete brief (cascades to slots via FK)
    await deleteBrief(supabase, id);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Error in DELETE /api/briefs/[id]:", error);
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
 * PATCH /api/briefs/[id]
 *
 * Updates brief settings.
 * Handles cadence changes with atomic slot management.
 * User must own the brief.
 *
 * Request body:
 * {
 *   title?: string,
 *   description?: string,
 *   settings?: object,
 *   is_active?: boolean,
 *   cadence?: 'daily' | 'weekly' | 'manual',
 *   title_source?: string
 * }
 *
 * Response:
 * {
 *   success: true,
 *   data: Brief
 * }
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const supabase = await createServerClient();
    const { id } = await context.params;

    // Verify brief exists and ownership
    const brief = await findById(supabase, id);

    if (!brief) {
      return NextResponse.json(
        { success: false, error: "Brief not found" },
        { status: 404 }
      );
    }

    if (brief.owner_user_id !== userId) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Not the brief owner" },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { title, description, settings, is_active, cadence, title_source } = body;

    // Handle cadence changes
    let slotWarning: string | null = null;
    let slotAssignmentFailed = false; // Track if slot assignment failed

    if (cadence !== undefined) {
      const existingSlot = await getTrackerSlot(supabase, id);
      const currentCadence = brief.generation_cadence;
      const newCadence: CadenceType | null =
        cadence === "manual" ? null : cadence;

      // Only process if cadence actually changed
      if (currentCadence !== newCadence) {
        // Remove existing slot if changing away from daily/weekly
        if (existingSlot) {
          try {
            await removeSlot(supabase, existingSlot.id);
          } catch (error) {
            console.error(
              `Failed to remove existing slot for brief ${id}:`,
              error
            );
            // Set warning but continue - brief update will still succeed
            slotWarning = "Brief updated but failed to remove existing automation slot.";
          }
        }

        // Create new slot if changing to daily/weekly
        if (cadence === "daily" || cadence === "weekly") {
          // Get user tier for slot validation
          const { data: profile } = await supabase
            .from("profiles")
            .select("subscription_tier")
            .eq("user_id", userId)
            .single();

          if (!profile) {
            return NextResponse.json(
              { success: false, error: "Failed to fetch user profile" },
              { status: 500 }
            );
          }

          const tier = profile.subscription_tier as SubscriptionTier;
          const currentCount = await countSlotsByType(supabase, userId, cadence);
          const canAssign = canAssignSlot(tier, cadence, currentCount);

          if (!canAssign) {
            const recommendedTier = getRecommendedUpgradeTier(
              tier as SubscriptionTier,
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
                  currentTier: tier,
                  recommendedTier,
                },
              },
              { status: 403 }
            );
          }

          try {
            await assignSlot(supabase, userId, id, cadence);
          } catch (error) {
            console.error(
              `Failed to assign ${cadence} slot to brief ${id}:`,
              error
            );

            // Mark that slot assignment failed - will override cadence to manual
            slotAssignmentFailed = true;
            // Set warning but continue - brief update will still succeed
            // This matches the error handling pattern in POST /api/briefs
            slotWarning = `Brief updated but ${cadence} slot assignment failed. Defaulting to manual generation.`;
          }
        }
      }
    }

    // Build update object (only include provided fields)
    const updates: BriefUpdate = {};

    if (title !== undefined) {
      updates.title = title;
    }
    if (description !== undefined) {
      updates.description = description;
    }
    if (settings !== undefined) {
      updates.settings = settings;
    }
    if (is_active !== undefined) {
      updates.is_active = is_active;
    }
    if (cadence !== undefined) {
      // If slot assignment failed, force cadence to manual to keep state consistent
      updates.generation_cadence = slotAssignmentFailed
        ? null
        : cadence === "manual"
          ? null
          : cadence;
    }
    if (title_source !== undefined) {
      updates.title_source = title_source;
    }

    // Update brief
    const updatedBrief = await update(supabase, id, updates);

    if (!updatedBrief) {
      return NextResponse.json(
        { success: false, error: "Failed to update brief" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedBrief,
      ...(slotWarning && { warning: slotWarning }),
    });
  } catch (error) {
    console.error("Error in PATCH /api/briefs/[id]:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
