/**
 * Featured Curated Trackers API
 *
 * GET /api/explore/featured
 * - Public endpoint (no auth required)
 * - Returns featured curated trackers with preview of latest digest
 */

import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getFeaturedBriefConfigs } from "@/lib/db/repositories/curated-brief-config-repository";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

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
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "GET",
    path: "/api/explore/featured",
  });
  setSentryRequestContext({
    requestId,
    path: "/api/explore/featured",
    method: "GET",
  });

  try {
    log.info({}, "get_featured_trackers_request");
    const supabase = await createServerClient();

    // Get featured trackers with latest digests
    const trackersWithDigests = await getFeaturedBriefConfigs(supabase);

    // Transform response to match API contract
    const featured = trackersWithDigests.map(
      ({ latestDigest, ...tracker }) => ({
        tracker,
        latestDigest: latestDigest
          ? {
              id: latestDigest.id,
              generatedAt: latestDigest.created_at,
              summary:
                (latestDigest.content as { summary?: string })?.summary ??
                "No summary available",
              developmentCount:
                (latestDigest.content as { signals?: unknown[] })?.signals
                  ?.length ?? 0,
            }
          : null,
      }),
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          featured,
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    log.error(error, {}, "get_featured_trackers_failed");
    captureException(error, { context: "GET /api/explore/featured" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
