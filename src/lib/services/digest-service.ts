/**
 * Digest Service - Cache-First Logic
 *
 * Implements read-through caching using PostgreSQL as the cache layer.
 *
 * Key Concepts:
 * - Cache key: (tracker_id, run_date)
 * - Cache hit: digest exists with status 'completed'
 * - Cache miss: generate new digest via AI
 * - Idempotency: repeated requests return same digest (cost control)
 *
 * Flow:
 * 1. Check cache (findByTrackerAndDate)
 * 2. If hit → return cached
 * 3. If miss → generate + upsert + return
 *
 * @see src/lib/db/repositories/digest-repository.ts
 * @see src/lib/ai/generate-digest.ts
 */

import * as digestRepo from "@/lib/db/repositories/digest-repository";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { createAIGateway } from "@/lib/ai/gateway";
import type { BriefGenerationResult } from "@/lib/ai/gateway-types";
import { createLogger } from "@/lib/logging/logger";
import { AiError } from "@/lib/ai/errors";
import { getSupabaseServerClient } from "@/lib/db/client";
import { extractDigestSettings } from "@/lib/services/settings-extractor";
import { AI_PIPELINE_VERSION } from "@/lib/ai/config";

/**
 * Input parameters for getOrGenerateDigest
 */
export interface GetOrGenerateDigestInput {
  /** Tracker UUID */
  trackerId: string;
  /** Date for the digest (will be normalized to YYYY-MM-DD) */
  runDate: Date | string;
  /** Request ID for logging/tracing */
  requestId: string;
}

/**
 * Result of getOrGenerateDigest
 */
export interface GetOrGenerateDigestResult {
  /** The digest (either from cache or freshly generated) */
  digest: digestRepo.Digest;
  /** Whether the digest was from cache (true) or generated (false) */
  cacheHit: boolean;
}

/**
 * Get or generate a digest with cache-first logic
 *
 * This function implements a read-through cache:
 * 1. Check if digest exists for tracker + date
 * 2. If exists and status is 'completed' → return it (cache hit)
 * 3. Otherwise → generate new digest → save → return (cache miss)
 *
 * Idempotency:
 * - Same tracker + same date = same digest
 * - Repeated calls return cached result (no redundant AI calls)
 *
 * @param input - Configuration for digest retrieval/generation
 * @returns Digest and cache hit status
 * @throws {Error} If tracker not found
 * @throws {AiError} If AI generation fails
 * @throws {DatabaseError} If database operation fails
 *
 * @example
 * ```ts
 * // First call: cache miss, generates digest
 * const result1 = await getOrGenerateDigest({
 *   trackerId: "tracker-123",
 *   runDate: new Date("2026-01-30"),
 *   requestId: "req-001",
 * });
 * console.log(result1.cacheHit); // false
 * console.log(result1.digest.status); // "completed"
 *
 * // Second call: cache hit, returns cached digest
 * const result2 = await getOrGenerateDigest({
 *   trackerId: "tracker-123",
 *   runDate: new Date("2026-01-30"),
 *   requestId: "req-002",
 * });
 * console.log(result2.cacheHit); // true
 * console.log(result2.digest.id === result1.digest.id); // true
 * ```
 */
