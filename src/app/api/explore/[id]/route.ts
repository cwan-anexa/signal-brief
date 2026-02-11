/**
 * Curated Tracker Detail API
 *
 * GET /api/explore/[id]
 * - Public endpoint (no auth required)
 * - Returns full curated tracker details with latest digest
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getCuratedTrackerWithDigest } from "@/lib/db/repositories/curated-tracker-repository";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET /api/explore/[id]
 *
 * Returns full curated tracker details with latest digest.
 * Include full digest content (not just preview).
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     tracker: Tracker,
 *     latestDigest: Digest | null
 *   }
 * }
 *
 * Error responses:
 * - 404: Tracker not found
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const supabase = await createServerClient();
    const { id } = await context.params;

    // Get curated tracker with latest digest
    const result = await getCuratedTrackerWithDigest(supabase, id);

    if (!result) {
      return NextResponse.json(
        {
          success: false,
          error: "Curated tracker not found",
        },
        { status: 404 }
      );
    }

    const { latestDigest, ...tracker } = result;

    return NextResponse.json({
      success: true,
      data: {
        tracker,
        latestDigest,
      },
    });
  } catch (error) {
    console.error("Error in GET /api/explore/[id]:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
