/**
 * runStageDry — dev-only pure LLM call helper for the V2 pipeline playground.
 *
 * Re-assembles a single pipeline stage's prompt + schema + config and calls
 * structuredOutput() directly. No DB reads, no DB writes, no stage class machinery.
 *
 * NOTE: process.env.PIPELINE_TRACE toggling is not concurrency-safe. This is a
 * single-developer dev tool; concurrent calls in one process collide harmlessly
 * (both get traced).
 */

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import {
  buildEvidencePackSystemPrompt,
  buildEvidencePackUserMessage,
} from "../prompts/evidence-pack";
import {
  buildDevelopmentsCoreSystemPrompt,
  buildDevelopmentsCoreUserMessage,
} from "../prompts/developments-core";
import {
  buildBriefOutputSystemPrompt,
  buildBriefOutputUserMessage,
} from "../prompts/brief-output";
import {
  buildDevelopmentDetailSystemPrompt,
  buildDevelopmentDetailUserMessage,
} from "../prompts/development-detail";
import {
  buildQAResponseSystemPrompt,
  buildQAResponseUserMessage,
} from "../prompts/qa-response";
import { EvidencePackOutputSchema } from "../schemas/evidence-pack";
import { DevelopmentsCoreOutputSchema } from "../schemas/developments-core";
import { BriefOutputSchemaV2 } from "../schemas/brief-output";
import { DevelopmentDetailOutputSchema } from "../schemas/development-detail";
import { QAResponseSchema } from "../schemas/qa-response";
import {
  EVIDENCE_PACK_CONFIG,
  DEVELOPMENTS_CORE_CONFIG,
  BRIEF_OUTPUT_CONFIG,
  DEVELOPMENT_DETAIL_CONFIG,
  QA_RESPONSE_CONFIG,
} from "./stage-configs";
import { PlaygroundStageInputSchemas } from "./input-schemas";

export type PlaygroundStage =
  | "evidence-pack"
  | "developments-core"
  | "brief-output"
  | "development-detail"
  | "qa-response";

export interface PlaygroundResult {
  stage: PlaygroundStage;
  traceId: string;
  systemPrompt: string;
  userPrompt: string;
  schemaName: string;
  parsed: unknown;
  raw: unknown;
  /** Usage from raw.usage on the Responses API response. May be absent — null if missing. */
  usage: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  } | null;
  model: string;
  latencyMs: number;
}

export interface RunStageOptions {
  /** If provided, send this verbatim — skips buildXxxSystemPrompt(). */
  systemPrompt?: string;
  /** If provided, send this verbatim — skips buildXxxUserMessage(). */
  userPrompt?: string;
  /** If provided, override the default model for the stage. */
  model?: string;
  /** If provided, override the default maxOutputTokens for the stage. */
  maxOutputTokens?: number;
  /** Sampling temperature (0–2). Omit to use OpenAI default. */
  temperature?: number;
  /** Reasoning effort for reasoning models (gpt-5, o-series). */
  reasoningEffort?: "none" | "minimal" | "low" | "medium" | "high" | "xhigh";
  /** Reasoning summary detail. Only meaningful when reasoningEffort is set. */
  reasoningSummary?: "auto" | "concise" | "detailed";
  /** Response verbosity hint. */
  textVerbosity?: "low" | "medium" | "high";
  /** Force-enable web_search tool on stages that don't normally use it (or disable on evidence-pack). */
  enableWebSearch?: boolean;
  /** Web search context window size — applied whenever the web_search tool is enabled. */
  webSearchContextSize?: "low" | "medium" | "high";
  /** Cap on tool calls per response. Default 3 (applied when tools are active). */
  maxToolCalls?: number;
  /** Per-call request timeout in milliseconds. Overrides AI_TIMEOUT_MS (60s default). */
  timeoutMs?: number;
}

