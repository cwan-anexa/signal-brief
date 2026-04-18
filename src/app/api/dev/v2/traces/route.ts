import path from "path";
import fs from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { serverEnv } from "@/lib/env";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";

export const dynamic = "force-dynamic";

const TRACES_DIR = path.join(process.cwd(), ".pipeline-traces");
const PLAYGROUND_DIR_PATTERN = /^playground-(\d+)$/;
const MAX_TRACES = 50;

/**
 * List playground pipeline traces.
 * GET /api/dev/v2/traces
 *
 * DEVELOPMENT ONLY: Returns 404 in production.
 */
export async function GET(request: NextRequest) {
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

  log.info({}, "playground_list_traces");

  try {
    let entries;
    try {
      entries = await fs.readdir(TRACES_DIR, { withFileTypes: true });
    } catch (err) {
      // Directory doesn't exist — return empty list
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        return NextResponse.json({ traces: [] }, { status: 200 });
      }
      throw err;
    }

    // Filter playground-* directories and extract timestamps
    const candidates = entries
      .filter((e) => e.isDirectory() && PLAYGROUND_DIR_PATTERN.test(e.name))
      .map((e) => {
        const match = PLAYGROUND_DIR_PATTERN.exec(e.name)!;
        return { traceId: e.name, timestamp: parseInt(match[1], 10) };
      })
      .sort((a, b) => b.timestamp - a.timestamp) // descending
      .slice(0, MAX_TRACES);

    // For each trace, read subdirectory names (stage names)
    const traces = await Promise.all(
      candidates.map(async ({ traceId, timestamp }) => {
        const tracePath = path.join(TRACES_DIR, traceId);
        let stages: string[] = [];
        try {
          const stageEntries = await fs.readdir(tracePath, {
            withFileTypes: true,
          });
          stages = stageEntries
            .filter((e) => e.isDirectory())
            .map((e) => e.name);
        } catch {
          // Skip unreadable trace dirs
        }
        return {
          traceId,
          createdAt: new Date(timestamp).toISOString(),
          stages,
        };
      }),
    );

    return NextResponse.json({ traces }, { status: 200 });
  } catch (error) {
    log.error(error, {}, "playground_list_traces_error");
    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message: "Failed to list traces",
        requestId,
      },
      { status: 500 },
    );
  }
}
