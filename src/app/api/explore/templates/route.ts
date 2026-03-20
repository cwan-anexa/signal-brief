/**
 * Template Library API
 *
 * GET /api/explore/templates
 * - Public endpoint (no auth required)
 * - Returns curated trackers grouped by category
 * - Supports filtering by category and featured status
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  getCuratedBriefConfigs,
  getTemplateCategories,
} from "@/lib/db/repositories/curated-brief-config-repository";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

/**
 * GET /api/explore/templates
 *
 * Returns template library grouped by category.
 * Supports query params: ?category=Technology&featured=true
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     categories: string[],
 *     trackers: Tracker[]
 *   }
 * }
 */
export async function GET(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "GET",
    path: "/api/explore/templates",
  });
  setSentryRequestContext({
    requestId,
    path: "/api/explore/templates",
    method: "GET",
  });

  try {
    log.info({}, "get_templates_request");
    const supabase = await createServerClient();
    const searchParams = request.nextUrl.searchParams;

    // Parse query parameters
    const category = searchParams.get("category") ?? undefined;
    const featuredParam = searchParams.get("featured");
    const featured =
      featuredParam !== null ? featuredParam === "true" : undefined;

    // Get template categories
    const categories = await getTemplateCategories(supabase);

    // Get trackers with optional filters
    const trackers = await getCuratedBriefConfigs(supabase, {
      category,
      featured,
    });

    return NextResponse.json({
      success: true,
      data: {
        categories,
        trackers,
      },
    });
  } catch (error) {
    log.error(error, {}, "get_templates_failed");
    captureException(error, { context: "GET /api/explore/templates" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
