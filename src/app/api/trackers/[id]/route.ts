/**
 * Individual Tracker API
 *
 * DELETE /api/trackers/[id]
 * - Deletes a tracker
 * - Cascades to automation slots
 *
 * PATCH /api/trackers/[id]
 * - Updates tracker settings
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  findById,
  update,
  deleteTracker,
} from "@/lib/db/repositories/tracker-repository";
import type { TrackerUpdate } from "@/lib/db/repositories/tracker-repository";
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
 * DELETE /api/trackers/[id]
 *
 * Deletes a tracker and all related data (digests, slots).
 * User must own the tracker.
 *
 * Response:
 * - 204: Success (no content)
 * - 401: Unauthorized
 * - 403: Forbidden (not owner)
 * - 404: Tracker not found
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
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

    const { id } = await context.params;

    // Verify tracker exists and ownership
    const tracker = await findById(supabase, id);

    if (!tracker) {
      return NextResponse.json(
        { success: false, error: "Tracker not found" },
        { status: 404 }
      );
    }

    if (tracker.owner_user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Not the tracker owner" },
        { status: 403 }
      );
    }

    // Delete tracker (cascades to slots via FK)
    await deleteTracker(supabase, id);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Error in DELETE /api/trackers/[id]:", error);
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
 * PATCH /api/trackers/[id]
 *
 * Updates tracker settings.
 * Handles cadence changes with atomic slot management.
 * User must own the tracker.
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
 *   data: Tracker
 * }
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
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

    const { id } = await context.params;

    // Verify tracker exists and ownership
    const tracker = await findById(supabase, id);

    if (!tracker) {
      return NextResponse.json(
        { success: false, error: "Tracker not found" },
        { status: 404 }
      );
    }

    if (tracker.owner_user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Not the tracker owner" },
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
      const currentCadence = tracker.generation_cadence;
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
              `Failed to remove existing slot for tracker ${id}:`,
              error
            );
            // Set warning but continue - tracker update will still succeed
            slotWarning = "Tracker updated but failed to remove existing automation slot.";
          }
        }

        // Create new slot if changing to daily/weekly
        if (cadence === "daily" || cadence === "weekly") {
          // Get user tier for slot validation
          const { data: profile } = await supabase
            .from("profiles")
            .select("subscription_tier")
            .eq("user_id", user.id)
            .single();

          if (!profile) {
            return NextResponse.json(
              { success: false, error: "Failed to fetch user profile" },
              { status: 500 }
            );
          }

          const tier = profile.subscription_tier as SubscriptionTier;
          const currentCount = await countSlotsByType(supabase, user.id, cadence);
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
            await assignSlot(supabase, user.id, id, cadence);
          } catch (error) {
            console.error(
              `Failed to assign ${cadence} slot to tracker ${id}:`,
              error
            );

            // Mark that slot assignment failed - will override cadence to manual
            slotAssignmentFailed = true;
            // Set warning but continue - tracker update will still succeed
            // This matches the error handling pattern in POST /api/trackers
            slotWarning = `Tracker updated but ${cadence} slot assignment failed. Defaulting to manual generation.`;
          }
        }
      }
    }

    // Build update object (only include provided fields)
    const updates: TrackerUpdate = {};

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

    // Update tracker
    const updatedTracker = await update(supabase, id, updates);

    if (!updatedTracker) {
      return NextResponse.json(
        { success: false, error: "Failed to update tracker" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedTracker,
      ...(slotWarning && { warning: slotWarning }),
    });
  } catch (error) {
    console.error("Error in PATCH /api/trackers/[id]:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
