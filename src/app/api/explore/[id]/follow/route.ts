/**
 * Follow/Unfollow Curated Tracker API
 *
 * POST /api/explore/[id]/follow - Follow a curated tracker
 * DELETE /api/explore/[id]/follow - Unfollow a curated tracker
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  subscribe,
  unsubscribe,
  DatabaseError,
} from "@/lib/db/repositories/user-brief-config-subscription-repository";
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
export async function POST(request: NextRequest, context: RouteContext) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "POST",
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: "POST",
  });

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 },
      );
    }

    setSentryRequestContext({
      requestId,
      path: request.nextUrl.pathname,
      method: "POST",
      userId,
    });
    log.info({}, "follow_tracker_request");

    const supabase = await createServerClient();
    const { id } = await context.params;

    // Verify brief exists and is curated
    const { data: tracker, error: trackerError } = await supabase
      .from("briefs")
      .select("id, is_curated")
      .eq("id", id)
      .single();

    // PGRST116 = no rows match .single()
    if (trackerError?.code === "PGRST116" || !tracker) {
      return NextResponse.json(
        { success: false, error: "Curated brief not found" },
        { status: 404 },
      );
    }

    if (trackerError) {
      throw trackerError;
    }

    if (!tracker.is_curated) {
      return NextResponse.json(
        {
          success: false,
          error: "Brief is not a curated brief",
        },
        { status: 404 },
      );
    }

    // Subscribe user to tracker (idempotent)
    await subscribe(userId, id);

    return NextResponse.json({
      success: true,
      data: {
        message: "Successfully followed tracker",
      },
    });
  } catch (error) {
    log.error(error, {}, "follow_tracker_failed");
    captureException(error, { context: "POST /api/explore/[id]/follow" });

    if (error instanceof DatabaseError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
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
export async function DELETE(request: NextRequest, context: RouteContext) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "DELETE",
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: "DELETE",
  });

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 },
      );
    }

    setSentryRequestContext({
      requestId,
      path: request.nextUrl.pathname,
      method: "DELETE",
      userId,
    });
    log.info({}, "unfollow_tracker_request");

    const { id } = await context.params;

    // Unsubscribe user from tracker (idempotent)
    await unsubscribe(userId, id);

    return NextResponse.json({
      success: true,
      data: {
        message: "Successfully unfollowed tracker",
      },
    });
  } catch (error) {
    log.error(error, {}, "unfollow_tracker_failed");
    captureException(error, { context: "DELETE /api/explore/[id]/follow" });

    if (error instanceof DatabaseError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
