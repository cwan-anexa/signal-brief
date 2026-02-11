/**
 * Featured Curated Trackers API
 *
 * GET /api/explore/featured
 * - Public endpoint (no auth required)
 * - Returns featured curated trackers with preview of latest digest
 */

import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getFeaturedTrackers } from "@/lib/db/repositories/curated-tracker-repository";

/**
 * GET /api/explore/featured
 *
 * Returns featured curated trackers with preview of latest digest.
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     featured: Array<{
 *       tracker: Tracker,
 *       latestDigest: {
 *         id: string,
 *         generatedAt: string,
 *         summary: string,
 *         developmentCount: number
 *       } | null
 *     }>
 *   }
 * }
 */
export async function GET() {
  try {
    const supabase = await createServerClient();

    // Get featured trackers with latest digests
    const trackersWithDigests = await getFeaturedTrackers(supabase);

    // Transform response to match API contract
    const featured = trackersWithDigests.map(({ latestDigest, ...tracker }) => ({
      tracker,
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
    }));

    return NextResponse.json({
      success: true,
      data: {
        featured,
      },
    });
  } catch (error) {
    console.error("Error in GET /api/explore/featured:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
