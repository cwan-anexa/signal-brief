import { NextRequest, NextResponse } from "next/server";
import type { DigestResponse } from "@/contracts/digest";
import {
  generateRequestId,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { DatabaseError } from "@/lib/db/repositories/tracker-repository";
import { getActor } from "@/lib/auth/get-user";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { buildDigestResponse } from "@/lib/services/digest-response-factory";

export const dynamic = "force-dynamic";

/**
 * GET /api/digest/[id]
 * Fetches a previously generated digest by its ID from the database
 *
 * Route params:
 * - id: The digest UUID
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  log.info({}, "request_received");

  try {
    // Create Supabase client (service role — digest/tracker reads are public)
    const supabase = createServiceRoleClient();

    // Get actor (authenticated user or anonymous)
    const actor = await getActor();

    // Log actor identity
    log.info(
      {
        actorType: actor.actorType,
        actorId: actor.actorType === "user" ? actor.userId : actor.anonId,
      },
      "actor_identified"
    );

    // Extract the ID from route params
    const { id } = await context.params;

    // Lookup digest from database
    const digest = await digestRepo.findById(id);

    if (!digest) {
      log.warn({ digestId: id }, "digest_not_found");

      return NextResponse.json(
        createErrorResponse(
          "NOT_FOUND",
          `Digest with ID "${id}" not found`,
          requestId
        ),
        { status: 404 }
      );
    }

    // Get tracker to reconstruct topics/locale/timeframe
    const tracker = await trackerRepo.findById(supabase, digest.tracker_id);

    if (!tracker) {
      log.error(
        new Error("Tracker not found"),
        { digestId: id, trackerId: digest.tracker_id },
        "tracker_not_found"
      );

      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Associated tracker not found",
          requestId
        ),
        { status: 500 }
      );
    }

    // Access control: curated tracker digests are public; private digests require ownership
    if (!tracker.is_curated) {
      if (actor.actorType !== "user") {
        log.warn({ digestId: id }, "anon_access_denied_private_digest");
        return NextResponse.json(
          createErrorResponse("BAD_REQUEST", "Authentication required", requestId),
          { status: 401 }
        );
      }
      if (tracker.owner_user_id !== actor.userId) {
        log.warn({ digestId: id, actorId: actor.userId }, "forbidden_access_private_digest");
        return NextResponse.json(
          createErrorResponse("BAD_REQUEST", "Access denied", requestId),
          { status: 403 }
        );
      }
    }

    // Transform database digest to API response format
    try {
      const digestResponse = buildDigestResponse(digest, tracker);

      log.info(
        {
          digestId: id,
          developmentCount: digestResponse.developments.length,
          status: digest.status,
        },
        "request_succeeded"
      );

      return NextResponse.json(
        createSuccessResponse(digestResponse, requestId)
      );
    } catch (error) {
      log.error(
        error instanceof Error ? error : new Error(String(error)),
        { digestId: id },
        "schema_validation_failed"
      );
      return NextResponse.json(
        createErrorResponse(
          "SCHEMA_MISMATCH",
          "Retrieved digest does not match response schema",
          requestId
        ),
        { status: 500 }
      );
    }
  } catch (error) {
    // Handle database errors
    if (error instanceof DatabaseError) {
      log.error(
        error,
        {
          errorCode: error.code,
          errorDetails: error.details,
        },
        "database_error"
      );

      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Database error occurred",
          requestId
        ),
        { status: 500 }
      );
    }

    // Handle unexpected errors
    log.error(error, {}, "request_failed");

    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Unknown error occurred",
        requestId
      ),
      { status: 500 }
    );
  }
}
