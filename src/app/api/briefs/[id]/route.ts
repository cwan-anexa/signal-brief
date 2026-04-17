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
import { z } from "zod";
import { BriefSettingsSchema } from "@/contracts/watch";
import { createServerClient } from "@/lib/supabase/server";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";
import {
  findById,
  update,
  deleteBriefConfig,
} from "@/lib/db/repositories/brief-config-repository";
import type { BriefConfigUpdate } from "@/lib/db/repositories/brief-config-repository";
import {
  assignSlot,
  removeSlot,
  getTrackerSlot,
  countSlotsByType,
} from "@/lib/db/repositories/automation-slot-repository";
import { canAssignSlot, getRecommendedUpgradeTier } from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";
import type { CadenceType } from "@/contracts/watch";

const UpdateBriefSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(500).nullable().optional(),
    settings: BriefSettingsSchema.optional(),
    is_active: z.boolean().optional(),
    cadence: z.enum(["daily", "weekly", "manual"]).optional(),
    title_source: z
      .enum(["ai_generated", "user_edited", "user_provided"])
      .optional(),
  })
  .strict();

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
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "DELETE",
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: "DELETE",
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
      method: "DELETE",
      userId,
    });
    log.info({}, "delete_brief_request");

    const supabase = await createServerClient();
    const { id } = await context.params;

    // Verify brief exists and ownership
    const brief = await findById(supabase, id);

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

    // Delete brief (cascades to slots via FK)
    await deleteBriefConfig(supabase, id);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    log.error(error, {}, "delete_brief_failed");
    captureException(error, { context: "DELETE /api/briefs/[id]" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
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
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "PATCH",
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: "PATCH",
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
      method: "PATCH",
      userId,
    });
    log.info({}, "patch_brief_request");

    const supabase = await createServerClient();
    const { id } = await context.params;

    // Verify brief exists and ownership
    const brief = await findById(supabase, id);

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

    // Parse and validate request body
    const body = await request.json();
    const parsed = UpdateBriefSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request body",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }
    const { title, description, settings, is_active, cadence, title_source } =
      parsed.data;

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
            log.error(error, { briefId: id }, "slot_removal_failed");
            captureException(error, {
              context: "PATCH /api/briefs/[id] - slot removal",
            });
            // Set warning but continue - brief update will still succeed
            slotWarning =
              "Brief updated but failed to remove existing automation slot.";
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
              { status: 500 },
            );
          }

          const tier = profile.subscription_tier as SubscriptionTier;
          const currentCount = await countSlotsByType(
            supabase,
            userId,
            cadence,
          );
          const canAssign = canAssignSlot(tier, cadence, currentCount);

          if (!canAssign) {
            const recommendedTier = getRecommendedUpgradeTier(
              tier as SubscriptionTier,
              cadence === "daily" ? "daily_slots" : "weekly_slots",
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
              { status: 403 },
            );
          }

          try {
            await assignSlot(supabase, userId, id, cadence);
          } catch (error) {
            log.error(
              error,
              { briefId: id, cadence },
              "slot_assignment_failed",
            );
            captureException(error, {
              context: "PATCH /api/briefs/[id] - slot assignment",
            });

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
    const updates: BriefConfigUpdate = {};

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
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedBrief,
      ...(slotWarning && { warning: slotWarning }),
    });
  } catch (error) {
    log.error(error, {}, "patch_brief_failed");
    captureException(error, { context: "PATCH /api/briefs/[id]" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
