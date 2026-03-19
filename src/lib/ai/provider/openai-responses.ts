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
  } = config;

  const textFormat = zodTextFormat(schema, schemaName);

  const apiParams = {
    model,
    max_output_tokens: maxOutputTokens,
    input: messages,
    tools,
    text: { format: textFormat },
    include,
  };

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

  if (parsed === null || parsed === undefined) {
    throw new AiError("No output_parsed in OpenAI Responses API response", {
      code: AiErrorCode.UPSTREAM_5XX,
      retryable: false,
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
