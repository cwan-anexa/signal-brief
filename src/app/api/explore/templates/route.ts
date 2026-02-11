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
  getCuratedTrackers,
  getTemplateCategories,
} from "@/lib/db/repositories/curated-tracker-repository";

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
  try {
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
    const trackers = await getCuratedTrackers(supabase, {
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
    console.error("Error in GET /api/explore/templates:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
