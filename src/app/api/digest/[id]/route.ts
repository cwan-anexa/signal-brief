import { NextRequest, NextResponse } from "next/server";
import { getDigestById } from "@/lib/mockDigest";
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

export const dynamic = "force-dynamic";

/**
 * GET /api/digest/[id]
 * Fetches a previously generated digest by its ID
 *
 * Mock strategy:
 * - Digests are stored in a module-level cache (Map) when generated via POST /api/digest/generate
 * - This endpoint looks up the digest by ID from the cache
 * - Returns 404 if the digest ID is not found
 * - In production, this would query a database instead of using an in-memory cache
 *
 * Route params:
 * - id: The digest ID (e.g., "digest-123456")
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
    // Extract the ID from route params
    // In Next.js App Router, params is a Promise
    const { id } = await context.params;

    // Lookup digest from mock cache (already in DigestResponse format)
    const digestResponse = getDigestById(id);

    if (!digestResponse) {
      // Return 404 + error envelope when digest is not found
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

    // Validate response against schema (defensive programming)
    const validatedResponse = DigestResponseSchema.safeParse(digestResponse);

    if (!validatedResponse.success) {
      // This should never happen in mock mode, but handle it defensively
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

    log.info({ digestId: id, storyCount: validatedResponse.data.stories.length }, "request_succeeded");

    // Return success envelope
    return NextResponse.json(
      createSuccessResponse(validatedResponse.data, requestId)
    );
  } catch (error) {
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
