/**
 * User's Followed Curated Trackers API
 *
 * GET /api/explore/followed
 * - Requires authentication
 * - Returns all curated trackers the user is following
 * - Returns data in ExploreTrackerData shape for explore page
 */

import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  findSubscribedTrackerIds,
  DatabaseError,
} from "@/lib/db/repositories/user-tracker-subscription-repository";
import { getFollowerCounts } from "@/lib/db/repositories/curated-tracker-repository";

/**
 * GET /api/explore/followed
 *
 * Returns all curated trackers that the authenticated user is following.
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     trackers: Array<{
 *       id: string,
 *       title: string,
 *       description: string | null,
 *       template_category: string | null,
 *       is_featured: boolean,
 *       settings: object,
 *       last_digest_generated_at: string | null,
 *       last_digest_id: string | null,
 *       unread_development_count: number,
 *       followerCount: number
 *     }>
 *   }
 * }
 *
 * Error responses:
 * - 401: Not authenticated
 * - 500: Internal server error
 */
export async function GET() {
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

    // Get tracker IDs user is subscribed to
    const trackerIds = await findSubscribedTrackerIds(user.id);

    if (trackerIds.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          trackers: [],
        },
      });
    }

    // Get full tracker details
    const { data: trackers, error: trackersError } = await supabase
      .from("trackers")
      .select("*")
      .in("id", trackerIds)
      .eq("is_curated", true)
      .order("created_at", { ascending: false });

    if (trackersError) {
      throw trackersError;
    }

    if (!trackers || trackers.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          trackers: [],
        },
      });
    }

    // Get follower counts for all followed trackers
    const followerCounts = await getFollowerCounts(supabase, trackerIds);

    // Transform to ExploreTrackerData shape
    const trackersWithCounts = trackers.map((tracker) => ({
      id: tracker.id,
      title: tracker.title,
      description: tracker.description,
      template_category: tracker.template_category,
      is_featured: tracker.is_featured,
      settings: tracker.settings,
      last_digest_generated_at: tracker.last_digest_generated_at,
      last_digest_id: tracker.last_digest_id,
      unread_development_count: tracker.unread_development_count,
      followerCount: followerCounts.get(tracker.id) ?? 0,
    }));

    return NextResponse.json({
      success: true,
      data: {
        trackers: trackersWithCounts,
      },
    });
  } catch (error) {
    console.error("Error in GET /api/explore/followed:", error);

    if (error instanceof DatabaseError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
