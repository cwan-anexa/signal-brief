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

export async function runStageDry(
  stage: PlaygroundStage,
  input: unknown,
): Promise<PlaygroundResult> {
  // 1. Validate input against per-stage schema — throws ZodError on malformed input
  const validated = PlaygroundStageInputSchemas[stage].parse(input);

  // 2. Unique trace ID for this playground run
  const traceId = `playground-${Date.now()}`;

  // 3. Enable pipeline tracing for this call; restore on exit
  const priorTrace = process.env.PIPELINE_TRACE;
  process.env.PIPELINE_TRACE = "1";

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
        const v = validated as import("./input-schemas").EvidencePackInput;
        systemPrompt = buildEvidencePackSystemPrompt();
        userPrompt = buildEvidencePackUserMessage(
          v.trackerDescription,
          v.geographicFocus,
          v.timeframe,
          v.maxSources,
          v.maxFacts,
        );
        schemaName = "evidence_pack";
        model = EVIDENCE_PACK_CONFIG.model;
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          { ...EVIDENCE_PACK_CONFIG, traceId },
          EvidencePackOutputSchema,
          schemaName,
        );
        break;
      }

      case "developments-core": {
        const v = validated as import("./input-schemas").DevelopmentsCoreInput;
        systemPrompt = buildDevelopmentsCoreSystemPrompt();
        userPrompt = buildDevelopmentsCoreUserMessage(v.evidence);
        schemaName = "developments_core";
        model = DEVELOPMENTS_CORE_CONFIG.model;
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          { ...DEVELOPMENTS_CORE_CONFIG, traceId },
          DevelopmentsCoreOutputSchema,
          schemaName,
        );
        break;
      }

      case "brief-output": {
        const v = validated as import("./input-schemas").BriefOutputInput;
        systemPrompt = buildBriefOutputSystemPrompt();
        userPrompt = buildBriefOutputUserMessage(
          v.developments,
          v.topFacts,
          v.userContext,
        );
        schemaName = "brief_output";
        model = BRIEF_OUTPUT_CONFIG.model;
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          { ...BRIEF_OUTPUT_CONFIG, traceId },
          BriefOutputSchemaV2,
          schemaName,
        );
        break;
      }

      case "development-detail": {
        const v = validated as import("./input-schemas").DevelopmentDetailInput;
        systemPrompt = buildDevelopmentDetailSystemPrompt();
        userPrompt = buildDevelopmentDetailUserMessage(
          v.headline,
          v.bullets,
          v.facts,
          v.sources,
          v.userContext,
        );
        schemaName = "development_detail";
        model = DEVELOPMENT_DETAIL_CONFIG.model;
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          { ...DEVELOPMENT_DETAIL_CONFIG, traceId },
          DevelopmentDetailOutputSchema,
          schemaName,
        );
        break;
      }

      case "qa-response": {
        const v = validated as import("./input-schemas").QAResponseInput;
        systemPrompt = buildQAResponseSystemPrompt();
        userPrompt = buildQAResponseUserMessage(
          v.question,
          v.facts,
          v.digestContext,
          v.conversationHistory,
        );
        schemaName = "qa_response";
        model = QA_RESPONSE_CONFIG.model;
        result = await structuredOutput(
          [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          { ...QA_RESPONSE_CONFIG, traceId },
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
