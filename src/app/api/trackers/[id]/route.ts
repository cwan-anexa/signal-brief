/**
 * Individual Tracker API
 *
 * DELETE /api/trackers/[id]
 * - Deletes a tracker
 * - Cascades to automation slots
 *
 * PATCH /api/trackers/[id]
 * - Updates tracker settings
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  findById,
  update,
  deleteTracker,
} from "@/lib/db/repositories/tracker-repository";
import type { TrackerUpdate } from "@/lib/db/repositories/tracker-repository";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * DELETE /api/trackers/[id]
 *
 * Deletes a tracker and all related data (digests, slots).
 * User must own the tracker.
 *
 * Response:
 * - 204: Success (no content)
 * - 401: Unauthorized
 * - 403: Forbidden (not owner)
 * - 404: Tracker not found
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const supabase = await createServerClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    // Verify tracker exists and ownership
    const tracker = await findById(supabase, id);

    if (!tracker) {
      return NextResponse.json(
        { success: false, error: "Tracker not found" },
        { status: 404 }
      );
    }

    if (tracker.owner_user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Not the tracker owner" },
        { status: 403 }
      );
    }

    // Delete tracker (cascades to slots via FK)
    await deleteTracker(supabase, id);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Error in DELETE /api/trackers/[id]:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/trackers/[id]
 *
 * Updates tracker settings.
 * User must own the tracker.
 *
 * Request body:
 * {
 *   title?: string,
 *   description?: string,
 *   settings?: object,
 *   is_active?: boolean
 * }
 *
 * Response:
 * {
 *   success: true,
 *   data: Tracker
 * }
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const supabase = await createServerClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    // Verify tracker exists and ownership
    const tracker = await findById(supabase, id);

    if (!tracker) {
      return NextResponse.json(
        { success: false, error: "Tracker not found" },
        { status: 404 }
      );
    }

    if (tracker.owner_user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Not the tracker owner" },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { title, description, settings, is_active } = body;

    // Build update object (only include provided fields)
    const updates: TrackerUpdate = {};

    if (title !== undefined) {
      updates.title = title;
    }
    if (description !== undefined) {
      updates.description = description;
    }
    if (settings !== undefined) {
      updates.settings = settings;
    }
    if (is_active !== undefined) {
      updates.is_active = is_active;
    }

    // Update tracker
    const updatedTracker = await update(supabase, id, updates);

    if (!updatedTracker) {
      return NextResponse.json(
        { success: false, error: "Failed to update tracker" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedTracker,
    });
  } catch (error) {
    console.error("Error in PATCH /api/trackers/[id]:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
