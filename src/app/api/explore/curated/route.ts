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
  getCuratedTrackers,
  getTemplateCategories,
  getFollowerCounts,
} from "@/lib/db/repositories/curated-tracker-repository";

export async function GET() {
  try {
    const supabase = createServiceRoleClient();

    // Fetch trackers and categories in parallel
    const [trackers, categories] = await Promise.all([
      getCuratedTrackers(supabase),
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
      last_brief_delivery_generated_at: tracker.last_brief_delivery_generated_at,
      last_brief_delivery_id: tracker.last_brief_delivery_id,
      unread_signal_count: tracker.unread_signal_count,
      followerCount: followerCounts.get(tracker.id) ?? 0,
    }));

    return NextResponse.json({
      success: true,
      data: {
        categories,
        trackers: trackersWithCounts,
      },
    });
  } catch (error) {
    console.error("Error in GET /api/explore/curated:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
