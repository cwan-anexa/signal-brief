/**
 * Curated Trackers API
 *
 * GET /api/explore/curated
 * - Public endpoint (no auth required)
 * - Returns all curated trackers with follower counts and categories
 * - Unified endpoint replacing /api/explore/featured and /api/explore/templates
 */

import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  getCuratedBriefConfigs,
  getTemplateCategories,
  getFollowerCounts,
} from "@/lib/db/repositories/curated-brief-config-repository";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

export async function GET() {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "GET",
    path: "/api/explore/curated",
  });
  setSentryRequestContext({
    requestId,
    path: "/api/explore/curated",
    method: "GET",
  });

  try {
    log.info({}, "get_curated_trackers_request");
    const supabase = createServiceRoleClient();

    // Fetch trackers and categories in parallel
    const [trackers, categories] = await Promise.all([
      getCuratedBriefConfigs(supabase),
      getTemplateCategories(supabase),
    ]);

    // Compute follower counts for all curated trackers
    const trackerIds = trackers.map((t) => t.id);
    const followerCounts = await getFollowerCounts(supabase, trackerIds);

    // Sort: featured first, then by created_at descending (already sorted by created_at from repo)
    const sortedTrackers = [...trackers].sort((a, b) => {
      if (a.is_featured && !b.is_featured) return -1;
      if (!a.is_featured && b.is_featured) return 1;
      return 0; // Preserve created_at order from DB query
    });

    // Merge follower counts into tracker data
    const trackersWithCounts = sortedTrackers.map((tracker) => ({
      id: tracker.id,
      title: tracker.title,
      description: tracker.description,
      template_category: tracker.template_category,
      is_featured: tracker.is_featured,
      settings: tracker.settings,
      last_brief_delivery_generated_at:
        tracker.last_brief_delivery_generated_at,
      last_brief_delivery_id: tracker.last_brief_delivery_id,
      unread_signal_count: tracker.unread_signal_count,
      followerCount: followerCounts.get(tracker.id) ?? 0,
    }));

    return NextResponse.json(
      {
        success: true,
        data: {
          categories,
          trackers: trackersWithCounts,
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    log.error(error, {}, "get_curated_trackers_failed");
    captureException(error, { context: "GET /api/explore/curated" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
