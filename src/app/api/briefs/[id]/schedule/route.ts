/**
 * Brief Schedule API
 *
 * POST /api/briefs/[id]/schedule
 * - Assigns brief to automation slot (daily/weekly)
 * - Removes slot if setting to 'manual'
 * - Enforces tier-based slot limits
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";
import { findById } from "@/lib/db/repositories/brief-config-repository";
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
 * POST /api/briefs/[id]/schedule
 *
 * Assigns brief to an automation slot or removes slot assignment.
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
 * - 404: Brief not found
 * - 400: Invalid slot type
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
    log.info({}, "schedule_brief_request");

    const supabase = await createServerClient();
    const { id: briefId } = await context.params;

    // Verify brief exists and ownership
    const brief = await findById(supabase, briefId);

    if (!brief) {
      return NextResponse.json(
        { success: false, error: "Brief not found" },
        { status: 404 },
      );
    }

    if (brief.owner_user_id !== userId) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Not the brief owner" },
        { status: 403 },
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
        { status: 400 },
      );
    }

    // Handle 'manual' - remove any existing slot
    if (slotType === "manual") {
      const existingSlot = await getTrackerSlot(supabase, briefId);

      if (existingSlot) {
        await removeSlot(supabase, existingSlot.id);
      }

      return NextResponse.json({
        success: true,
        data: {
          slot: null,
          message: "Brief set to manual generation",
        },
      });
    }

    // Get user's tier
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("user_id", userId)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { success: false, error: "Failed to fetch user profile" },
        { status: 500 },
      );
    }

    const tier = profile.subscription_tier as SubscriptionTier;

    // Check if slot assignment is allowed
    const existingSlot = await getTrackerSlot(supabase, briefId);
    const currentSlotCount = await countSlotsByType(supabase, userId, slotType);

    // If brief already has this slot type, it's a no-op (allowed)
    const isReassignment = existingSlot?.slot_type === slotType;

    if (!isReassignment && !canAssignSlot(tier, slotType, currentSlotCount)) {
      const limits = TIER_LIMITS[tier];
      const maxSlots =
        slotType === "daily" ? limits.daily_slots : limits.weekly_slots;
      const recommendedTier = getRecommendedUpgradeTier(
        tier,
        slotType === "daily" ? "daily_slots" : "weekly_slots",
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
        { status: 403 },
      );
    }

    // Assign slot (this will replace existing slot if different type)
    const slot = await assignSlot(supabase, userId, briefId, slotType);

    return NextResponse.json({
      success: true,
      data: {
        slot,
        message: `Brief assigned to ${slotType} slot`,
      },
    });
  } catch (error) {
    log.error(error, {}, "schedule_brief_failed");
    captureException(error, { context: "POST /api/briefs/[id]/schedule" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
