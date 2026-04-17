import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getOrGenerateDetail } from "@/lib/services/detail-service";
import * as briefRepo from "@/lib/db/repositories/brief-repository";
import * as pipelineRepo from "@/lib/db/repositories/pipeline-repository";
import * as briefConfigRepo from "@/lib/db/repositories/brief-config-repository";
import { DatabaseError } from "@/lib/db/repositories/brief-config-repository";
import { createLogger } from "@/lib/logging/logger";
import { generateRequestId, createErrorResponse } from "@/lib/api-response";
import { captureException } from "@/lib/monitoring/sentry";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * POST /api/signal/[id]/detail
 *
 * On-demand generation of development detail (Call C).
 * [id] is the brief_delivery UUID; developmentId is supplied in the request body.
 *
 * Flow:
 *  1. Auth guard — must be authenticated
 *  2. Load brief delivery by [id] to get brief_id + run_date
 *  3. Find the V2 pipeline run for that brief + date
 *  4. Delegate to detail-service (cache-first → generate via DevelopmentDetailStage)
 *  5. Return DevelopmentDetailOutput
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "POST",
    path: "/api/signal/[id]/detail",
  });

  log.info({}, "request_received");

  try {
    // 1. Auth guard
    const { userId } = await auth();
    if (!userId) {
      log.warn({}, "unauthenticated_request");
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "Authentication required",
          requestId,
        ),
        { status: 401 },
      );
    }

    const { id: deliveryId } = await params;

    // 2. Parse + validate request body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "Request body must be valid JSON",
          requestId,
        ),
        { status: 400 },
      );
    }

    const developmentId =
      body !== null &&
      typeof body === "object" &&
      "developmentId" in body &&
      typeof (body as Record<string, unknown>).developmentId === "string"
        ? (body as { developmentId: string }).developmentId
        : null;

    if (!developmentId) {
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "developmentId is required",
          requestId,
        ),
        { status: 400 },
      );
    }

    log.info({ deliveryId, developmentId }, "params_resolved");

    // 3. Load brief delivery
    const delivery = await briefRepo.findById(deliveryId);
    if (!delivery) {
      log.warn({ deliveryId }, "delivery_not_found");
      return NextResponse.json(
        createErrorResponse("NOT_FOUND", "Brief delivery not found", requestId),
        { status: 404 },
      );
    }

    // 3a. Authorization: verify the user owns the brief this delivery belongs to
    const supabase = await createServerClient();
    const tracker = await briefConfigRepo.findById(supabase, delivery.brief_id);
    if (!tracker || tracker.owner_user_id !== userId) {
      log.warn(
        { deliveryId, briefId: delivery.brief_id },
        "ownership_check_failed",
      );
      return NextResponse.json(
        createErrorResponse("NOT_FOUND", "Brief delivery not found", requestId),
        { status: 404 },
      );
    }

    // 4. Find pipeline run for this brief + date
    const run = await pipelineRepo.findRunByBriefAndDate(
      delivery.brief_id,
      delivery.run_date,
    );

    if (!run) {
      log.warn(
        { briefId: delivery.brief_id, runDate: delivery.run_date },
        "pipeline_run_not_found",
      );
      return NextResponse.json(
        createErrorResponse(
          "NOT_FOUND",
          "No V2 pipeline run found for this delivery",
          requestId,
        ),
        { status: 404 },
      );
    }

    // 5. Get or generate detail (cache-first)
    const detail = await getOrGenerateDetail(run.id, developmentId, requestId);

    log.info({ developmentId, runId: run.id }, "detail_generated");

    return NextResponse.json({
      success: true,
      data: detail,
      requestId,
    });
  } catch (error) {
    if (error instanceof DatabaseError) {
      log.error(
        error,
        { errorCode: error.code, errorDetails: error.details },
        "database_error",
      );
      captureException(error, {
        context: "POST /api/signal/[id]/detail - database error",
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

    log.error(error, {}, "detail_generation_failed");
    captureException(error, { context: "POST /api/signal/[id]/detail" });
    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        "Failed to generate detail",
        requestId,
      ),
      { status: 500 },
    );
  }
}