export async function runStageDry(
  stage: PlaygroundStage,
  input: unknown,
  options: RunStageOptions = {},
): Promise<PlaygroundResult> {
  const {
    systemPrompt: sysOverride,
    userPrompt: userOverride,
    model: modelOverride,
    maxOutputTokens: maxTokOverride,
    temperature,
    reasoningEffort,
    reasoningSummary,
    textVerbosity,
    enableWebSearch,
    webSearchContextSize,
    maxToolCalls,
    timeoutMs,
  } = options;

  // Build the playground-only call-tuning overrides; only set fields that the
  // user opted into so we don't override OpenAI defaults.
  const tuning: {
    temperature?: number;
    reasoningEffort?: typeof reasoningEffort;
    reasoningSummary?: typeof reasoningSummary;
    textVerbosity?: typeof textVerbosity;
    maxToolCalls?: number;
    timeoutMs?: number;
  } = {};
  if (typeof temperature === "number") tuning.temperature = temperature;
  if (reasoningEffort) tuning.reasoningEffort = reasoningEffort;
  if (reasoningSummary) tuning.reasoningSummary = reasoningSummary;
  if (textVerbosity) tuning.textVerbosity = textVerbosity;
  if (typeof maxToolCalls === "number" && maxToolCalls > 0)
    tuning.maxToolCalls = maxToolCalls;
  if (typeof timeoutMs === "number" && timeoutMs > 0)
    tuning.timeoutMs = timeoutMs;

  // Resolve tools. The web_search tool's search_context_size is parameterized
  // (defaults to "high"). enableWebSearch flips presence; the size override
  // applies whenever web_search ends up active.
  type ToolList = import("openai/resources/responses/responses").Tool[];
  const resolveTools = (
    defaultTools: ToolList | undefined,
  ): ToolList | undefined => {
    const stageHasWebSearch = defaultTools?.some(
      (t) => t.type === "web_search",
    );
    const useWebSearch =
      enableWebSearch === true ||
      (enableWebSearch !== false && stageHasWebSearch);
    if (!useWebSearch) return undefined;
    return [
      {
        type: "web_search",
        search_context_size: webSearchContextSize ?? "high",
      },
    ];
  };

  // 1. Validate input only when we still need it to build prompts.
  // If both prompt overrides are present, input is unused and skipped — lets the
  // user run with hand-edited prompts even if the structured input is stale.
  const needsInputForPrompts = !sysOverride || !userOverride;
  const validated = needsInputForPrompts
    ? PlaygroundStageInputSchemas[stage].parse(input)
    : null;

  // 2. Unique trace ID for this playground run
  const traceId = `playground-${Date.now()}`;

  // 3. Enable pipeline tracing for this call; restore on exit
  const priorTrace = process.env.PIPELINE_TRACE;
  process.env.PIPELINE_TRACE = "1";

  const overrideOrDefault = (configModel: string) =>
    modelOverride && modelOverride.trim().length > 0
      ? modelOverride.trim()
      : configModel;

  const tokensOrDefault = (configMaxTokens: number) =>
    typeof maxTokOverride === "number" && maxTokOverride > 0
      ? maxTokOverride
      : configMaxTokens;

  try {
    // 4. Dispatch per stage
    const t0 = performance.now();
    let result: { parsed: unknown; raw: unknown };
    let systemPrompt: string;
    let userPrompt: string;
    let schemaName: string;
    let model: string;

    switch (stage) {
      case "evidence-pack": {
        const v = validated as
          | import("./input-schemas").EvidencePackInput
          | null;
        systemPrompt = sysOverride ?? buildEvidencePackSystemPrompt();
        userPrompt =
          userOverride ??
          buildEvidencePackUserMessage(
            v!.trackerDescription,
            v!.geographicFocus,
            v!.timeframe,
            v!.minSources,
            v!.maxSources,
            v!.maxFacts,
          );
        schemaName = "evidence_pack";
        model = overrideOrDefault(EVIDENCE_PACK_CONFIG.model);
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          {
            ...EVIDENCE_PACK_CONFIG,
            tools: resolveTools(EVIDENCE_PACK_CONFIG.tools),
            model,
            maxOutputTokens: tokensOrDefault(
              EVIDENCE_PACK_CONFIG.maxOutputTokens,
            ),
            traceId,
            ...tuning,
          },
          EvidencePackOutputSchema,
          schemaName,
        );
        break;
      }

      case "developments-core": {
        const v = validated as
          | import("./input-schemas").DevelopmentsCoreInput
          | null;
        systemPrompt = sysOverride ?? buildDevelopmentsCoreSystemPrompt();
        userPrompt =
          userOverride ?? buildDevelopmentsCoreUserMessage(v!.evidence);
        schemaName = "developments_core";
        model = overrideOrDefault(DEVELOPMENTS_CORE_CONFIG.model);
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          {
            ...DEVELOPMENTS_CORE_CONFIG,
            tools: resolveTools(undefined),
            model,
            maxOutputTokens: tokensOrDefault(
              DEVELOPMENTS_CORE_CONFIG.maxOutputTokens,
            ),
            traceId,
            ...tuning,
          },
          DevelopmentsCoreOutputSchema,
          schemaName,
        );
        break;
      }

      case "brief-output": {
        const v = validated as
          | import("./input-schemas").BriefOutputInput
          | null;
        systemPrompt = sysOverride ?? buildBriefOutputSystemPrompt();
        userPrompt =
          userOverride ??
          buildBriefOutputUserMessage(
            v!.developments,
            v!.topFacts,
            v!.userContext,
          );
        schemaName = "brief_output";
        model = overrideOrDefault(BRIEF_OUTPUT_CONFIG.model);
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          {
            ...BRIEF_OUTPUT_CONFIG,
            tools: resolveTools(undefined),
            model,
            maxOutputTokens: tokensOrDefault(
              BRIEF_OUTPUT_CONFIG.maxOutputTokens,
            ),
            traceId,
            ...tuning,
          },
          BriefOutputSchemaV2,
          schemaName,
        );
        break;
      }

      case "development-detail": {
        const v = validated as
          | import("./input-schemas").DevelopmentDetailInput
          | null;
        systemPrompt = sysOverride ?? buildDevelopmentDetailSystemPrompt();
        userPrompt =
          userOverride ??
          buildDevelopmentDetailUserMessage(
            v!.headline,
            v!.bullets,
            v!.facts,
            v!.sources,
            v!.userContext,
          );
        schemaName = "development_detail";
        model = overrideOrDefault(DEVELOPMENT_DETAIL_CONFIG.model);
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          {
            ...DEVELOPMENT_DETAIL_CONFIG,
            tools: resolveTools(undefined),
            model,
            maxOutputTokens: tokensOrDefault(
              DEVELOPMENT_DETAIL_CONFIG.maxOutputTokens,
            ),
            traceId,
            ...tuning,
          },
          DevelopmentDetailOutputSchema,
          schemaName,
        );
        break;
      }

      case "qa-response": {
        const v = validated as import("./input-schemas").QAResponseInput | null;
        systemPrompt = sysOverride ?? buildQAResponseSystemPrompt();
        userPrompt =
          userOverride ??
          buildQAResponseUserMessage(
            v!.question,
            v!.facts,
            v!.digestContext,
            v!.conversationHistory,
          );
        schemaName = "qa_response";
        model = overrideOrDefault(QA_RESPONSE_CONFIG.model);
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          {
            ...QA_RESPONSE_CONFIG,
            tools: resolveTools(undefined),
            model,
            maxOutputTokens: tokensOrDefault(
              QA_RESPONSE_CONFIG.maxOutputTokens,
            ),
            traceId,
            ...tuning,
          },
          QAResponseSchema,
          schemaName,
        );
        break;
      }
    }

    const latencyMs = Math.round(performance.now() - t0);

    // 5. Extract usage from Responses API raw response.
    // The `usage` field may not always be present on all response types.
    const rawUsage = (result.raw as Record<string, unknown> | null)?.usage as
      | Record<string, number>
      | undefined;

    const usage: PlaygroundResult["usage"] = rawUsage
      ? {
          inputTokens: rawUsage.input_tokens,
          outputTokens: rawUsage.output_tokens,
          totalTokens: rawUsage.total_tokens,
        }
      : null;

    return {
      stage,
      traceId,
      systemPrompt,
      userPrompt,
      schemaName,
      parsed: result.parsed,
      raw: result.raw,
      usage,
      model,
      latencyMs,
    };
  } finally {
    // Restore PIPELINE_TRACE regardless of success or failure
    if (priorTrace === undefined) {
      delete process.env.PIPELINE_TRACE;
    } else {
      process.env.PIPELINE_TRACE = priorTrace;
    }
  }
}
