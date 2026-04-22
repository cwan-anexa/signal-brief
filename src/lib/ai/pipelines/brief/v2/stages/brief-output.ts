/**
 * Digest Output Stage (Call B2)
 *
 * Personalizes developments with importance tier, significance,
 * fullSummary, whyItMatters, and executive summary.
 * Input: DevelopmentsCore + top facts + user context.
 */

import { createLogger } from "@/lib/logging/logger";
import { structuredOutput } from "../../../../provider/openai-responses";
import {
  BriefOutputSchemaV2,
  type BriefOutputV2,
} from "../schemas/brief-output";
import {
  buildBriefOutputSystemPrompt,
  buildBriefOutputUserMessage,
} from "../prompts/brief-output";
import * as briefOutputRepo from "@/lib/db/repositories/brief-output-repository";
import * as pipelineRepo from "@/lib/db/repositories/pipeline-repository";
import type { DevelopmentsCoreOutput } from "../schemas/developments-core";
import type { EvidencePackOutput } from "../schemas/evidence-pack";
import type { UserContext } from "../types";

// ---------------------------------------------------------------------------
// Stage B2 (brief-output) production tuning — 2026-04-21.
//
// Task: personalize developments with tier + significance + prose bullets +
// executive summary. Heavy prose synthesis, not novel reasoning.
//
// Why effort=low: prior medium-effort runs at 14k cap silently hit the
// ceiling mid-JSON, producing mid-clause cutoffs ("teacher tools, L") and
// mid-UTF-8 garbage tails ("替"). B2 is structured synthesis over an already-
// reasoned evidence pack — the hard reasoning happened upstream in A/B1.
// Low effort halves the reasoning-token tax so the schema fits.
//
// Why cap=20k: headroom for the full JSON even at verbosity=high, so the
// output finishes complete sentences instead of truncating.
// ---------------------------------------------------------------------------
const STAGE_MODEL = "gpt-5.4-nano";
const STAGE_MAX_OUTPUT_TOKENS = 20_000;
const STAGE_REASONING_EFFORT = "low" as const;
const STAGE_TEXT_VERBOSITY = "high" as const;
const STAGE_TIMEOUT_MS = 240_000;

interface BriefOutputInput {
  runId: string;
  developments: DevelopmentsCoreOutput;
  topFacts: EvidencePackOutput["facts"];
  userContext?: UserContext;
  requestId: string;
}

export class BriefOutputStage {
  async execute(input: BriefOutputInput): Promise<BriefOutputV2> {
    const { runId, developments, topFacts, userContext, requestId } = input;

    const log = createLogger({
      requestId,
      method: "POST",
      path: "/ai/pipeline/brief/v2/brief-output",
    });

    log.info(
      { runId, developmentCount: developments.developments.length },
      "brief_output_started",
    );
    const startTime = Date.now();

    const systemMessage = buildBriefOutputSystemPrompt();
    const userMessage = buildBriefOutputUserMessage(
      developments,
      topFacts,
      userContext,
    );

    const { parsed } = await structuredOutput(
      [
        { role: "system", content: systemMessage },
        { role: "user", content: [{ type: "input_text", text: userMessage }] },
      ],
      {
        model: STAGE_MODEL,
        maxOutputTokens: STAGE_MAX_OUTPUT_TOKENS,
        timeoutMs: STAGE_TIMEOUT_MS,
        reasoningEffort: STAGE_REASONING_EFFORT,
        textVerbosity: STAGE_TEXT_VERBOSITY,
        traceId: runId,
      },
      BriefOutputSchemaV2,
      "brief_output",
    );

    await briefOutputRepo.upsertBriefOutput(
      runId,
      parsed.executiveSummary as unknown as Record<string, unknown>,
      parsed.developmentCards as unknown as Record<string, unknown>[],
    );

    await pipelineRepo.updateRunStatus(runId, "brief_ready");

    const duration = Date.now() - startTime;
    log.info(
      { duration, cardCount: parsed.developmentCards.length },
      "brief_output_succeeded",
    );

    return parsed;
  }
}
