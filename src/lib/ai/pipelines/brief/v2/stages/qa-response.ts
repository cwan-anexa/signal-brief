/**
 * QA Response Stage (Call Q)
 *
 * Hybrid fact retrieval + LLM synthesis for answering user questions.
 * Uses vector + keyword search to find relevant facts, then synthesizes an answer.
 * Results are cached in qa_cache table.
 */

import { createHash } from "crypto";
import { createLogger } from "@/lib/logging/logger";
import { structuredOutput } from "../../../../provider/openai-responses";
import { QAResponseSchema } from "../schemas/qa-response";
import {
  buildQAResponseSystemPrompt,
  buildQAResponseUserMessage,
} from "../prompts/qa-response";
import { retrieveRelevantFacts } from "@/lib/services/fact-retrieval-service";
import * as qaRepo from "@/lib/db/repositories/qa-repository";
import type { QAPipeline } from "../../../types";
import type { QAInput, QAResult } from "../../../../gateway-types";

export class QAResponseStage implements QAPipeline {
  async execute(input: QAInput): Promise<QAResult> {
    const { question, runId, scopeType, scopeId, conversationHistory } = input;

    const requestId = `qa_${Date.now()}`;
    const log = createLogger({
      requestId,
      method: "POST",
      path: "/ai/pipeline/brief/v2/qa-response",
    });

    // Check cache first
    const questionHash = createHash("sha256")
      .update(`${scopeType}:${scopeId ?? ""}:${question}`)
      .digest("hex")
      .slice(0, 32);
    const cached = await qaRepo.findCachedAnswer(runId, questionHash);
    if (cached) {
      log.info({ runId, cached: true }, "qa_cache_hit");
      const parseResult = QAResponseSchema.safeParse(cached.answer);
      if (parseResult.success) {
        const p = parseResult.data;
        return {
          analysis: p.analysis,
          implications: p.implications ?? undefined,
          bottomLine: p.bottomLine,
          usedFactIds: p.usedFactIds,
          needsWeb: p.needsWeb,
          suggestedWebQueries: p.suggestedWebQueries ?? undefined,
          followUps: p.followUps,
        };
      }
      // Stale/schema-mismatched cache — fall through to regenerate
      log.info({ runId }, "qa_cache_schema_mismatch_regenerating");
    }

    log.info({ runId, scopeType, scopeId }, "qa_started");
    const startTime = Date.now();

    // 1. Retrieve relevant facts via hybrid search
    const retrievedFacts = await retrieveRelevantFacts(
      runId,
      question,
      {
        developmentId: scopeType === "development" ? scopeId : undefined,
        limit: 20,
      },
      requestId,
    );

    // 2. Build messages
    const systemMessage = buildQAResponseSystemPrompt();
    const userMessage = buildQAResponseUserMessage(
      question,
      retrievedFacts.map((f) => ({
        factId: f.factId,
        text: f.text,
        score: f.score,
      })),
      scopeType === "development" && scopeId
        ? { developmentHeadline: scopeId }
        : undefined,
      conversationHistory,
    );

    // 3. Call LLM — no tools
    const { parsed } = await structuredOutput(
      [
        { role: "system", content: systemMessage },
        { role: "user", content: [{ type: "input_text", text: userMessage }] },
      ],
      {
        model: "gpt-4o-mini",
        maxOutputTokens: 2000,
        traceId: runId,
      },
      QAResponseSchema,
      "qa_response",
    );

    // 4. Build result
    const result: QAResult = {
      analysis: parsed.analysis,
      implications: parsed.implications ?? undefined,
      bottomLine: parsed.bottomLine,
      usedFactIds: parsed.usedFactIds,
      needsWeb: parsed.needsWeb,
      suggestedWebQueries: parsed.suggestedWebQueries ?? undefined,
      followUps: parsed.followUps,
    };

    // 5. Cache result
    await qaRepo.insertQACache(
      runId,
      scopeType,
      scopeId ?? null,
      questionHash,
      result as unknown as Record<string, unknown>,
    );

    const duration = Date.now() - startTime;
    log.info(
      { duration, factCount: retrievedFacts.length, needsWeb: parsed.needsWeb },
      "qa_succeeded",
    );

    return result;
  }
}
