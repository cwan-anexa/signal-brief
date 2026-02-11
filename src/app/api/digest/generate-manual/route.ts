/**
 * POST /api/digest/generate-manual
 *
 * Manually triggers digest generation with credit deduction.
 * Requires authentication and sufficient credit balance.
 *
 * This endpoint is for user-initiated manual refreshes, not automated cron jobs.
 *
 * Request body:
 * {
 *   tracker_id: string
 * }
 *
 * Cost: 8 credits (CREDIT_COSTS.manual_refresh)
 *
 * Response:
 * {
 *   success: true,
 *   digest_id: string,
 *   credits_remaining: number
 * }
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { deductCredits } from "@/lib/db/repositories/credit-repository";
import { hasEnoughCredits, CREDIT_COSTS } from "@/lib/tier/limits";
import { getCreditBalance } from "@/lib/db/repositories/credit-repository";
import { createLogger } from "@/lib/logging/logger";
import { generateRequestId } from "@/lib/api-response";
import { setSentryRequestContext } from "@/lib/monitoring/sentry";
import { getOrGenerateDigest } from "@/lib/services/digest-service";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

interface ManualGenerateRequest {
  tracker_id: string;
}

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });

  log.info({}, "manual_generation_request_received");

  try {
    const supabase = await createServerClient();

    // 1. Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      log.warn({}, "unauthorized_manual_generation_attempt");
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to manually generate digests." },
        { status: 401 }
      );
    }

    // 2. Parse request body
    const body: ManualGenerateRequest = await request.json();
    const { tracker_id } = body;

    if (!tracker_id) {
      return NextResponse.json(
        { error: "tracker_id is required" },
        { status: 400 }
      );
    }

    // 3. Verify tracker ownership
    const tracker = await trackerRepo.findById(tracker_id);
    if (!tracker) {
      return NextResponse.json(
        { error: "Tracker not found" },
        { status: 404 }
      );
    }

    if (tracker.owner_user_id !== user.id) {
      log.warn({ tracker_id, user_id: user.id }, "unauthorized_tracker_access");
      return NextResponse.json(
        { error: "You don't have permission to generate this tracker" },
        { status: 403 }
      );
    }

    // 4. Check credit balance
    const balance = await getCreditBalance(supabase, user.id);
    if (!balance) {
      return NextResponse.json(
        { error: "Failed to check credit balance" },
        { status: 500 }
      );
    }

    const requiredCredits = CREDIT_COSTS.manual_refresh;
    if (!hasEnoughCredits(balance.remaining, requiredCredits)) {
      log.warn(
        { required: requiredCredits, available: balance.remaining },
        "insufficient_credits"
      );
      return NextResponse.json(
        {
          error: `Insufficient credits. Required: ${requiredCredits}, Available: ${balance.remaining}`,
          credits_required: requiredCredits,
          credits_available: balance.remaining,
        },
        { status: 402 } // Payment Required
      );
    }

    // 5. Deduct credits BEFORE generation (fail fast if error)
    const deductionResult = await deductCredits(
      supabase,
      user.id,
      "manual_refresh",
      tracker_id,
      {
        tracker_title: tracker.title,
        requested_at: new Date().toISOString(),
      }
    );

    if (!deductionResult.success) {
      log.error({ error: deductionResult.error }, "credit_deduction_failed");
      return NextResponse.json(
        { error: deductionResult.error || "Failed to deduct credits" },
        { status: 500 }
      );
    }

    log.info(
      {
        tracker_id,
        credits_deducted: requiredCredits,
        new_balance: deductionResult.new_balance,
      },
      "credits_deducted"
    );

    // 6. Generate digest (force regeneration by passing forceRegenerate flag)
    // Extract settings from tracker
    const settings = tracker.settings as {
      topics: string[];
      locale: string;
      timeframe: string;
      maxStories: number;
    };

    const [country, region] = settings.locale.split("-");

    const digest = await getOrGenerateDigest(
      {
        topics: settings.topics,
        locale: { country: country as "en", region: region || "US" },
        timeframe: settings.timeframe as "24h" | "7d" | "30d",
        maxStories: settings.maxStories || 10,
      },
      tracker_id,
      true // forceRegenerate = true for manual refresh
    );

    log.info({ digest_id: digest.id }, "manual_generation_success");

    // 7. Return success with new balance
    return NextResponse.json({
      success: true,
      digest_id: digest.id,
      credits_remaining: deductionResult.new_balance,
      credits_deducted: requiredCredits,
    });
  } catch (error) {
    log.error({ error }, "manual_generation_error");
    return NextResponse.json(
      { error: "Failed to generate digest" },
      { status: 500 }
    );
  }
}
