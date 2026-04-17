/**
 * User's Followed Curated Trackers API
 *
 * GET /api/explore/followed
 * - Requires authentication
 * - Returns all curated trackers the user is following
 * - Returns data in ExploreTrackerData shape for explore page
 */

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  findSubscribedBriefConfigIds,
  DatabaseError,
} from "@/lib/db/repositories/user-brief-config-subscription-repository";
import { getFollowerCounts } from "@/lib/db/repositories/curated-brief-config-repository";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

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
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "GET",
    path: "/api/explore/followed",
  });
  setSentryRequestContext({
    requestId,
    path: "/api/explore/followed",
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
      path: "/api/explore/followed",
      method: "GET",
      userId,
    });
    log.info({}, "get_followed_trackers_request");

    const supabase = await createServerClient();

    // Get tracker IDs user is subscribed to
    const trackerIds = await findSubscribedBriefConfigIds(userId);

    if (trackerIds.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          trackers: [],
        },
      });
    }

    // Get full brief details
    const { data: trackers, error: trackersError } = await supabase
      .from("briefs")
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
      last_brief_delivery_generated_at:
        tracker.last_brief_delivery_generated_at,
      last_brief_delivery_id: tracker.last_brief_delivery_id,
      unread_signal_count: tracker.unread_signal_count,
      followerCount: followerCounts.get(tracker.id) ?? 0,
    }));

    return NextResponse.json({
      success: true,
      data: {
        trackers: trackersWithCounts,
      },
    });
  } catch (error) {
    log.error(error, {}, "get_followed_trackers_failed");
    captureException(error, { context: "GET /api/explore/followed" });

    if (error instanceof DatabaseError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
