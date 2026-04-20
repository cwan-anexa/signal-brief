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
import { AI_MODEL } from "@/lib/ai/config";
import type { EvidenceData } from "../types";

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
        model: AI_MODEL,
        maxOutputTokens: 6000,
        tools: [{ type: "web_search" }],
        include: ["web_search_call.action.sources"],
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
