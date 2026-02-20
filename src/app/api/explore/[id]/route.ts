/**
 * Curated Tracker Detail API
 *
 * GET /api/explore/[id]
 * - Public endpoint (no auth required)
 * - Returns full curated tracker details with latest digest
 */

import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getCuratedTrackerWithDigest } from "@/lib/db/repositories/curated-tracker-repository";
import type { DigestResponse } from "@/contracts/digest";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import { buildDigestResponse } from "@/lib/services/digest-response-factory";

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
    const supabase = createServiceRoleClient();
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
    let validationWarning: string | undefined;

    if (latestDigest) {
      try {
        digestResponse = buildDigestResponse(latestDigest, tracker);
      } catch (error) {
        console.error("Schema validation failed for curated digest:", error);
        console.error("Digest ID:", latestDigest.id);
        console.error("This digest may need regeneration with updated schema");
        validationWarning = "This digest may not display all features. Please try regenerating it.";
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        tracker,
        latestDigest,
        digestResponse,
      },
      // Include validation warning if digest failed schema validation
      ...(validationWarning && { warning: validationWarning }),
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
