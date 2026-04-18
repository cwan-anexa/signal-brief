import path from "path";
import fs from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { serverEnv } from "@/lib/env";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";

export const dynamic = "force-dynamic";

const TRACES_DIR = path.join(process.cwd(), ".pipeline-traces");
const TRACE_ID_PATTERN = /^playground-\d+$/;

/**
 * Read a single playground pipeline trace by traceId.
 * GET /api/dev/v2/traces/[traceId]
 *
 * DEVELOPMENT ONLY: Returns 404 in production.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ traceId: string }> },
) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  // Guard 1: block in production
  if (serverEnv.NODE_ENV === "production") {
    return new Response(null, { status: 404 });
  }

  // Guard 2: require authenticated user
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      {
        success: false,
        code: "UNAUTHORIZED",
        message: "Authentication required",
        requestId,
      },
      { status: 401 },
    );
  }

  const { traceId } = await params;

  // Validate traceId to prevent path traversal
  if (!TRACE_ID_PATTERN.test(traceId)) {
    log.warn({ traceId }, "playground_invalid_trace_id");
    return NextResponse.json(
      {
        success: false,
        code: "BAD_REQUEST",
        message: "Invalid traceId format — must match playground-{timestamp}",
        requestId,
      },
      { status: 400 },
    );
  }

  const traceDir = path.join(TRACES_DIR, traceId);

  try {
    let stageEntries;
    try {
      stageEntries = await fs.readdir(traceDir, { withFileTypes: true });
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        return NextResponse.json(
          {
            success: false,
            code: "NOT_FOUND",
            message: `Trace '${traceId}' not found`,
            requestId,
          },
          { status: 404 },
        );
      }
      throw err;
    }

    const stageDirs = stageEntries
      .filter((e) => e.isDirectory())
      .map((e) => e.name);

    const stages = await Promise.all(
      stageDirs.map(async (stageName) => {
        const stageDir = path.join(traceDir, stageName);

        let requestData: unknown = null;
        let responseData: unknown = null;

        try {
          const raw = await fs.readFile(
            path.join(stageDir, "request.json"),
            "utf-8",
          );
          requestData = JSON.parse(raw);
        } catch {
          // Missing or malformed — leave null
        }

        try {
          const raw = await fs.readFile(
            path.join(stageDir, "response.json"),
            "utf-8",
          );
          responseData = JSON.parse(raw);
        } catch {
          // Missing or malformed — leave null
        }

        return {
          name: stageName,
          request: requestData,
          response: responseData,
        };
      }),
    );

    log.info({ traceId, stageCount: stages.length }, "playground_trace_read");

    return NextResponse.json({ traceId, stages }, { status: 200 });
  } catch (error) {
    log.error(error, {}, "playground_trace_read_error");
    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message: "Failed to read trace",
        requestId,
      },
      { status: 500 },
    );
  }
}
