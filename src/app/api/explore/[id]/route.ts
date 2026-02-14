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
import { DigestResponseSchema, type DigestResponse } from "@/contracts/digest";
import * as digestRepo from "@/lib/db/repositories/digest-repository";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET /api/explore/[id]
 *
 * Returns full curated tracker details with latest digest formatted as DigestResponse.
 * Include full digest content (not just preview).
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     tracker: Tracker,
 *     latestDigest: Digest | null,
 *     digestResponse: DigestResponse | null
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

    // Transform digest to DigestResponse format using same logic as /api/digest/[id]
    // This ensures consistency between custom and curated tracker digests
    let digestResponse: DigestResponse | null = null;

    if (latestDigest) {
      // Use the same transformation logic as /api/digest/[id]
      const content = latestDigest.content as any;
      const settings = tracker.settings as any;

      const digestData: DigestResponse = {
        id: latestDigest.id,
        trackerId: tracker.id,
        trackerTitle: tracker.title,
        trackerDescription: tracker.description ?? undefined,
        isCuratedTracker: tracker.is_curated ?? false,
        developments: content?.developments ?? [],
        generatedAt: content?.generatedAt ?? latestDigest.created_at,
        topics: settings?.topics ?? [],
        locale: {
          country: settings?.locale?.country?.toUpperCase() ?? "US",
          region: settings?.locale?.region,
        },
        timeframe: settings?.timeframe ?? "24h",
        summary: content?.summary,
      };

      // Validate response against schema (same as /api/digest/[id])
      const validatedResponse = DigestResponseSchema.safeParse(digestData);

      if (!validatedResponse.success) {
        console.error(
          "Schema validation failed for curated digest:",
          validatedResponse.error
        );
        console.error("Digest ID:", latestDigest.id);
        console.error("Validation errors:", validatedResponse.error.flatten().fieldErrors);
        console.error("This digest may need regeneration with updated schema");
        // Continue without digestResponse - fall back to raw content
      } else {
        digestResponse = validatedResponse.data;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        tracker,
        latestDigest,
        digestResponse,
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
