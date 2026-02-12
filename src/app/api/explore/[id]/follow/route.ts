/**
 * Follow/Unfollow Curated Tracker API
 *
 * POST /api/explore/[id]/follow - Follow a curated tracker
 * DELETE /api/explore/[id]/follow - Unfollow a curated tracker
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  subscribe,
  unsubscribe,
  DatabaseError,
} from "@/lib/db/repositories/user-tracker-subscription-repository";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/**
 * POST /api/explore/[id]/follow
 *
 * Follow a curated tracker. Idempotent - returns success even if already following.
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     message: string
 *   }
 * }
 *
 * Error responses:
 * - 401: Not authenticated
 * - 404: Curated tracker not found or not curated
 * - 500: Internal server error
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const supabase = await createServerClient();
    const { id } = await context.params;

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

    // Verify tracker exists and is curated
    const { data: tracker, error: trackerError } = await supabase
      .from("trackers")
      .select("id, is_curated")
      .eq("id", id)
      .single();

    // PGRST116 = no rows match .single()
    if (trackerError?.code === "PGRST116" || !tracker) {
      return NextResponse.json(
        { success: false, error: "Curated tracker not found" },
        { status: 404 }
      );
    }

    if (trackerError) {
      throw trackerError;
    }

    if (!tracker.is_curated) {
      return NextResponse.json(
        {
          success: false,
          error: "Tracker is not a curated tracker",
        },
        { status: 404 }
      );
    }

    // Subscribe user to tracker (idempotent)
    await subscribe(user.id, id);

    return NextResponse.json({
      success: true,
      data: {
        message: "Successfully followed tracker",
      },
    });
  } catch (error) {
    console.error("Error in POST /api/explore/[id]/follow:", error);

    if (error instanceof DatabaseError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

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
 * DELETE /api/explore/[id]/follow
 *
 * Unfollow a curated tracker. Idempotent - returns success even if not following.
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     message: string
 *   }
 * }
 *
 * Error responses:
 * - 401: Not authenticated
 * - 500: Internal server error
 */
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const supabase = await createServerClient();
    const { id } = await context.params;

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

    // Unsubscribe user from tracker (idempotent)
    await unsubscribe(user.id, id);

    return NextResponse.json({
      success: true,
      data: {
        message: "Successfully unfollowed tracker",
      },
    });
  } catch (error) {
    console.error("Error in DELETE /api/explore/[id]/follow:", error);

    if (error instanceof DatabaseError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
