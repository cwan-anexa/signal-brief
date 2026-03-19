/**
 * Briefs Status API
 *
 * GET /api/briefs/status
 * - Returns unified view of user's briefs and followed curated briefs
 * - Includes status fields for dashboard display
 * - Includes tier limits and slot usage
 */

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";
import { computeNextScheduledTime } from "@/lib/scheduling/compute-next-scheduled-time";
import type { BriefsPageData, BriefStatus } from "@/app/(app)/briefs/types";
import { TIER_LIMITS } from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";
import * as profileRepo from "@/lib/db/repositories/profile-repository";

/**
 * GET /api/briefs/status
 *
 * Returns comprehensive brief status for the briefs page.
 * Fetches user briefs, followed curated briefs, and tier limits in parallel.
 *
 * Response:
 * {
 *   success: true,
 *   data: TrackersPageData
 * }
 *
 * Error responses:
 * - 401: Unauthorized (not authenticated)
 * - 404: Profile not found
 * - 500: Internal server error
 */
export async function GET() {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "GET",
    path: "/api/briefs/status",
  });
  setSentryRequestContext({
    requestId,
    path: "/api/briefs/status",
    method: "GET",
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
      path: "/api/briefs/status",
      method: "GET",
      userId,
    });
    log.info({}, "get_briefs_status_request");

    const supabase = await createServerClient();

    // Parallel fetch: profile, user briefs, followed brief IDs
    const [profileResult, userBriefsResult, subscriptionsResult] =
      await Promise.all([
        // 1. Get profile with tier limits
        supabase
          .from("profiles")
          .select(
            "subscription_tier, flex_credits_remaining, flex_credits_monthly_allowance",
          )
          .eq("user_id", userId)
          .single(),

        // 2. Get user's briefs
        supabase
          .from("briefs")
          .select("*")
          .eq("owner_user_id", userId)
          .eq("is_active", true)
          .order("created_at", { ascending: false }),

        // 3. Get followed brief IDs
        supabase
          .from("user_brief_subscriptions")
          .select("brief_id")
          .eq("user_id", userId),
      ]);

    // JIT profile provisioning — create profile on first authenticated access
    // Replaces webhook-based creation (Clerk user.created) for resilience
    let profileData = profileResult.data;
    if (profileResult.error || !profileData) {
      const profile = await profileRepo.getOrCreate(userId);
      profileData = {
        subscription_tier: profile.subscription_tier,
        flex_credits_remaining: profile.flex_credits_remaining,
        flex_credits_monthly_allowance: profile.flex_credits_monthly_allowance,
      };
    }

    if (userBriefsResult.error) {
      throw new Error(
        `Failed to fetch user briefs: ${userBriefsResult.error.message}`,
      );
    }

    if (subscriptionsResult.error) {
      throw new Error(
        `Failed to fetch subscriptions: ${subscriptionsResult.error.message}`,
      );
    }

    const profile = profileData;
    const userBriefs = userBriefsResult.data ?? [];
    const subscriptions = subscriptionsResult.data ?? [];
    const followedBriefIds = subscriptions.map((s) => s.brief_id);

    // Fetch followed brief details (if any)
    let followedBriefs: typeof userBriefs = [];
    let followerCounts: Record<string, number> = {};
    if (followedBriefIds.length > 0) {
      const { data, error } = await supabase
        .from("briefs")
        .select("*")
        .in("id", followedBriefIds)
        .eq("is_curated", true)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch followed briefs: ${error.message}`);
      }

      followedBriefs = data ?? [];

      // Get follower counts for all followed briefs
      const { data: countData } = await supabase
        .from("user_brief_subscriptions")
        .select("brief_id")
        .in("brief_id", followedBriefIds);

      if (countData) {
        followerCounts = countData.reduce(
          (acc, row) => {
            acc[row.brief_id] = (acc[row.brief_id] || 0) + 1;
            return acc;
          },
          {} as Record<string, number>,
        );
      }
    }

    // Get automation slots for user briefs
    const { data: slots, error: slotsError } = await supabase
      .from("automation_slots")
      .select("brief_id, slot_type")
      .eq("user_id", userId)
      .eq("is_active", true);

    if (slotsError) {
      throw new Error(
        `Failed to fetch automation slots: ${slotsError.message}`,
      );
    }

    // Create slot map for efficient lookup
    const slotMap = new Map<string, "daily" | "weekly">();
    (slots ?? []).forEach((slot) => {
      slotMap.set(slot.brief_id, slot.slot_type as "daily" | "weekly");
    });

    // Count slot usage
    const dailySlotsUsed = (slots ?? []).filter(
      (s) => s.slot_type === "daily",
    ).length;
    const weeklySlotsUsed = (slots ?? []).filter(
      (s) => s.slot_type === "weekly",
    ).length;

    // Get tier limits
    const tier = profile.subscription_tier as SubscriptionTier;
    const tierLimits = TIER_LIMITS[tier];

    // Transform user briefs to BriefStatus
    const userBriefStatuses: BriefStatus[] = userBriefs.map((brief) => {
      const slotType = slotMap.get(brief.id);
      const cadence = slotType ?? "manual";

      return {
        id: brief.id,
        title: brief.title,
        description: brief.description,
        is_active: brief.is_active,
        cadence,
        next_scheduled_at: computeNextScheduledTime(cadence),
        last_brief_delivery_id: brief.last_brief_delivery_id,
        last_brief_delivery_generated_at:
          brief.last_brief_delivery_generated_at,
        unread_signal_count: brief.unread_signal_count ?? 0,
        last_digest_source_count: brief.last_digest_source_count ?? 0,
        owner_user_id: brief.owner_user_id,
      };
    });

    // Transform followed briefs to BriefStatus
    const followedBriefStatuses: BriefStatus[] = followedBriefs.map(
      (brief) => ({
        id: brief.id,
        title: brief.title,
        description: brief.description,
        is_active: brief.is_active,
        cadence: "curated",
        next_scheduled_at: null, // Curated briefs are managed by system
        last_brief_delivery_id: brief.last_brief_delivery_id,
        last_brief_delivery_generated_at:
          brief.last_brief_delivery_generated_at,
        unread_signal_count: brief.unread_signal_count ?? 0,
        last_digest_source_count: brief.last_digest_source_count ?? 0,
        owner_user_id: null,
        follower_count: followerCounts[brief.id] ?? 0,
        is_followed: true,
        template_category: brief.template_category,
      }),
    );

    // Build response
    const response: BriefsPageData = {
      user_briefs: userBriefStatuses,
      followed_briefs: followedBriefStatuses,
      daily_slots_used: dailySlotsUsed,
      weekly_slots_used: weeklySlotsUsed,
      tier_limits: {
        max_briefs: tierLimits.trackers_max,
        daily_automation_slots: tierLimits.daily_slots,
        weekly_automation_slots: tierLimits.weekly_slots,
        flex_credits: profile.flex_credits_remaining ?? 0,
        flex_credits_allowance: profile.flex_credits_monthly_allowance ?? 0,
      },
      subscription_tier: profile.subscription_tier,
      user_id: userId,
    };

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    log.error(error, {}, "get_briefs_status_failed");
    captureException(error, { context: "GET /api/briefs/status" });

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
