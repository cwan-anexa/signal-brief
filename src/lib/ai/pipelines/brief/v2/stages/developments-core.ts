/**
 * Developments Core Stage (Call B1)
 *
 * Clusters evidence facts into 3-7 key developments.
 * Input: sources + facts from Call A.
 * Output: neutral headlines, preview bullets, evidence linkage.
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
        model: "gpt-4o-mini",
        maxOutputTokens: 3000,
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
        preview_bullets: d.previewBulletsNeutral,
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
