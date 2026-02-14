/**
 * Internal Digest Generation API
 *
 * Used by server-side processes (cron jobs, scripts) to generate digests.
 * Uses the same digest-service.getOrGenerateDigest() logic as custom trackers.
 *
 * This is NOT exposed to HTTP clients - only called from server code.
 * Authorization: X-Internal-Secret header (environment variable check)
 */

import { NextRequest, NextResponse } from "next/server";
import { generateRequestId, createSuccessResponse, createErrorResponse } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { getOrGenerateDigest } from "@/lib/services/digest-service";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { createServerClient } from "@/lib/supabase/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  tracker_id: z.string().uuid(),
  run_date: z.string().date().optional(),
});

type Request = z.infer<typeof RequestSchema>;

/**
 * POST /api/internal/digest/generate
 *
 * Internal endpoint for server-side digest generation.
 * Validates X-Internal-Secret header for authorization.
 */
export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "POST",
    path: "/api/internal/digest/generate",
  });

  try {
    // Validate internal authorization
    const internalSecret = request.headers.get("X-Internal-Secret");
    const expectedSecret = process.env.INTERNAL_API_SECRET;

    if (!expectedSecret || internalSecret !== expectedSecret) {
      log.warn({}, "unauthorized_internal_api_call");
      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Invalid internal API secret",
          requestId
        ),
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);

    if (!parsed.success) {
      log.warn(
        { errors: parsed.error.flatten().fieldErrors },
        "validation_failed"
      );
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "Invalid request parameters",
          requestId,
          { validationErrors: parsed.error.flatten().fieldErrors }
        ),
        { status: 400 }
      );
    }

    const { tracker_id, run_date } = parsed.data;
    const normalizedDate = run_date || new Date().toISOString().split("T")[0];

    log.info(
      { tracker_id, run_date: normalizedDate },
      "digest_generation_requested"
    );

    // Verify tracker exists and is active
    const supabase = await createServerClient();
    const tracker = await trackerRepo.findById(supabase, tracker_id);

    if (!tracker) {
      log.warn({ tracker_id }, "tracker_not_found");
      return NextResponse.json(
        createErrorResponse(
          "NOT_FOUND",
          `Tracker "${tracker_id}" not found`,
          requestId
        ),
        { status: 404 }
      );
    }

    if (!tracker.is_active) {
      log.warn({ tracker_id, title: tracker.title }, "tracker_inactive");
      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          `Tracker "${tracker.title}" is inactive`,
          requestId
        ),
        { status: 400 }
      );
    }

    // Generate digest using unified service
    const result = await getOrGenerateDigest({
      trackerId: tracker_id,
      runDate: normalizedDate,
      requestId,
    });

    log.info(
      {
        tracker_id,
        digest_id: result.digest.id,
        cache_hit: result.cacheHit,
        development_count: (result.digest.content as any)?.developments?.length ?? 0,
      },
      "digest_generation_succeeded"
    );

    return NextResponse.json(
      createSuccessResponse(
        {
          digest_id: result.digest.id,
          tracker_id: result.digest.tracker_id,
          cache_hit: result.cacheHit,
          status: result.digest.status,
          generated_at: result.digest.created_at,
        },
        requestId
      )
    );
  } catch (error) {
    log.error(error, {}, "request_failed");

    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        errorMessage,
        requestId
      ),
      { status: 500 }
    );
  }
}
