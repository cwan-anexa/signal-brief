/**
 * OpenAI Responses API Provider
 *
 * Encapsulates the structured output call pattern using openai.responses.parse()
 * with retry + timeout logic. This is the ONLY module that uses openai.responses.
 *
 * Key Design Principles:
 * 1. Single responsibility: structured output calls only
 * 2. Retry + timeout: exponential backoff via withRetryAndTimeout (private)
 * 3. No debug console.log — use structured logging only
 * 4. Server-only: NEVER import in client code
 */

import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import type {
  ResponseIncludable,
  Tool,
} from "openai/resources/responses/responses";
import type { ReasoningEffort } from "openai/resources/shared";
import { openai } from "../client";
import { createLogger } from "@/lib/logging/logger";
import {
  AiError,
  AiErrorCode,
  toAiError,
  calculateBackoff,
  sleep,
} from "../errors";
import {
  AI_TIMEOUT_MS,
  AI_RETRY_ATTEMPTS,
  AI_RETRY_BASE_DELAY_MS,
} from "../config";
import { writeTrace, isTraceEnabled } from "./trace";

export interface ResponsesConfig {
  model: string;
  maxOutputTokens: number;
  tools?: Tool[];
  include?: ResponseIncludable[];
  timeoutMs?: number;
  maxAttempts?: number;
  /** Groups trace files under this ID (e.g. runId). Falls back to timestamp. */
  traceId?: string;
  /** Sampling temperature 0–2. Omit to use OpenAI default. */
  temperature?: number;
  /** Reasoning effort for reasoning models (gpt-5, o-series). Omit to use model default. */
  reasoningEffort?: ReasoningEffort;
  /** Reasoning summary detail level. Only sent when reasoningEffort is also set. */
  reasoningSummary?: "auto" | "concise" | "detailed";
  /** Verbosity hint for response text. Omit to use OpenAI default. */
  textVerbosity?: "low" | "medium" | "high";
  /** Cap on tool calls per response. Only applied when tools are configured. Default 3. */
  maxToolCalls?: number;
}

/**
 * Structured output via OpenAI Responses API with retry + timeout.
 *
 * @param messages - Input messages (user/assistant turns)
 * @param config - Model and execution configuration
 * @param schema - Zod schema for structured output validation
 * @param schemaName - Name used by zodTextFormat (must be a valid identifier)
 * @returns Parsed output (typed by schema) and raw API response
 * @throws {AiError} On non-retryable errors or exhausted retries
 */