export async function getOrGenerateDigest(
  input: GetOrGenerateDigestInput,
): Promise<GetOrGenerateDigestResult> {
  const { trackerId, runDate, requestId } = input;

  const log = createLogger({
    requestId,
    method: "POST",
    path: "/api/internal/brief/generate",
  });

  const normalizedDate = digestRepo.normalizeDateToYYYYMMDD(runDate);

  log.info(
    {
      function: "getOrGenerateDigest",
      trackerId,
      runDate: normalizedDate,
    },
    "digest_request_started",
  );

  // Step 1: Check cache
  const existing = await digestRepo.findByTrackerAndDate(
    trackerId,
    normalizedDate,
  );

  if (existing?.status === "completed") {
    log.info(
      {
        digestId: existing.id,
        trackerId,
        runDate: normalizedDate,
      },
      "cache_hit",
    );

    return {
      digest: existing,
      cacheHit: true,
    };
  }

  // Step 2: Cache miss - need to generate
  log.info(
    {
      existingStatus: existing?.status ?? "not_found",
      trackerId,
      runDate: normalizedDate,
    },
    "cache_miss",
  );

  // Step 3: Load tracker configuration
  const supabase = getSupabaseServerClient();
  const tracker = await trackerRepo.findById(supabase, trackerId);

  if (!tracker) {
    const error = new Error(`Tracker not found: ${trackerId}`);
    log.error(error, { trackerId }, "tracker_not_found");
    throw error;
  }

  if (!tracker.is_active) {
    log.warn({ trackerId, trackerTitle: tracker.title }, "tracker_inactive");
    throw new Error(`Tracker is inactive: ${tracker.title}`);
  }

  log.info(
    {
      trackerId,
      trackerTitle: tracker.title,
      settings: tracker.settings,
    },
    "tracker_loaded",
  );

  // Step 4: Extract settings for AI generation
  const normalized = extractDigestSettings(tracker.settings);

  // Validate we have tracker description
  if (!normalized.trackerDescription) {
    const error = new Error(
      `Tracker has no watch description configured: ${tracker.title}`,
    );
    log.error(
      error,
      { trackerId, trackerTitle: tracker.title },
      "tracker_missing_watch_description",
    );
    throw error;
  }

  // Map normalized settings to generateDigest input format
  const trackerDescription = normalized.trackerDescription;
  const geographicFocus =
    normalized.enrichedContext.geographicFocus ??
    (normalized.locale.region
      ? `${normalized.locale.country}:${normalized.locale.region}`
      : normalized.locale.country);
  const timeframe = normalized.timeframe;
  const maxStories = normalized.maxStories;

  // Step 5: Generate digest via AI gateway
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
      briefId: trackerId,
      enrichedContext: normalized.enrichedContext,
    });

    log.info(
      {
        digestId: aiContent.id,
        developmentCount: aiContent.developments.length,
      },
      "ai_generation_succeeded",
    );
  } catch (error) {
    // Step 6 (error path): Save failure state
    log.error(
      error,
      {
        trackerId,
        runDate: normalizedDate,
        errorType: error instanceof AiError ? "AiError" : "UnknownError",
      },
      "ai_generation_failed",
    );

    // Optionally save failed state to database
    const failedDigest = await digestRepo.upsert({
      brief_id: trackerId,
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
        digestId: failedDigest.id,
        trackerId,
        runDate: normalizedDate,
      },
      "failed_digest_saved",
    );

    // Re-throw the error for caller to handle
    throw error;
  }

  // Step 7 (success path): Save completed digest
  // V2 pipeline already persists to brief_deliveries with richer content —
  // only save here for V1 to avoid clobbering V2's assembled output.
  let savedDigest: digestRepo.Digest;

  if (AI_PIPELINE_VERSION === "v2") {
    // V2 saved during pipeline execution; fetch the persisted delivery
    const existing = await digestRepo.findByTrackerAndDate(
      trackerId,
      normalizedDate,
    );
    if (!existing) {
      throw new Error(
        "V2 pipeline completed but brief delivery not found in database",
      );
    }
    savedDigest = existing;
  } else {
    savedDigest = await digestRepo.upsert({
      brief_id: trackerId,
      run_date: normalizedDate,
      status: "completed",
      content: {
        signals: aiContent.developments,
        summary: aiContent.summary,
        generatedAt: aiContent.generatedAt,
        trackerTitle: tracker.title,
        trackerDescription: tracker.description ?? undefined,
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
      digestId: savedDigest.id,
      trackerId,
      runDate: normalizedDate,
      cacheHit: false,
    },
    "digest_generated_and_saved",
  );

  return {
    digest: savedDigest,
    cacheHit: false,
  };
}

/**
 * Check if a digest exists and is completed (without generating)
 *
 * Useful for checking cache status without triggering generation.
 *
 * @param trackerId - Tracker UUID
 * @param runDate - Date to check
 * @returns Digest if exists and completed, null otherwise
 *
 * @example
 * ```ts
 * const cached = await getCachedDigest("tracker-id", new Date());
 * if (cached) {
 *   console.log("Cache hit!");
 * } else {
 *   console.log("Would need to generate");
 * }
 * ```
 */
export async function getCachedDigest(
  trackerId: string,
  runDate: Date | string,
): Promise<digestRepo.Digest | null> {
  const normalizedDate = digestRepo.normalizeDateToYYYYMMDD(runDate);
  const existing = await digestRepo.findByTrackerAndDate(
    trackerId,
    normalizedDate,
  );

  if (existing?.status === "completed") {
    return existing;
  }

  return null;
}

/**
 * Invalidate cache for a tracker on a specific date
 *
 * Forces regeneration on next request by deleting the existing digest.
 *
 * @param trackerId - Tracker UUID
 * @param runDate - Date to invalidate
 * @returns true if digest was deleted, false if no digest existed
 *
 * @example
 * ```ts
 * // User requests fresh digest
 * await invalidateCache("tracker-id", new Date());
 * // Next getOrGenerateDigest will generate fresh digest
 * ```
 */
export async function invalidateCache(
  trackerId: string,
  runDate: Date | string,
): Promise<boolean> {
  const normalizedDate = digestRepo.normalizeDateToYYYYMMDD(runDate);
  const existing = await digestRepo.findByTrackerAndDate(
    trackerId,
    normalizedDate,
  );

  if (existing) {
    return digestRepo.deleteDigest(existing.id);
  }

  return false;
}
