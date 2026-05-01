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
  getBriefConfigsWithSlots,
  canCreateBriefConfigCheck,
  create as createBrief,
  update,
} from "@/lib/db/repositories/brief-config-repository";
import type { BriefConfigInsert } from "@/lib/db/repositories/brief-config-repository";
import { getOrCreate as getOrCreateProfile } from "@/lib/db/repositories/profile-repository";
import {
  getRecommendedUpgradeTier,
  canAssignWeeklySlot,
  TIER_LIMITS,
} from "@/lib/tier/limits";
import {
  assignSlot,
  countSlotsByType,
} from "@/lib/db/repositories/automation-slot-repository";
import { CreateWatchRequestSchema } from "@/contracts/watch";
import { createAIGateway } from "@/lib/ai/gateway";
import { validateContent } from "@/lib/services/content-validation-service";
import {
  checkBurstLimit,
  checkRateLimit,
  TITLE_GENERATION_RATE_LIMITS,
} from "@/lib/rate-limit";
import { getActor } from "@/lib/auth/get-user";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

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
  const requestId = generateRequestId();
  const log = createLogger({ requestId, method: "GET", path: "/api/briefs" });
  setSentryRequestContext({ requestId, path: "/api/briefs", method: "GET" });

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
      path: "/api/briefs",
      method: "GET",
      userId,
    });
    log.info({}, "get_briefs_request");

    const supabase = await createServerClient();

    // Get briefs with slots
    const briefs = await getBriefConfigsWithSlots(supabase, userId);

    // Get brief limits
    const limitCheck = await canCreateBriefConfigCheck(supabase, userId);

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
    log.error(error, {}, "get_briefs_failed");
    captureException(error, { context: "GET /api/briefs" });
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
 * POST /api/briefs
 *
 * Creates a new brief for the authenticated user.
 * Enforces tier-based brief limits.
 * Atomically creates automation slot if cadence is weekly.
 *
 * Request body:
 * {
 *   settings: WatchSettings,
 *   cadence?: 'weekly' | 'manual',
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
  const requestId = generateRequestId();
  const log = createLogger({ requestId, method: "POST", path: "/api/briefs" });
  setSentryRequestContext({ requestId, path: "/api/briefs", method: "POST" });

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
      path: "/api/briefs",
      method: "POST",
      userId,
    });
    log.info({}, "create_brief_request");

    // Burst rate limit check
    const actor = await getActor();
    const burstResult = await checkBurstLimit(actor, "brief_create");
    if (burstResult.exceeded) {
      return NextResponse.json(
        { success: false, error: "Rate limit exceeded. Try again later." },
        { status: 429 },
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
        { status: 400 },
      );
    }

    const { settings, cadence, template_type } = validation.data;

    // Content policy validation
    const contentValidation = validateContent({
      watchFor: settings.watchFor,
      whyItMatters: settings.whyItMatters,
    });

    if (!contentValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          code: "CONTENT_POLICY_VIOLATION",
          message: "Input validation failed",
          violations: contentValidation.violations,
        },
        { status: 422 },
      );
    }

    // Generate title from settings.watchFor if enriched format
    let title: string;
    let title_source: string = "user_edited";

    if (settings.watchFor) {
      // Daily rate-limit check for title generation
      const titleGenLimit = await checkRateLimit(
        actor,
        "title_generation",
        TITLE_GENERATION_RATE_LIMITS,
      );
      if (titleGenLimit.exceeded) {
        return NextResponse.json(
          {
            success: false,
            code: "RATE_LIMITED",
            message: "Daily title generation limit exceeded",
            requestId,
          },
          { status: 429 },
        );
      }

      // Enriched watch format - generate AI title
      try {
        const ai = createAIGateway();
        title = await ai.generateTitle({
          watchFor: settings.watchFor,
          industry: settings.industry ?? null,
          geographicFocus: settings.geographicFocus ?? null,
        });
        title_source = "ai_generated";
      } catch (error) {
        // Fallback to first 100 chars of watchFor
        log.error(error, {}, "ai_title_generation_failed");
        captureException(error, {
          context: "POST /api/briefs - title generation",
        });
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
    const limitCheck = await canCreateBriefConfigCheck(supabase, userId);

    if (!limitCheck.allowed) {
      const recommendedTier = getRecommendedUpgradeTier(
        limitCheck.tier,
        "weekly_slots",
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
        { status: 403 },
      );
    }

    // Validate slot availability if cadence is weekly (daily removed in v3.1)
    let slotValidationError: string | null = null;
    if (cadence === "weekly") {
      const currentCount = await countSlotsByType(supabase, userId, cadence);
      const canAssign = canAssignWeeklySlot(limitCheck.tier, currentCount);

      if (!canAssign) {
        const recommendedTier = getRecommendedUpgradeTier(
          limitCheck.tier,
          "weekly_slots",
        );

        return NextResponse.json(
          {
            success: false,
            error: `${cadence} slot limit exceeded`,
            code: "SLOT_LIMIT_EXCEEDED",
            meta: {
              slotType: cadence,
              currentCount,
              maxAllowed: TIER_LIMITS[limitCheck.tier].weekly_slots,
              currentTier: limitCheck.tier,
              recommendedTier,
            },
          },
          { status: 403 },
        );
      }
    }

    // Create brief
    const briefData: BriefConfigInsert = {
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

    // Attempt to create automation slot if cadence is weekly (daily removed in v3.1)
    if (cadence === "weekly") {
      try {
        await assignSlot(supabase, userId, brief.id, cadence);
      } catch (error) {
        // Slot assignment failed - update brief to manual to keep state consistent
        // This ensures generation_cadence matches the actual slot state
        log.error(
          error,
          { briefId: brief.id, cadence },
          "slot_assignment_failed",
        );
        captureException(error, {
          context: "POST /api/briefs - slot assignment",
        });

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
      { status: 201 },
    );
  } catch (error) {
    log.error(error, {}, "create_brief_failed");
    captureException(error, { context: "POST /api/briefs" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