export async function structuredOutput<T extends z.ZodType>(
  messages: Array<{
    role: string;
    content: string | Array<{ type: string; text?: string }>;
  }>,
  config: ResponsesConfig,
  schema: T,
  schemaName: string,
): Promise<{ parsed: z.infer<T>; raw: unknown }> {
  const {
    model,
    maxOutputTokens,
    tools,
    include,
    timeoutMs = AI_TIMEOUT_MS,
    maxAttempts = AI_RETRY_ATTEMPTS + 1,
    traceId,
    temperature,
    reasoningEffort,
    reasoningSummary,
    textVerbosity,
    maxToolCalls,
  } = config;

  const textFormat = zodTextFormat(schema, schemaName);

  // Conditionally include optional params so we don't override OpenAI defaults
  // by sending nulls/undefineds.
  const apiParams: Record<string, unknown> = {
    model,
    max_output_tokens: maxOutputTokens,
    input: messages,
    tools,
    text: textVerbosity
      ? { format: textFormat, verbosity: textVerbosity }
      : { format: textFormat },
    include,
  };
  // When tools are configured, force the model to call them at least once and
  // cap how many tool calls it can make per response.
  if (tools && tools.length > 0) {
    apiParams.tool_choice = "required";
    apiParams.max_tool_calls =
      typeof maxToolCalls === "number" && maxToolCalls > 0 ? maxToolCalls : 1;
  }
  if (typeof temperature === "number") apiParams.temperature = temperature;
  if (reasoningEffort) {
    apiParams.reasoning = {
      effort: reasoningEffort,
      ...(reasoningSummary ? { summary: reasoningSummary } : {}),
    };
  }

  const shouldTrace = isTraceEnabled();

  const response = await withRetryAndTimeout(
    () =>
      openai.responses.parse({
        ...apiParams,
        input: messages as Parameters<
          typeof openai.responses.parse
        >[0]["input"],
      }),
    { maxAttempts, timeoutMs },
  );

  const parsed = response.output_parsed as z.infer<T>;

  // Always inspect OpenAI's completion signal — even when output_parsed is
  // non-null. Partial JSON that ends with a closing `}` / `]` can satisfy
  // zodTextFormat and max-length-only schemas while still containing
  // mid-clause or mid-UTF-8 truncation. Treat incomplete responses as
  // retryable upstream errors.
  const diagnostics = response as {
    status?: string;
    incomplete_details?: { reason?: string } | null;
    output?: Array<{
      type?: string;
      content?: Array<{ type?: string; refusal?: string; text?: string }>;
    }>;
  };
  const isIncomplete =
    diagnostics.status === "incomplete" ||
    !!diagnostics.incomplete_details?.reason;

  if (parsed === null || parsed === undefined || isIncomplete) {
    // Trace the failed/incomplete case so the developer can inspect what came back.
    if (shouldTrace) {
      writeTrace(
        schemaName,
        apiParams,
        parsed ?? null,
        response,
        traceId,
      ).catch(() => {});
    }

    // Surface OpenAI's diagnostic fields. Common causes:
    // - status === "incomplete" with reason "max_output_tokens"
    // - the model returned a refusal instead of the structured output
    // - all max_tool_calls were spent before the model could emit JSON
    const refusal = diagnostics.output
      ?.flatMap((item) => item.content ?? [])
      .find((c) => c?.type === "refusal")?.refusal;
    const detail = [
      diagnostics.status ? `status=${diagnostics.status}` : null,
      diagnostics.incomplete_details?.reason
        ? `reason=${diagnostics.incomplete_details.reason}`
        : null,
      refusal ? `refusal="${refusal}"` : null,
    ]
      .filter(Boolean)
      .join(" ");

    const isBudgetHit =
      diagnostics.incomplete_details?.reason === "max_output_tokens";
    const message = isBudgetHit
      ? `Output truncated by max_output_tokens — increase cap or lower reasoning.effort${detail ? ` — ${detail}` : ""}`
      : parsed === null || parsed === undefined
        ? `No output_parsed in OpenAI Responses API response${detail ? ` — ${detail}` : ""}`
        : `OpenAI Responses API returned incomplete response${detail ? ` — ${detail}` : ""}`;

    throw new AiError(message, {
      code: AiErrorCode.UPSTREAM_5XX,
      retryable: isBudgetHit,
    });
  }

  // Trace request + response to disk (best-effort, won't block)
  if (shouldTrace) {
    writeTrace(schemaName, apiParams, parsed, response, traceId).catch(
      () => {},
    );
  }

  return { parsed, raw: response };
}

// ---------------------------------------------------------------------------
// Private: retry + timeout wrapper
// ---------------------------------------------------------------------------

async function withRetryAndTimeout<T>(
  fn: () => Promise<T>,
  options: {
    maxAttempts: number;
    timeoutMs: number;
    log?: ReturnType<typeof createLogger>;
    requestId?: string;
  },
): Promise<T> {
  const { maxAttempts, timeoutMs } = options;
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const result = await Promise.race([
          fn(),
          new Promise<never>((_, reject) => {
            controller.signal.addEventListener("abort", () => {
              const err = new Error("Request timed out");
              err.name = "AbortError";
              reject(err);
            });
          }),
        ]);
        clearTimeout(timeoutId);
        return result;
      } catch (error) {
        clearTimeout(timeoutId);
        throw error;
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      const aiError = toAiError(error);

      // Non-retryable: fail immediately
      if (!aiError.retryable) {
        throw aiError;
      }

      // Last attempt: fail
      if (attempt === maxAttempts - 1) {
        throw aiError;
      }

      // Exponential backoff before next attempt
      const delayMs = calculateBackoff(attempt, AI_RETRY_BASE_DELAY_MS);
      await sleep(delayMs);
    }
  }

  throw toAiError(lastError ?? new Error("Unknown error in retry loop"));
}
