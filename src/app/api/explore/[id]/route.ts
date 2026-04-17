/**
 * Curated Tracker Detail API
 *
 * GET /api/explore/[id]
 * - Public endpoint (no auth required)
 * - Returns full curated tracker details with latest digest
 */

import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getCuratedBriefConfigWithDelivery } from "@/lib/db/repositories/curated-brief-config-repository";
import type { BriefDeliveryResponse } from "@/contracts/digest";
import { buildBriefResponse } from "@/lib/services/brief-response-factory";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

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
export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "GET",
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: "GET",
  });

  try {
    log.info({}, "get_explore_tracker_request");
    const supabase = createServiceRoleClient();
    const { id } = await context.params;

    // Get curated tracker with latest digest
    const result = await getCuratedBriefConfigWithDelivery(supabase, id);

    if (!result) {
      return NextResponse.json(
        {
          success: false,
          error: "Curated tracker not found",
        },
        { status: 404 },
      );
    }

    const { latestDigest, ...tracker } = result;

    // Transform digest to DigestResponse format using same logic as /api/digest/[id]
    // This ensures consistency between custom and curated tracker digests
    let digestResponse: BriefDeliveryResponse | null = null;
    let validationWarning: string | undefined;

    if (latestDigest) {
      try {
        digestResponse = buildBriefResponse(latestDigest, tracker);
      } catch (error) {
        log.error(
          error,
          { digestId: latestDigest.id },
          "schema_validation_failed",
        );
        captureException(error, {
          context: "GET /api/explore/[id] - schema validation",
        });
        validationWarning =
          "This digest may not display all features. Please try regenerating it.";
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          tracker,
          latestDigest,
          digestResponse,
        },
        // Include validation warning if digest failed schema validation
        ...(validationWarning && { warning: validationWarning }),
      },
      {
        headers: {
          // Cache-Control: public is safe here — this endpoint serves curated content only (no auth required)
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    log.error(error, {}, "get_explore_tracker_failed");
    captureException(error, { context: "GET /api/explore/[id]" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
