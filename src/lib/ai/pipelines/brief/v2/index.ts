/**
 * BriefPipelineV2 — Staged AI Pipeline Orchestrator
 *
 * Coordinates: A (evidence) → embed → B1 (cluster) → B2 (digest) → assembly
 * Produces identical output shape to V1 via assembly bridge.
 */

import { createHash } from "crypto";
import { createLogger } from "@/lib/logging/logger";
import type { BriefPipeline } from "../../types";
import type {
  BriefGenerationInput,
  BriefGenerationResult,
} from "../../../gateway-types";
import { EvidencePackStage } from "./stages/evidence-pack";
import { DevelopmentsCoreStage } from "./stages/developments-core";
import { DigestOutputStage } from "./stages/digest-output";
import { assembleV2Output } from "./assembly";
import { embedFactsForRun } from "@/lib/services/embedding-service";
import * as pipelineRepo from "@/lib/db/repositories/pipeline-repository";
import * as evidenceRepo from "@/lib/db/repositories/evidence-repository";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import { normalizeDateToYYYYMMDD } from "@/lib/db/repositories/digest-repository";

export class BriefPipelineV2 implements BriefPipeline {
  async execute(input: BriefGenerationInput): Promise<BriefGenerationResult> {
    const {
      trackerDescription,
      geographicFocus,
      timeframe,
      maxStories = 5,
      requestId,
      enrichedContext,
    } = input;

    // briefId must be injected by the caller; fall back to a deterministic hash
    const briefId =
      (input as BriefGenerationInput & { briefId?: string }).briefId ??
      generateBriefIdFromInput(input);

    const log = createLogger({
      requestId,
      method: "POST",
      path: "/ai/pipeline/brief/v2",
    });

    log.info(
      { trackerDescription, geographicFocus, timeframe, maxStories, briefId },
      "brief_pipeline_v2_started",
    );

    const startTime = Date.now();
    const runDate = normalizeDateToYYYYMMDD(new Date());

    // Create or find pipeline run (idempotent upsert on brief_id + run_date)
    const run = await pipelineRepo.findOrCreateRun(briefId, runDate);
    const runId = run.id;

    try {
      // =========== Call A: Evidence Pack ===========
      const evidenceStage = new EvidencePackStage();
      const evidence = await evidenceStage.execute({
        briefId,
        runId,
        trackerDescription,
        geographicFocus,
        timeframe,
        requestId,
      });

      // =========== Embed facts (parallel with B1 — B1 doesn't need embeddings) ===========
      const embedPromise = embedFactsForRun(runId, requestId).catch((err) => {
        log.warn({ error: err }, "embedding_failed_non_blocking");
        return { embeddedCount: 0 };
      });

      // =========== Call B1: Developments Core ===========
      const coreStage = new DevelopmentsCoreStage();
      const developmentsCore = await coreStage.execute({
        runId,
        evidence: {
          sources: evidence.sources,
          facts: evidence.facts,
        },
        requestId,
      });

      // Wait for embeddings before B2 (Q&A depends on them)
      await embedPromise;

      // =========== Call B2: Digest Output ===========
      const userContext = enrichedContext
        ? {
            industry: enrichedContext.industry,
            role: enrichedContext.actionsFor,
          }
        : undefined;

      const digestStage = new DigestOutputStage();
      const digestOutput = await digestStage.execute({
        runId,
        developments: developmentsCore,
        topFacts: evidence.facts,
        userContext,
        requestId,
      });

      // =========== Assembly: Merge B1 + B2 → Signal[] ===========
      const sources = await evidenceRepo.findSourcesByRunId(runId);
      const assembled = assembleV2Output({
        developmentsCore,
        digestOutput,
        sources,
        trackerTitle: trackerDescription,
        trackerDescription,
      });

      // =========== Write to brief_deliveries.content (backward compat) ===========
      await digestRepo.upsert({
        brief_id: briefId,
        run_date: runDate,
        status: "completed",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        content: assembled as any,
      });

      // Map to BriefGenerationResult (same shape as V1)
      const result: BriefGenerationResult = {
        id: `digest_v2_${runId.slice(0, 12)}`,
        developments: (assembled.signals ?? []).map((signal) => ({
          ...signal,
          sources: signal.sources.map((s) => ({
            url: s.url,
            title: s.title ?? undefined,
            publisher: s.publisher ?? undefined,
          })),
        })),
        generatedAt: assembled.generatedAt ?? new Date().toISOString(),
        summary:
          assembled.summary && typeof assembled.summary === "object"
            ? (assembled.summary as BriefGenerationResult["summary"])
            : undefined,
      };

      const duration = Date.now() - startTime;
      log.info(
        { duration, developmentCount: result.developments.length, runId },
        "brief_pipeline_v2_succeeded",
      );

      return result;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      await pipelineRepo
        .updateRunStatus(runId, "error", errorMessage)
        .catch(() => {});

      log.error(error, { runId }, "brief_pipeline_v2_failed");
      throw error;
    }
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateBriefIdFromInput(input: BriefGenerationInput): string {
  const key = `${input.trackerDescription}:${input.geographicFocus}:${input.timeframe}`;
  return createHash("sha256").update(key).digest("hex").slice(0, 36);
}
