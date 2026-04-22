/**
 * Evidence Pack Stage (Call A)
 *
 * Web search → sources + atomic facts extraction.
 * Uses web_search tool with a single call, stores results in evidence tables.
 */

import { createLogger } from "@/lib/logging/logger";
import { structuredOutput } from "../../../../provider/openai-responses";
import { EvidencePackOutputSchema } from "../schemas/evidence-pack";
import {
  buildEvidencePackSystemPrompt,
  buildEvidencePackUserMessage,
} from "../prompts/evidence-pack";
import * as pipelineRepo from "@/lib/db/repositories/pipeline-repository";
import * as evidenceRepo from "@/lib/db/repositories/evidence-repository";
import type { EvidenceData } from "../types";

// ---------------------------------------------------------------------------
// Stage 1 (evidence-pack) production tuning — locked in 2026-04-20.
//
// Calibrated against gpt-5.4-nano via the /dev/pipeline playground.
// See docs/engineering/v2-pipeline-playground-plan.md for the rationale and
// stage-configs.ts for the budget math (effort=medium → ~50% reasoning share,
// so cap = target_output × 2 + headroom for web_search ingestion).
// ---------------------------------------------------------------------------
const STAGE_MODEL = "gpt-5.4-nano";
const STAGE_MAX_OUTPUT_TOKENS = 24_000;
const STAGE_REASONING_EFFORT = "medium" as const;
const STAGE_TEXT_VERBOSITY = "high" as const;
const STAGE_MAX_TOOL_CALLS = 1;
const STAGE_TIMEOUT_MS = 300_000;
const STAGE_WEB_SEARCH_CONTEXT_SIZE = "high" as const;

interface EvidencePackInput {
  briefId: string;
  runId: string;
  trackerDescription: string;
  geographicFocus: string;
  timeframe: string;
  requestId: string;
  minSources?: number;
  maxSources?: number;
  maxFacts?: number;
}

export class EvidencePackStage {
  async execute(input: EvidencePackInput): Promise<EvidenceData> {
    const {
      briefId,
      runId,
      trackerDescription,
      geographicFocus,
      timeframe,
      requestId,
      minSources = 8,
      maxSources = 25,
      maxFacts = 120,
    } = input;

    const log = createLogger({
      requestId,
      method: "POST",
      path: "/ai/pipeline/brief/v2/evidence-pack",
    });

    log.info({ briefId, runId }, "evidence_pack_started");
    const startTime = Date.now();

    const systemMessage = buildEvidencePackSystemPrompt();
    const userMessage = buildEvidencePackUserMessage(
      trackerDescription,
      geographicFocus,
      timeframe,
      minSources,
      maxSources,
      maxFacts,
    );

    const { parsed } = await structuredOutput(
      [
        { role: "system", content: systemMessage },
        { role: "user", content: [{ type: "input_text", text: userMessage }] },
      ],
      {
        model: STAGE_MODEL,
        maxOutputTokens: STAGE_MAX_OUTPUT_TOKENS,
        tools: [
          {
            type: "web_search",
            search_context_size: STAGE_WEB_SEARCH_CONTEXT_SIZE,
          },
        ],
        include: ["web_search_call.action.sources"],
        timeoutMs: STAGE_TIMEOUT_MS,
        reasoningEffort: STAGE_REASONING_EFFORT,
        textVerbosity: STAGE_TEXT_VERBOSITY,
        maxToolCalls: STAGE_MAX_TOOL_CALLS,
        traceId: runId,
      },
      EvidencePackOutputSchema,
      "evidence_pack",
    );

    await evidenceRepo.insertSources(
      runId,
      parsed.sources.map((s) => ({
        source_id: s.sourceId,
        url: s.url,
        title: s.title,
        publisher: s.publisher,
        published_at: s.publishedAt,
      })),
    );

    await evidenceRepo.insertFacts(
      runId,
      parsed.facts.map((f) => ({
        fact_id: f.factId,
        text: f.text,
        source_ids: f.sourceIds,
        entities: f.entities,
        tags: f.tags,
        event_date: f.eventDate,
        numbers: f.numbers,
        confidence: f.confidence,
      })),
    );

    await pipelineRepo.updateRunStatus(runId, "evidence_ready");

    const duration = Date.now() - startTime;
    log.info(
      {
        duration,
        sourceCount: parsed.sources.length,
        factCount: parsed.facts.length,
      },
      "evidence_pack_succeeded",
    );

    return {
      sources: parsed.sources,
      facts: parsed.facts,
      runId,
    };
  }
}
