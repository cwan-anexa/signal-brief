import { NextRequest, NextResponse } from "next/server";
import {
  DigestResponseSchema,
  type DigestResponse,
} from "@/contracts/digest";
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
import { createServerClient } from "@/lib/supabase/server";
import {
  type DigestContent,
  isValidDigestContent,
} from "@/lib/db/types/digest-types";
import { extractDigestSettingsWithFallback } from "@/lib/services/settings-extractor";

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
    // Create Supabase client
    const supabase = await createServerClient();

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

    // Transform database digest to API response format
    // Type-safe casting with runtime validation
    if (!isValidDigestContent(digest.content)) {
      log.error(
        new Error("Invalid digest content structure"),
        { digestId: id },
        "invalid_digest_content"
      );

      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Invalid digest content structure",
          requestId
        ),
        { status: 500 }
      );
    }
    const content = digest.content as DigestContent;

    // Extract settings using unified extractor with fallback for legacy format
    const normalized = extractDigestSettingsWithFallback(
      tracker.settings,
      tracker.description
    );

    const digestResponse: DigestResponse = {
      id: digest.id,
      trackerTitle: tracker.title,
      trackerDescription: normalized.trackerDescription || undefined,
      isCuratedTracker: tracker.is_curated ?? false,
      developments: content?.developments ?? [],
      generatedAt: content?.generatedAt ?? digest.created_at,
      topics: normalized.topics,
      geographicFocus:
        normalized.enrichedContext.geographicFocus ??
        (normalized.locale.region
          ? `${normalized.locale.country}:${normalized.locale.region}`
          : normalized.locale.country),
      timeframe: normalized.timeframe,
      summary: content?.summary as string | { bottomLine: string; whyItMatters: string; actionNeeded: string; whatToWatch: string; } | undefined,
    };

    // Validate response against schema
    const validatedResponse = DigestResponseSchema.safeParse(digestResponse);

    if (!validatedResponse.success) {
      log.error(
        validatedResponse.error,
        { digestId: id },
        "schema_validation_failed"
      );

      return NextResponse.json(
        createErrorResponse(
          "SCHEMA_MISMATCH",
          "Retrieved digest does not match response schema",
          requestId,
          {
            validationErrors: validatedResponse.error.flatten().fieldErrors,
          }
        ),
        { status: 500 }
      );
    }

    log.info(
      {
        digestId: id,
        developmentCount: validatedResponse.data.developments.length,
        status: digest.status,
      },
      "request_succeeded"
    );

    return NextResponse.json(
      createSuccessResponse(validatedResponse.data, requestId)
    );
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
