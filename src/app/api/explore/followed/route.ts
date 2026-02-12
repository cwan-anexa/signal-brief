/**
 * User's Followed Curated Trackers API
 *
 * GET /api/explore/followed
 * - Requires authentication
 * - Returns all curated trackers the user is following
 */

import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  findSubscribedTrackerIds,
  DatabaseError,
} from "@/lib/db/repositories/user-tracker-subscription-repository";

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
 *       description: string,
 *       template_type: string | null,
 *       template_category: string | null,
 *       template_outcome: string | null,
 *       settings: object,
 *       created_at: string,
 *       latestDigest: {
 *         id: string,
 *         generatedAt: string,
 *         summary: string,
 *         developmentCount: number
 *       } | null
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

    // Get latest digest for each tracker
    const { data: digests, error: digestsError } = await supabase
      .from("digests")
      .select("*")
      .in("tracker_id", trackerIds)
      .eq("status", "completed")
      .order("created_at", { ascending: false });

    if (digestsError) {
      throw digestsError;
    }

    // Create a map of tracker_id -> latest digest
    const digestMap = new Map<string, typeof digests[0]>();
    (digests ?? []).forEach((digest) => {
      if (!digestMap.has(digest.tracker_id)) {
        digestMap.set(digest.tracker_id, digest);
      }
    });

    // Transform response to match API contract
    const trackersWithDigests = trackers.map((tracker) => {
      const latestDigest = digestMap.get(tracker.id);

      return {
        id: tracker.id,
        title: tracker.title,
        description: tracker.description,
        template_type: tracker.template_type,
        template_category: tracker.template_category,
        template_outcome: tracker.template_outcome,
        settings: tracker.settings,
        created_at: tracker.created_at,
        latestDigest: latestDigest
          ? {
              id: latestDigest.id,
              generatedAt: latestDigest.created_at,
              summary:
                (latestDigest.content as { summary?: string })?.summary ??
                "No summary available",
              developmentCount:
                (latestDigest.content as { developments?: unknown[] })
                  ?.developments?.length ?? 0,
            }
          : null,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        trackers: trackersWithDigests,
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
