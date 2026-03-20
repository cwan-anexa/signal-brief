/**
 * Brief Service - Cache-First Logic
 *
 * Implements read-through caching using PostgreSQL as the cache layer.
 *
 * Key Concepts:
 * - Cache key: (tracker_id, run_date)
 * - Cache hit: brief exists with status 'completed'
 * - Cache miss: generate new brief via AI
 * - Idempotency: repeated requests return same brief (cost control)
 *
 * Flow:
 * 1. Check cache (findByBriefConfigAndDate)
 * 2. If hit → return cached
 * 3. If miss → generate + upsert + return
 *
 * @see src/lib/db/repositories/brief-repository.ts
 * @see src/lib/ai/generate-brief.ts
 */

import * as briefRepo from "@/lib/db/repositories/brief-repository";
import * as briefConfigRepo from "@/lib/db/repositories/brief-config-repository";
import { createAIGateway } from "@/lib/ai/gateway";
import type { BriefGenerationResult } from "@/lib/ai/gateway-types";
import { createLogger } from "@/lib/logging/logger";
import { AiError } from "@/lib/ai/errors";
import { getSupabaseServerClient } from "@/lib/db/client";
import { extractBriefSettings } from "@/lib/services/settings-extractor";
import { AI_PIPELINE_VERSION } from "@/lib/ai/config";

/**
 * Input parameters for getOrGenerateBrief
 */
export interface GetOrGenerateBriefInput {
  /** BriefConfig UUID */
  briefConfigId: string;
  /** Date for the brief (will be normalized to YYYY-MM-DD) */
  runDate: Date | string;
  /** Request ID for logging/tracing */
  requestId: string;
}

/**
 * Result of getOrGenerateBrief
 */
export interface GetOrGenerateBriefResult {
  /** The brief (either from cache or freshly generated) */
  brief: briefRepo.Brief;
  /** Whether the brief was from cache (true) or generated (false) */
  cacheHit: boolean;
}

/**
 * Get or generate a brief with cache-first logic
 *
 * This function implements a read-through cache:
 * 1. Check if brief exists for brief config + date
 * 2. If exists and status is 'completed' → return it (cache hit)
 * 3. Otherwise → generate new brief → save → return (cache miss)
 *
 * Idempotency:
 * - Same brief config + same date = same brief
 * - Repeated calls return cached result (no redundant AI calls)
 *
 * @param input - Configuration for brief retrieval/generation
 * @returns Brief and cache hit status
 * @throws {Error} If brief config not found
 * @throws {AiError} If AI generation fails
 * @throws {DatabaseError} If database operation fails
 *
 * @example
 * ```ts
 * // First call: cache miss, generates brief
 * const result1 = await getOrGenerateBrief({
 *   briefConfigId: "briefconfig-123",
 *   runDate: new Date("2026-01-30"),
 *   requestId: "req-001",
 * });
 * console.log(result1.cacheHit); // false
 * console.log(result1.brief.status); // "completed"
 *
 * // Second call: cache hit, returns cached brief
 * const result2 = await getOrGenerateBrief({
 *   briefConfigId: "briefconfig-123",
 *   runDate: new Date("2026-01-30"),
 *   requestId: "req-002",
 * });
 * console.log(result2.cacheHit); // true
 * console.log(result2.brief.id === result1.brief.id); // true
 * ```
 */
