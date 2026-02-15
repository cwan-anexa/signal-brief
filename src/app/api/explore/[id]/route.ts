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
import {
  type DigestContent,
  isValidDigestContent,
} from "@/lib/db/types/digest-types";
import { extractDigestSettingsWithFallback } from "@/lib/services/settings-extractor";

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
    let validationWarning: string | undefined;

    if (latestDigest) {
      // Use the same transformation logic as /api/digest/[id]
      // Type-safe casting with runtime validation
      if (!isValidDigestContent(latestDigest.content)) {
        console.warn(`Invalid digest content for curated tracker ${id}, digest ${latestDigest.id}`);
        validationWarning = "Latest digest has invalid content structure";
      }
      const content = latestDigest.content as DigestContent;

      // Extract settings using unified extractor with fallback for legacy format
      const normalized = extractDigestSettingsWithFallback(
        tracker.settings,
        tracker.description
      );

      const digestData: DigestResponse = {
        id: latestDigest.id,
        trackerId: tracker.id,
        trackerTitle: tracker.title,
        trackerDescription: normalized.trackerDescription || undefined,
        isCuratedTracker: tracker.is_curated ?? false,
        developments: content?.developments ?? [],
        generatedAt: content?.generatedAt ?? latestDigest.created_at,
        topics: normalized.topics,
        geographicFocus:
          normalized.enrichedContext.geographicFocus ??
          (normalized.locale.region
            ? `${normalized.locale.country}:${normalized.locale.region}`
            : normalized.locale.country),
        timeframe: normalized.timeframe,
        summary: content?.summary as string | { bottomLine: string; whyItMatters: string; actionNeeded: string; whatToWatch: string; } | undefined,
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

        // Set warning for client and continue without digestResponse
        validationWarning = "This digest may not display all features. Please try regenerating it.";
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
