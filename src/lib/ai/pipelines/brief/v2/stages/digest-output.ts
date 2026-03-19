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
  DigestOutputSchemaV2,
  type DigestOutputV2,
} from "../schemas/digest-output";
import {
  buildDigestOutputSystemPrompt,
  buildDigestOutputUserMessage,
} from "../prompts/digest-output";
import * as digestOutputRepo from "@/lib/db/repositories/digest-output-repository";
import * as pipelineRepo from "@/lib/db/repositories/pipeline-repository";
import type { DevelopmentsCoreOutput } from "../schemas/developments-core";
import type { EvidencePackOutput } from "../schemas/evidence-pack";
import type { UserContext } from "../types";

interface DigestOutputInput {
  runId: string;
  developments: DevelopmentsCoreOutput;
  topFacts: EvidencePackOutput["facts"];
  userContext?: UserContext;
  requestId: string;
}

export class DigestOutputStage {
  async execute(input: DigestOutputInput): Promise<DigestOutputV2> {
    const { runId, developments, topFacts, userContext, requestId } = input;

    const log = createLogger({
      requestId,
      method: "POST",
      path: "/ai/pipeline/brief/v2/digest-output",
    });

    log.info(
      { runId, developmentCount: developments.developments.length },
      "digest_output_started",
    );
    const startTime = Date.now();

    const systemMessage = buildDigestOutputSystemPrompt();
    const userMessage = buildDigestOutputUserMessage(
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
        model: "gpt-4o-mini",
        maxOutputTokens: 5000,
        traceId: runId,
      },
      DigestOutputSchemaV2,
      "digest_output",
    );

    await digestOutputRepo.upsertDigestOutput(
      runId,
      parsed.executiveSummary as unknown as Record<string, unknown>,
      parsed.developmentCards as unknown as Record<string, unknown>[],
    );

    await pipelineRepo.updateRunStatus(runId, "digest_ready");

    const duration = Date.now() - startTime;
    log.info(
      { duration, cardCount: parsed.developmentCards.length },
      "digest_output_succeeded",
    );

    return parsed;
  }
}
