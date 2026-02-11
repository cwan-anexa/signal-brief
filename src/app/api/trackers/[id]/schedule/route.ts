/**
 * Tracker Schedule API
 *
 * POST /api/trackers/[id]/schedule
 * - Assigns tracker to automation slot (daily/weekly)
 * - Removes slot if setting to 'manual'
 * - Enforces tier-based slot limits
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { findById } from "@/lib/db/repositories/tracker-repository";
import {
  assignSlot,
  getTrackerSlot,
  removeSlot,
  countSlotsByType,
} from "@/lib/db/repositories/automation-slot-repository";
import {
  canAssignSlot,
  getRecommendedUpgradeTier,
  TIER_LIMITS,
} from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * POST /api/trackers/[id]/schedule
 *
 * Assigns tracker to an automation slot or removes slot assignment.
 *
 * Request body:
 * {
 *   slotType: 'daily' | 'weekly' | 'manual'
 * }
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     slot: AutomationSlot | null,
 *     message: string
 *   }
 * }
 *
 * Error responses:
 * - 401: Unauthorized
 * - 403: Slot limit exceeded or forbidden
 * - 404: Tracker not found
 * - 400: Invalid slot type
 */
export async function POST(request: NextRequest, context: RouteContext) {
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

    const { id: trackerId } = await context.params;

    // Verify tracker exists and ownership
    const tracker = await findById(supabase, trackerId);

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
    const { slotType } = body;

    // Validate slot type
    if (!slotType || !["daily", "weekly", "manual"].includes(slotType)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid slotType. Must be 'daily', 'weekly', or 'manual'.",
        },
        { status: 400 }
      );
    }

    // Handle 'manual' - remove any existing slot
    if (slotType === "manual") {
      const existingSlot = await getTrackerSlot(supabase, trackerId);

      if (existingSlot) {
        await removeSlot(supabase, existingSlot.id);
      }

      return NextResponse.json({
        success: true,
        data: {
          slot: null,
          message: "Tracker set to manual generation",
        },
      });
    }

    // Get user's tier
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { success: false, error: "Failed to fetch user profile" },
        { status: 500 }
      );
    }

    const tier = profile.subscription_tier as SubscriptionTier;

    // Check if slot assignment is allowed
    const existingSlot = await getTrackerSlot(supabase, trackerId);
    const currentSlotCount = await countSlotsByType(supabase, user.id, slotType);

    // If tracker already has this slot type, it's a no-op (allowed)
    const isReassignment = existingSlot?.slot_type === slotType;

    if (!isReassignment && !canAssignSlot(tier, slotType, currentSlotCount)) {
      const limits = TIER_LIMITS[tier];
      const maxSlots =
        slotType === "daily" ? limits.daily_slots : limits.weekly_slots;
      const recommendedTier = getRecommendedUpgradeTier(
        tier,
        slotType === "daily" ? "daily_slots" : "weekly_slots"
      );

      return NextResponse.json(
        {
          success: false,
          error: `${slotType.charAt(0).toUpperCase() + slotType.slice(1)} slot limit reached (${currentSlotCount}/${maxSlots})`,
          code: "SLOT_LIMIT_EXCEEDED",
          meta: {
            currentCount: currentSlotCount,
            maxAllowed: maxSlots,
            currentTier: tier,
            recommendedTier,
          },
        },
        { status: 403 }
      );
    }

    // Assign slot (this will replace existing slot if different type)
    const slot = await assignSlot(supabase, user.id, trackerId, slotType);

    return NextResponse.json({
      success: true,
      data: {
        slot,
        message: `Tracker assigned to ${slotType} slot`,
      },
    });
  } catch (error) {
    console.error("Error in POST /api/trackers/[id]/schedule:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
