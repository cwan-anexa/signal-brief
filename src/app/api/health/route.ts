import { NextRequest, NextResponse } from "next/server";
import { createSuccessResponse, generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  log.info({}, "request_received");

  try {
    const payload = {
      status: "ok",
      timestamp: new Date().toISOString(),
    };

    log.info({}, "request_succeeded");

    return NextResponse.json(createSuccessResponse(payload, requestId));
  } catch (error) {
    log.error(error, {}, "request_failed");

    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message: "Unexpected error",
        requestId,
      },
      { status: 500 }
    );
  }
}
