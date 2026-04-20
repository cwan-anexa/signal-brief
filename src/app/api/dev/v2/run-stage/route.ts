import { z, ZodError } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { AiError } from "@/lib/ai/errors";
import {
  runStageDry,
  type PlaygroundStage,
} from "@/lib/ai/pipelines/brief/v2/playground/run-stage";

export const dynamic = "force-dynamic";

const PLAYGROUND_STAGES = [
  "evidence-pack",
  "developments-core",
  "brief-output",
  "development-detail",
  "qa-response",
] as const;

const requestBodySchema = z.object({
  stage: z.enum(PLAYGROUND_STAGES),
  input: z.unknown().optional(),
  model: z.string().trim().min(1).max(80).optional(),
  systemPrompt: z.string().min(1).max(20000).optional(),
  userPrompt: z.string().min(1).max(200000).optional(),
  maxOutputTokens: z.number().int().min(100).max(32000).optional(),
  reasoningEffort: z
    .enum(["none", "minimal", "low", "medium", "high", "xhigh"])
    .optional(),
  reasoningSummary: z.enum(["auto", "concise", "detailed"]).optional(),
  textVerbosity: z.enum(["low", "medium", "high"]).optional(),
  enableWebSearch: z.boolean().optional(),
  webSearchContextSize: z.enum(["low", "medium", "high"]).optional(),
  maxToolCalls: z.number().int().min(1).max(20).optional(),
  timeoutMs: z.number().int().min(1000).max(600000).optional(),
});

/**
 * Run a single V2 pipeline stage dry (no DB, no persistence).
 * POST /api/dev/v2/run-stage
 *
 * DEVELOPMENT ONLY: Returns 404 in production.
 */
export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  // Production guard: NODE_ENV is the critical safety — dev-only tool
  if (serverEnv.NODE_ENV === "production") {
    return new Response(null, { status: 404 });
  }

  log.info({}, "playground_run_stage_request");

  try {
    const body = await request.json();
    const parsed = requestBodySchema.safeParse(body);

    if (!parsed.success) {
      const issues = parsed.error.issues;
      log.warn({ issues }, "playground_invalid_body");
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_INPUT",
          message: "Invalid request body",
          issues,
          requestId,
        },
        { status: 400 },
      );
    }

    const {
      stage,
      input,
      model,
      systemPrompt,
      userPrompt,
      maxOutputTokens,
      reasoningEffort,
      reasoningSummary,
      textVerbosity,
      enableWebSearch,
      webSearchContextSize,
      maxToolCalls,
      timeoutMs,
    } = parsed.data;

    const result = await runStageDry(stage as PlaygroundStage, input, {
      model,
      systemPrompt,
      userPrompt,
      maxOutputTokens,
      reasoningEffort,
      reasoningSummary,
      textVerbosity,
      enableWebSearch,
      webSearchContextSize,
      maxToolCalls,
      timeoutMs,
    });

    log.info(
      {
        stage,
        model: result.model,
        traceId: result.traceId,
        promptOverridden: !!systemPrompt || !!userPrompt,
      },
      "playground_run_stage_ok",
    );

    return NextResponse.json(
      { success: true, data: result, requestId },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof ZodError) {
      // Input validation error thrown by runStageDry
      log.warn({ issues: error.issues }, "playground_input_zod_error");
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_INPUT",
          message: "Stage input validation failed",
          issues: error.issues,
          requestId,
        },
        { status: 400 },
      );
    }

    // AiError wraps OpenAI/provider failures. The wrapper message is generic
    // ("An unexpected error occurred...") — surface the underlying cause so
    // the playground shows the real reason (e.g. "model X does not exist").
    if (error instanceof AiError) {
      const cause = error.cause;
      const detail = cause?.message ?? error.message;
      log.error(
        error,
        { aiCode: error.code, status: error.status, cause: cause?.message },
        "playground_provider_error",
      );
      return NextResponse.json(
        {
          success: false,
          code: "PROVIDER_ERROR",
          message: `[${error.code}${error.status ? ` ${error.status}` : ""}] ${detail}`,
          requestId,
        },
        { status: 502 },
      );
    }

    if (error instanceof Error) {
      // Detect OpenAI / provider errors by name or message
      const isProviderError =
        error.name === "APIError" ||
        error.name === "OpenAIError" ||
        error.message.toLowerCase().includes("openai") ||
        error.message.toLowerCase().includes("provider") ||
        error.message.toLowerCase().includes("rate limit");

      if (isProviderError) {
        log.error(error, {}, "playground_provider_error");
        return NextResponse.json(
          {
            success: false,
            code: "PROVIDER_ERROR",
            message: error.message,
            requestId,
          },
          { status: 502 },
        );
      }

      log.error(error, {}, "playground_internal_error");
      return NextResponse.json(
        {
          success: false,
          code: "INTERNAL_ERROR",
          message: error.message,
          requestId,
        },
        { status: 500 },
      );
    }

    log.error(error, {}, "playground_unexpected_error");
    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message: "Unexpected error occurred",
        requestId,
      },
      { status: 500 },
    );
  }
}
