/**
 * Trackers Status API
 *
 * GET /api/trackers/status
 * - Returns unified view of user's trackers and followed curated trackers
 * - Includes status fields for dashboard display
 * - Includes tier limits and slot usage
 */

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { computeNextScheduledTime } from "@/lib/scheduling/compute-next-scheduled-time";
import type { TrackersPageData, TrackerStatus } from "@/app/(app)/trackers/types";
import { TIER_LIMITS } from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";

/**
 * GET /api/trackers/status
 *
 * Returns comprehensive tracker status for the trackers page.
 * Fetches user trackers, followed curated trackers, and tier limits in parallel.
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
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const supabase = await createServerClient();

    // Parallel fetch: profile, user trackers, followed tracker IDs
    const [profileResult, userTrackersResult, subscriptionsResult] = await Promise.all([
      // 1. Get profile with tier limits
      supabase
        .from("profiles")
        .select("subscription_tier, flex_credits_remaining, flex_credits_monthly_allowance")
        .eq("user_id", userId)
        .single(),

      // 2. Get user's trackers
      supabase
        .from("trackers")
        .select("*")
        .eq("owner_user_id", userId)
        .eq("is_active", true)
        .order("created_at", { ascending: false }),

      // 3. Get followed tracker IDs
      supabase
        .from("user_tracker_subscriptions")
        .select("tracker_id")
        .eq("user_id", userId),
    ]);

    // Handle profile errors
    if (profileResult.error || !profileResult.data) {
      return NextResponse.json(
        { success: false, error: "Profile not found" },
        { status: 404 }
      );
    }

    if (userTrackersResult.error) {
      throw new Error(`Failed to fetch user trackers: ${userTrackersResult.error.message}`);
    }

    if (subscriptionsResult.error) {
      throw new Error(`Failed to fetch subscriptions: ${subscriptionsResult.error.message}`);
    }

    const profile = profileResult.data;
    const userTrackers = userTrackersResult.data ?? [];
    const subscriptions = subscriptionsResult.data ?? [];
    const followedTrackerIds = subscriptions.map((s) => s.tracker_id);

    // Fetch followed tracker details (if any)
    let followedTrackers: typeof userTrackers = [];
    if (followedTrackerIds.length > 0) {
      const { data, error } = await supabase
        .from("trackers")
        .select("*")
        .in("id", followedTrackerIds)
        .eq("is_curated", true)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch followed trackers: ${error.message}`);
      }

      followedTrackers = data ?? [];
    }

    // Batch-query today's digest statuses for all trackers (single IN query, no N+1)
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const allTrackerIds = [
      ...userTrackers.map((t) => t.id),
      ...followedTrackers.map((t) => t.id),
    ];

    const digestStatusMap = new Map<string, "pending" | "processing" | "completed" | "failed">();
    if (allTrackerIds.length > 0) {
      const { data: todayDigests, error: digestStatusError } = await supabase
        .from("digests")
        .select("tracker_id, status")
        .in("tracker_id", allTrackerIds)
        .eq("run_date", today);

      if (digestStatusError) {
        throw new Error(`Failed to fetch digest statuses: ${digestStatusError.message}`);
      }

      (todayDigests ?? []).forEach((d) => {
        digestStatusMap.set(
          d.tracker_id,
          d.status as "pending" | "processing" | "completed" | "failed"
        );
      });
    }

    // Get automation slots for user trackers
    const { data: slots, error: slotsError } = await supabase
      .from("automation_slots")
      .select("tracker_id, slot_type")
      .eq("user_id", userId)
      .eq("is_active", true);

    if (slotsError) {
      throw new Error(`Failed to fetch automation slots: ${slotsError.message}`);
    }

    // Create slot map for efficient lookup
    const slotMap = new Map<string, "daily" | "weekly">();
    (slots ?? []).forEach((slot) => {
      slotMap.set(slot.tracker_id, slot.slot_type as "daily" | "weekly");
    });

    // Count slot usage
    const dailySlotsUsed = (slots ?? []).filter((s) => s.slot_type === "daily").length;
    const weeklySlotsUsed = (slots ?? []).filter((s) => s.slot_type === "weekly").length;

    // Get tier limits
    const tier = profile.subscription_tier as SubscriptionTier;
    const tierLimits = TIER_LIMITS[tier];

    // Transform user trackers to TrackerStatus
    const userTrackerStatuses: TrackerStatus[] = userTrackers.map((tracker) => {
      const slotType = slotMap.get(tracker.id);
      const cadence = slotType ?? "manual";

      return {
        id: tracker.id,
        title: tracker.title,
        description: tracker.description,
        is_active: tracker.is_active,
        cadence,
        next_scheduled_at: computeNextScheduledTime(cadence),
        last_digest_id: tracker.last_digest_id,
        last_digest_generated_at: tracker.last_digest_generated_at,
        unread_development_count: tracker.unread_development_count ?? 0,
        last_digest_source_count: tracker.last_digest_source_count ?? 0,
        owner_user_id: tracker.owner_user_id,
        digestStatus: digestStatusMap.get(tracker.id) ?? null,
      };
    });

    // Transform followed trackers to TrackerStatus
    const followedTrackerStatuses: TrackerStatus[] = followedTrackers.map((tracker) => ({
      id: tracker.id,
      title: tracker.title,
      description: tracker.description,
      is_active: tracker.is_active,
      cadence: "curated",
      next_scheduled_at: null, // Curated trackers are managed by system
      last_digest_id: tracker.last_digest_id,
      last_digest_generated_at: tracker.last_digest_generated_at,
      unread_development_count: tracker.unread_development_count ?? 0,
      last_digest_source_count: tracker.last_digest_source_count ?? 0,
      owner_user_id: null,
      follower_count: null, // TODO: Add follower count in future iteration
      is_followed: true,
      template_category: tracker.template_category,
      digestStatus: digestStatusMap.get(tracker.id) ?? null,
    }));

    // Build response
    const response: TrackersPageData = {
      user_trackers: userTrackerStatuses,
      followed_trackers: followedTrackerStatuses,
      daily_slots_used: dailySlotsUsed,
      weekly_slots_used: weeklySlotsUsed,
      tier_limits: {
        max_trackers: tierLimits.trackers_max,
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
    console.error("Error in GET /api/trackers/status:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
