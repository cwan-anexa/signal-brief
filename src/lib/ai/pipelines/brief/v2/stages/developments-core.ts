/**
 * Developments Core Stage (Call B1)
 *
 * Clusters evidence facts into 3-7 key developments.
 * Input: sources + facts from Call A.
 * Output: neutral headlines + evidence linkage (factIds, sourceIds, sourceCount).
 */

import { createLogger } from "@/lib/logging/logger";
import { structuredOutput } from "../../../../provider/openai-responses";
import {
  DevelopmentsCoreOutputSchema,
  type DevelopmentsCoreOutput,
} from "../schemas/developments-core";
import {
  buildDevelopmentsCoreSystemPrompt,
  buildDevelopmentsCoreUserMessage,
} from "../prompts/developments-core";
import * as devCoreRepo from "@/lib/db/repositories/development-core-repository";
import type { EvidencePackOutput } from "../schemas/evidence-pack";

// ---------------------------------------------------------------------------
// Stage B1 (developments-core) production tuning — 2026-04-20 (revised 2026-04-21).
//
// Task: cluster ~120 facts into 3-7 developments with neutral headlines +
// evidence linkage. Structured clustering with hard schema constraints, not
// novel reasoning — medium effort is the sweet spot (per Artificial Analysis,
// high = +1pt Intelligence Index for ~1.8× cost).
//
// Budget math (effort=medium → ~50% reasoning share, cap = target × 2):
//   7 devs × (120 headline + ~200 factIds + ~120 sourceIds)
//   ≈ 3.1k chars ≈ 800 target output → ×2 = 1.6k + headroom for reasoning → 6k cap.
//   (Preview bullets removed 2026-04-21 — were unused downstream. Cap kept at
//   6k for safety margin; can be tightened after observing real runs.)
// ---------------------------------------------------------------------------
const STAGE_MODEL = "gpt-5.4-nano";
const STAGE_MAX_OUTPUT_TOKENS = 6_000;
const STAGE_REASONING_EFFORT = "medium" as const;
const STAGE_TEXT_VERBOSITY = "high" as const;
const STAGE_TIMEOUT_MS = 180_000;

interface DevelopmentsCoreInput {
  runId: string;
  evidence: EvidencePackOutput;
  requestId: string;
}

export class DevelopmentsCoreStage {
  async execute(input: DevelopmentsCoreInput): Promise<DevelopmentsCoreOutput> {
    const { runId, evidence, requestId } = input;

    const log = createLogger({
      requestId,
      method: "POST",
      path: "/ai/pipeline/brief/v2/developments-core",
    });

    log.info(
      { runId, factCount: evidence.facts.length },
      "developments_core_started",
    );
    const startTime = Date.now();

    const systemMessage = buildDevelopmentsCoreSystemPrompt();
    const userMessage = buildDevelopmentsCoreUserMessage(evidence);

    // No tools — pure text LLM call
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
      DevelopmentsCoreOutputSchema,
      "developments_core",
    );

    await devCoreRepo.insertDevelopments(
      runId,
      parsed.developments.map((d) => ({
        development_id: d.developmentId,
        headline_neutral: d.headlineNeutral,
        evidence_fact_ids: d.evidenceFactIds,
        source_ids: d.sourceIds,
        source_count: d.sourceCount,
      })),
    );

    const duration = Date.now() - startTime;
    log.info(
      { duration, developmentCount: parsed.developments.length },
      "developments_core_succeeded",
    );

    return parsed;
  }
}