export async function getOrGenerateBrief(
  input: GetOrGenerateBriefInput,
): Promise<GetOrGenerateBriefResult> {
  const { briefConfigId, runDate, requestId } = input;

  const log = createLogger({
    requestId,
    method: "POST",
    path: "/api/internal/brief/generate",
  });

  const normalizedDate = briefRepo.normalizeDateToYYYYMMDD(runDate);

  log.info(
    {
      function: "getOrGenerateBrief",
      briefConfigId,
      runDate: normalizedDate,
    },
    "brief_request_started",
  );

  // Step 1: Check cache
  const existing = await briefRepo.findByBriefAndDate(
    briefConfigId,
    normalizedDate,
  );

  if (existing?.status === "completed") {
    log.info(
      {
        briefId: existing.id,
        briefConfigId,
        runDate: normalizedDate,
      },
      "cache_hit",
    );

    return {
      brief: existing,
      cacheHit: true,
    };
  }

  // Step 2: Cache miss - need to generate
  log.info(
    {
      existingStatus: existing?.status ?? "not_found",
      briefConfigId,
      runDate: normalizedDate,
    },
    "cache_miss",
  );

  // Step 3: Load brief config configuration
  const supabase = getSupabaseServerClient();
  const briefConfig = await briefConfigRepo.findById(supabase, briefConfigId);

  if (!briefConfig) {
    const error = new Error(`BriefConfig not found: ${briefConfigId}`);
    log.error(error, { briefConfigId }, "brief_config_not_found");
    throw error;
  }

  if (!briefConfig.is_active) {
    log.warn(
      { briefConfigId, briefConfigTitle: briefConfig.title },
      "brief_config_inactive",
    );
    throw new Error(`BriefConfig is inactive: ${briefConfig.title}`);
  }

  log.info(
    {
      briefConfigId,
      briefConfigTitle: briefConfig.title,
      settings: briefConfig.settings,
    },
    "brief_config_loaded",
  );

  // Step 4: Extract settings for AI generation
  const normalized = extractBriefSettings(briefConfig.settings);

  // Validate we have brief config description
  if (!normalized.trackerDescription) {
    const error = new Error(
      `BriefConfig has no watch description configured: ${briefConfig.title}`,
    );
    log.error(
      error,
      { briefConfigId, briefConfigTitle: briefConfig.title },
      "brief_config_missing_watch_description",
    );
    throw error;
  }

  // Map normalized settings to generateBrief input format
  const trackerDescription = normalized.trackerDescription;
  const geographicFocus =
    normalized.enrichedContext.geographicFocus ??
    (normalized.locale.region
      ? `${normalized.locale.country}:${normalized.locale.region}`
      : normalized.locale.country);
  const timeframe = normalized.timeframe;
  const maxStories = normalized.maxStories;

  // Step 5: Generate brief via AI gateway
  let aiContent: BriefGenerationResult;
  const tokenUsage = 0;

  try {
    const ai = createAIGateway();

    log.info(
      {
        trackerDescription,
        geographicFocus,
        timeframe,
        maxStories,
        hasEnrichedContext: !!normalized.enrichedContext.whyItMatters,
      },
      "ai_generation_started",
    );

    aiContent = await ai.generateBrief({
      trackerDescription,
      geographicFocus,
      timeframe,
      maxStories,
      requestId,
      briefId: briefConfigId,
      enrichedContext: normalized.enrichedContext,
    });

    log.info(
      {
        briefId: aiContent.id,
        developmentCount: aiContent.developments.length,
      },
      "ai_generation_succeeded",
    );
  } catch (error) {
    // Step 6 (error path): Save failure state
    log.error(
      error,
      {
        briefConfigId,
        runDate: normalizedDate,
        errorType: error instanceof AiError ? "AiError" : "UnknownError",
      },
      "ai_generation_failed",
    );

    // Optionally save failed state to database
    const failedBrief = await briefRepo.upsert({
      brief_id: briefConfigId,
      run_date: normalizedDate,
      status: "failed",
      content: {
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      sources: null,
      token_usage: 0,
    });

    log.info(
      {
        briefId: failedBrief.id,
        briefConfigId,
        runDate: normalizedDate,
      },
      "failed_brief_saved",
    );

    // Re-throw the error for caller to handle
    throw error;
  }

  // Step 7 (success path): Save completed brief
  // V2 pipeline already persists to brief_deliveries with richer content —
  // only save here for V1 to avoid clobbering V2's assembled output.
  let savedBrief: briefRepo.Brief;

  if (AI_PIPELINE_VERSION === "v2") {
    // V2 saved during pipeline execution; fetch the persisted delivery
    const existing = await briefRepo.findByBriefAndDate(
      briefConfigId,
      normalizedDate,
    );
    if (!existing) {
      throw new Error(
        "V2 pipeline completed but brief delivery not found in database",
      );
    }
    savedBrief = existing;
  } else {
    savedBrief = await briefRepo.upsert({
      brief_id: briefConfigId,
      run_date: normalizedDate,
      status: "completed",
      content: {
        signals: aiContent.developments,
        summary: aiContent.summary,
        generatedAt: aiContent.generatedAt,
        trackerTitle: briefConfig.title,
        trackerDescription: briefConfig.description ?? undefined,
      },
      sources: aiContent.developments.flatMap((development) =>
        development.sources.map((source) => ({
          url: source.url,
          title: source.title,
          publisher: source.publisher,
        })),
      ),
      token_usage: tokenUsage,
    });
  }

  log.info(
    {
      briefId: savedBrief.id,
      briefConfigId,
      runDate: normalizedDate,
      cacheHit: false,
    },
    "brief_generated_and_saved",
  );

  return {
    brief: savedBrief,
    cacheHit: false,
  };
}

/**
 * Check if a brief exists and is completed (without generating)
 *
 * Useful for checking cache status without triggering generation.
 *
 * @param briefConfigId - BriefConfig UUID
 * @param runDate - Date to check
 * @returns Brief if exists and completed, null otherwise
 *
 * @example
 * ```ts
 * const cached = await getCachedBrief("briefconfig-id", new Date());
 * if (cached) {
 *   console.log("Cache hit!");
 * } else {
 *   console.log("Would need to generate");
 * }
 * ```
 */
export async function getCachedBrief(
  briefConfigId: string,
  runDate: Date | string,
): Promise<briefRepo.Brief | null> {
  const normalizedDate = briefRepo.normalizeDateToYYYYMMDD(runDate);
  const existing = await briefRepo.findByBriefAndDate(
    briefConfigId,
    normalizedDate,
  );

  if (existing?.status === "completed") {
    return existing;
  }

  return null;
}

/**
 * Invalidate cache for a brief config on a specific date
 *
 * Forces regeneration on next request by deleting the existing brief.
 *
 * @param briefConfigId - BriefConfig UUID
 * @param runDate - Date to invalidate
 * @returns true if brief was deleted, false if no brief existed
 *
 * @example
 * ```ts
 * // User requests fresh brief
 * await invalidateCache("briefconfig-id", new Date());
 * // Next getOrGenerateBrief will generate fresh brief
 * ```
 */
export async function invalidateCache(
  briefConfigId: string,
  runDate: Date | string,
): Promise<boolean> {
  const normalizedDate = briefRepo.normalizeDateToYYYYMMDD(runDate);
  const existing = await briefRepo.findByBriefAndDate(
    briefConfigId,
    normalizedDate,
  );

  if (existing) {
    return briefRepo.deleteBrief(existing.id);
  }

  return false;
}
