/**
 * Development Detail Stage (Call C)
 *
 * On-demand expansion of a single development.
 * Generates actionItems, outlook, suggestedFollowUps, freeFormExample.
 * Results are cached in development_details table.
 */

import { createLogger } from "@/lib/logging/logger";
import { structuredOutput } from "../../../../provider/openai-responses";
import {
  DevelopmentDetailOutputSchema,
  type DevelopmentDetailOutput,
} from "../schemas/development-detail";
import {
  buildDevelopmentDetailSystemPrompt,
  buildDevelopmentDetailUserMessage,
} from "../prompts/development-detail";
import * as detailRepo from "@/lib/db/repositories/detail-repository";
import * as evidenceRepo from "@/lib/db/repositories/evidence-repository";
import * as devCoreRepo from "@/lib/db/repositories/development-core-repository";

// ---------------------------------------------------------------------------
// Stage C (development-detail) production tuning — 2026-04-20.
//
// Task: on-demand expansion of ONE development — action items, outlook,
// follow-ups, example question. Scoped, cached, per-development.
// Medium effort: same class of task as B2 (structured synthesis with user
// context) at smaller scale. No novel reasoning that would justify high.
// Verbosity=high because the complete-sentence cap rule (same as B2) needs
// the model to plan within tight per-item budgets.
//
// Budget math (effort=medium, cap = target × 2):
//   4×180 actions + 3×220 outlook + 3×(160+80) follow-ups + 160 example
//   ≈ 2.6k chars ≈ 650 target → ×2 = 1.3k + generous headroom → 2.5k cap.
// ---------------------------------------------------------------------------
const STAGE_MODEL = "gpt-5.4-nano";
const STAGE_MAX_OUTPUT_TOKENS = 2_500;
const STAGE_REASONING_EFFORT = "medium" as const;
const STAGE_TEXT_VERBOSITY = "high" as const;
const STAGE_TIMEOUT_MS = 180_000;

interface DevelopmentDetailInput {
  runId: string;
  developmentId: string;
  requestId: string;
  userContext?: {
    industry?: string;
    role?: string;
    companySize?: string;
  };
}

export class DevelopmentDetailStage {
  async execute(
    input: DevelopmentDetailInput,
  ): Promise<DevelopmentDetailOutput> {
    const { runId, developmentId, requestId, userContext } = input;

    const log = createLogger({
      requestId,
      method: "POST",
      path: "/ai/pipeline/brief/v2/development-detail",
    });

    // Check cache first
    const cached = await detailRepo.findDetail(runId, developmentId);
    if (cached) {
      log.info(
        { runId, developmentId, cached: true },
        "development_detail_cache_hit",
      );
      const parseResult = DevelopmentDetailOutputSchema.safeParse(
        cached.detail,
      );
      if (parseResult.success) {
        return parseResult.data;
      }
      // Stale/schema-mismatched cache — fall through to regenerate
      log.info(
        { runId, developmentId },
        "development_detail_cache_schema_mismatch_regenerating",
      );
    }

    log.info({ runId, developmentId }, "development_detail_started");
    const startTime = Date.now();

    // Load development core data
    const devCore = await devCoreRepo.findByDevelopmentId(runId, developmentId);
    if (!devCore) {
      throw new Error(
        `Development ${developmentId} not found for run ${runId}`,
      );
    }

    // Load supporting facts filtered to this development's evidence_fact_ids
    const allFacts = await evidenceRepo.findFactsByRunId(runId);
    const supportingFacts = allFacts
      .filter((f) => devCore.evidence_fact_ids.includes(f.fact_id))
      .map((f) => ({
        factId: f.fact_id,
        text: f.text,
        sourceIds: f.source_ids,
        entities: f.entities,
        tags: f.tags,
        eventDate: f.event_date,
        numbers: f.numbers,
        confidence: f.confidence,
      }));

    // Load sources filtered to this development's source_ids
    const allSources = await evidenceRepo.findSourcesByRunId(runId);
    const devSources = allSources
      .filter((s) => devCore.source_ids.includes(s.source_id))
      .map((s) => ({
        sourceId: s.source_id,
        url: s.url,
        title: s.title ?? "",
        publisher: s.publisher ?? "",
        publishedAt: s.published_at,
      }));

    // Build messages
    const systemMessage = buildDevelopmentDetailSystemPrompt();
    const userMessage = buildDevelopmentDetailUserMessage(
      devCore.headline_neutral,
      devCore.preview_bullets,
      supportingFacts,
      devSources,
      userContext,
    );

    // Call OpenAI — no tools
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
      DevelopmentDetailOutputSchema,
      "development_detail",
    );

    // Cache in database
    await detailRepo.upsertDetail(
      runId,
      developmentId,
      parsed as unknown as Record<string, unknown>,
    );

    const duration = Date.now() - startTime;
    log.info({ duration, developmentId }, "development_detail_succeeded");

    return parsed;
  }
}
