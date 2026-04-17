import { NextRequest, NextResponse } from "next/server";
import {
  generateRequestId,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";
import * as briefDeliveryRepo from "@/lib/db/repositories/brief-repository";
import * as briefRepo from "@/lib/db/repositories/brief-config-repository";
import { DatabaseError } from "@/lib/db/repositories/brief-config-repository";
import { getActor } from "@/lib/auth/get-user";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { buildBriefResponse } from "@/lib/services/brief-response-factory";

export const dynamic = "force-dynamic";

/**
 * GET /api/brief/[id]
 * Fetches a previously generated brief delivery by its ID from the database
 *
 * Route params:
 * - id: The brief delivery UUID
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });
  log.info({}, "request_received");

  try {
    // Create Supabase client (service role — brief/delivery reads are public)
    const supabase = createServiceRoleClient();

    // Get actor (authenticated user or anonymous)
    const actor = await getActor();

    // Log actor identity
    log.info(
      {
        actorType: actor.actorType,
        actorId: actor.actorType === "user" ? actor.userId : actor.anonId,
      },
      "actor_identified",
    );

    // Extract the ID from route params
    const { id } = await context.params;

    // Lookup brief delivery from database
    const delivery = await briefDeliveryRepo.findById(id);

    if (!delivery) {
      log.warn({ deliveryId: id }, "brief_delivery_not_found");

      return NextResponse.json(
        createErrorResponse(
          "NOT_FOUND",
          `Brief delivery with ID "${id}" not found`,
          requestId,
        ),
        { status: 404 },
      );
    }

    // Get brief to reconstruct topics/locale/timeframe
    const brief = await briefRepo.findById(supabase, delivery.brief_id);

    if (!brief) {
      log.error(
        new Error("Brief not found"),
        { deliveryId: id, briefId: delivery.brief_id },
        "brief_not_found",
      );

      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Associated brief not found",
          requestId,
        ),
        { status: 500 },
      );
    }

    // Access control: curated brief deliveries are public; private deliveries require ownership
    if (!brief.is_curated) {
      if (actor.actorType !== "user") {
        log.warn({ deliveryId: id }, "anon_access_denied_private_delivery");
        return NextResponse.json(
          createErrorResponse(
            "BAD_REQUEST",
            "Authentication required",
            requestId,
          ),
          { status: 401 },
        );
      }
      if (brief.owner_user_id !== actor.userId) {
        log.warn(
          { deliveryId: id, actorId: actor.userId },
          "forbidden_access_private_delivery",
        );
        return NextResponse.json(
          createErrorResponse("BAD_REQUEST", "Access denied", requestId),
          { status: 403 },
        );
      }
    }

    // Transform database delivery to API response format
    try {
      const digestResponse = buildBriefResponse(delivery, brief);

      log.info(
        {
          deliveryId: id,
          developmentCount: digestResponse.signals.length,
          status: delivery.status,
        },
        "request_succeeded",
      );

      return NextResponse.json(
        createSuccessResponse(digestResponse, requestId),
      );
    } catch (error) {
      log.error(
        error instanceof Error ? error : new Error(String(error)),
        { deliveryId: id },
        "schema_validation_failed",
      );
      captureException(error, {
        context: "GET /api/brief/[id] - schema validation",
      });
      return NextResponse.json(
        createErrorResponse(
          "SCHEMA_MISMATCH",
          "Retrieved brief delivery does not match response schema",
          requestId,
        ),
        { status: 500 },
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
        "database_error",
      );
      captureException(error, {
        context: "GET /api/brief/[id] - database error",
      });

      return NextResponse.json(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Database error occurred",
          requestId,
        ),
        { status: 500 },
      );
    }

    // Handle unexpected errors
    log.error(error, {}, "request_failed");
    captureException(error, { context: "GET /api/brief/[id]" });

    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Unknown error occurred",
        requestId,
      ),
      { status: 500 },
    );
  }
}
