/**
 * POST /api/trackers/[id]/regenerate-title
 *
 * Regenerates AI title from current watch settings without saving.
 * Returns { success: true, title: string }
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { findById } from "@/lib/db/repositories/tracker-repository";
import { generateWatchTitle } from "@/lib/ai/generate-title";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const supabase = await createServerClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const tracker = await findById(supabase, id);

    if (!tracker) {
      return NextResponse.json(
        { success: false, error: "Tracker not found" },
        { status: 404 }
      );
    }

    if (tracker.owner_user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    // Extract settings for title generation
    const settings = tracker.settings as Record<string, unknown>;
    const watchFor = String(settings?.watchFor ?? tracker.title ?? "");
    const industry = settings?.industry ? String(settings.industry) : null;
    const geographicFocus = settings?.geographicFocus ? String(settings.geographicFocus) : null;

    const title = await generateWatchTitle({
      watchFor,
      industry,
      geographicFocus,
    });

    return NextResponse.json({
      success: true,
      title,
    });
  } catch (error) {
    console.error("Error in POST /api/trackers/[id]/regenerate-title:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
