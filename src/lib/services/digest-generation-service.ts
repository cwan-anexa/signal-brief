/**
 * Digest Generation Service - Actor-Based Core Service
 *
 * Provides a unified interface for digest generation that can be called from
 * multiple entry points (server actions, Inngest functions) while maintaining
 * separation of concerns.
 *
 * Key Concepts:
 * - **Actor-based context**: Handles both user-initiated and system-initiated requests
 * - **Ownership validation**: For user actors, validates access to private trackers
 * - **Cache-first logic**: Checks for existing digests before generating
 * - **Structured errors**: Returns typed error codes for proper handling by callers
 *
 * Responsibilities:
 * - Load tracker from database
 * - Validate tracker state (active, has topics)
 * - Validate ownership (if actor is user)
 * - Check cache for existing digest
 * - Delegate to existing generation pipeline
 *
 * Non-responsibilities (handled by callers):
 * - Authentication/authorization checks
 * - Rate limiting
 * - Credit reservation/confirmation/release
 * - Step-based execution (Inngest)
 * - Retry logic
 *
 * @see src/app/actions/digest-actions.ts - Server action entry point
 * @see src/inngest/functions/generate-digest.ts - Inngest entry point
 * @see src/lib/services/digest-service.ts - Underlying generation logic
 */

import type { Actor } from "@/lib/auth/get-user";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import type { Tracker } from "@/lib/db/repositories/tracker-repository";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import type { Digest } from "@/lib/db/repositories/digest-repository";
import { getOrGenerateDigest } from "@/lib/services/digest-service";
import { createLogger } from "@/lib/logging/logger";
import { captureException } from "@/lib/monitoring/sentry";
import { extractDigestSettings } from "@/lib/services/settings-extractor";

/**
 * Context for digest generation
 *
 * Provides all necessary context for the generation service to operate.
 * The actor field determines whether ownership validation is required.
 */
export interface GenerationContext {
  /**
   * Actor initiating the generation
   * - User actor: Requires ownership validation for private trackers
   * - null (system): No ownership validation, can access all trackers
   */
  actor: Actor | null;

  /**
   * Supabase client for database access
   * Passed from caller to maintain proper connection/session context
   */
  supabase: SupabaseClient<Database>;

  /**
   * Request ID for tracing/logging
   * Used to correlate logs across the entire request lifecycle
   */
  requestId: string;
}

/**
 * Result of successful digest generation
 */
export interface GenerationResult {
  /** Generated or cached digest */
  digest: Digest;

  /** Whether the digest was from cache (true) or freshly generated (false) */
  cacheHit: boolean;

  /** Tracker metadata */
  tracker: Tracker;
}

/**
 * Error codes for digest generation failures
 *
 * These codes allow callers to handle different failure scenarios appropriately:
 * - Configuration errors (TRACKER_NOT_FOUND, TRACKER_INACTIVE, TRACKER_MISSING_TOPICS)
 *   should be non-retriable
 * - Access errors (TRACKER_FORBIDDEN) should return 403
 * - Transient errors (AI_ERROR, DATABASE_ERROR) may be retriable
 */
export enum GenerationErrorCode {
  /** Tracker not found in database */
  TRACKER_NOT_FOUND = "TRACKER_NOT_FOUND",

  /** Tracker exists but is inactive */
  TRACKER_INACTIVE = "TRACKER_INACTIVE",

  /** User doesn't own private tracker (access denied) */
  TRACKER_FORBIDDEN = "TRACKER_FORBIDDEN",

  /** Tracker has no watch description configured */
  TRACKER_MISSING_DESCRIPTION = "TRACKER_MISSING_DESCRIPTION",

  /** Enriched tracker is missing required watchFor topic configuration */
  TRACKER_MISSING_TOPICS = "TRACKER_MISSING_TOPICS",

  /** AI generation failed */
  AI_ERROR = "AI_ERROR",

  /** Database operation failed */
  DATABASE_ERROR = "DATABASE_ERROR",
}

/**
 * Custom error for digest generation failures
 *
 * Provides structured error information that callers can use to:
 * - Map to appropriate HTTP status codes
 * - Determine retry strategy (NonRetriableError in Inngest)
 * - Show user-friendly error messages
 */
export class DigestGenerationError extends Error {
  /**
   * Create a digest generation error
   *
   * @param code - Error code for categorization
   * @param message - Human-readable error message
   * @param cause - Optional underlying error that caused this failure
   */
  constructor(
    public readonly code: GenerationErrorCode,
    message: string,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = "DigestGenerationError";
  }
}

/**
 * Generate digest with actor-based context
 *
 * This is the core orchestration function that:
 * 1. Loads tracker from database
 * 2. Validates tracker is active and configured
 * 3. Validates ownership (if actor is user)
 * 4. Checks cache for existing digest
 * 5. Delegates to generation pipeline if cache miss
 *
 * @param trackerId - UUID of the tracker
 * @param runDate - Date for the digest (will be normalized to YYYY-MM-DD)
 * @param context - Generation context (actor, supabase, requestId)
 * @returns Generation result with digest and cache hit status
 * @throws {DigestGenerationError} If generation fails with structured error code
 *
 * @example User-initiated generation (server action)
 * ```ts
 * const supabase = await createServerClient();
 * const actor = await getActor();
 *
 * if (actor.actorType !== "user") {
 *   throw new Error("Authentication required");
 * }
 *
 * try {
 *   const result = await generateDigestWithContext(trackerId, runDate, {
 *     actor,
 *     supabase,
 *     requestId: generateRequestId(),
 *   });
 *
 *   console.log("Digest generated:", result.digest.id);
 *   console.log("Cache hit:", result.cacheHit);
 * } catch (error) {
 *   if (error instanceof DigestGenerationError) {
 *     switch (error.code) {
 *       case GenerationErrorCode.TRACKER_NOT_FOUND:
 *         return { success: false, code: "NOT_FOUND" };
 *       case GenerationErrorCode.TRACKER_FORBIDDEN:
 *         return { success: false, code: "FORBIDDEN" };
 *       // ... handle other codes
 *     }
 *   }
 *   throw error;
 * }
 * ```
 *
 * @example System-initiated generation (Inngest)
 * ```ts
 * const result = await step.run("generate-digest", async () => {
 *   const supabase = getSupabaseServerClient();
 *
 *   try {
 *     const genResult = await generateDigestWithContext(trackerId, runDate, {
 *       actor: null, // System-initiated, no ownership check
 *       supabase,
 *       requestId: event.id,
 *     });
 *
 *     return { success: true, digestId: genResult.digest.id };
 *   } catch (error) {
 *     if (error instanceof DigestGenerationError) {
 *       // Non-retriable errors (configuration issues)
 *       if ([
 *         GenerationErrorCode.TRACKER_NOT_FOUND,
 *         GenerationErrorCode.TRACKER_INACTIVE,
 *         GenerationErrorCode.TRACKER_MISSING_TOPICS,
 *       ].includes(error.code)) {
 *         throw new NonRetriableError(error.message);
 *       }
 *     }
 *     throw error; // Retriable errors
 *   }
 * });
 * ```
 */
export async function generateDigestWithContext(
  trackerId: string,
  runDate: Date | string,
  context: GenerationContext
): Promise<GenerationResult> {
  const { actor, supabase, requestId } = context;

  const log = createLogger({
    requestId,
    method: actor === null ? "SYSTEM" : "USER",
    path: "generateDigestWithContext",
  });

  log.info(
    {
      trackerId,
      runDate,
      actorType: actor === null ? "system" : actor.actorType,
      actorId: actor === null ? "system" : (actor.actorType === "user" ? actor.userId : actor.anonId),
    },
    "digest_generation_started"
  );

  // Step 1: Load tracker from database
  let tracker: Tracker;
  try {
    const trackerData = await trackerRepo.findById(supabase, trackerId);

    if (!trackerData) {
      log.warn({ trackerId }, "tracker_not_found");
      throw new DigestGenerationError(
        GenerationErrorCode.TRACKER_NOT_FOUND,
        `Tracker with ID "${trackerId}" not found`
      );
    }

    tracker = trackerData;

    log.info(
      {
        trackerId: tracker.id,
        trackerTitle: tracker.title,
        isActive: tracker.is_active,
        ownerUserId: tracker.owner_user_id,
      },
      "tracker_loaded"
    );
  } catch (error) {
    if (error instanceof DigestGenerationError) {
      throw error;
    }

    log.error(error, { trackerId }, "tracker_load_failed");
    captureException(error, {
      feature: "digest_generation",
      action: "generateDigestWithContext",
      trackerId,
    });

    throw new DigestGenerationError(
      GenerationErrorCode.DATABASE_ERROR,
      "Failed to load tracker from database",
      error instanceof Error ? error : undefined
    );
  }

  // Step 2: Validate tracker is active
  if (!tracker.is_active) {
    log.warn(
      {
        trackerId: tracker.id,
        trackerTitle: tracker.title,
      },
      "tracker_inactive"
    );

    throw new DigestGenerationError(
      GenerationErrorCode.TRACKER_INACTIVE,
      `Tracker is inactive: ${tracker.title}`
    );
  }

  // Step 3: Validate ownership (if actor is user)
  if (actor !== null && actor.actorType === "user") {
    // User-initiated: check ownership for user-owned trackers
    if (tracker.owner_user_id && tracker.owner_user_id !== actor.userId) {
      log.warn(
        {
          trackerId: tracker.id,
          trackerOwner: tracker.owner_user_id,
          requestingUser: actor.userId,
        },
        "ownership_validation_failed"
      );

      throw new DigestGenerationError(
        GenerationErrorCode.TRACKER_FORBIDDEN,
        "You don't have permission to generate this tracker"
      );
    }

    log.info(
      {
        trackerId: tracker.id,
        userId: actor.userId,
        ownershipCheck: tracker.owner_user_id ? "owner_match" : "curated_tracker",
      },
      "ownership_validation_passed"
    );
  } else {
    // System-initiated: no ownership check
    log.info(
      {
        trackerId: tracker.id,
        actor: "system",
      },
      "ownership_validation_skipped_system_actor"
    );
  }

  // Step 4: Validate tracker configuration
  const settings = tracker.settings as Record<string, unknown> | null | undefined;

  // Check if watchFor key is entirely absent (enriched settings missing required field)
  if (!settings || !("watchFor" in settings)) {
    log.warn(
      {
        trackerId: tracker.id,
        trackerTitle: tracker.title,
      },
      "tracker_missing_topics"
    );

    throw new DigestGenerationError(
      GenerationErrorCode.TRACKER_MISSING_TOPICS,
      `Tracker is missing required watchFor topic configuration: ${tracker.title}`
    );
  }

  // Check if watchFor is present but empty
  if (!settings.watchFor) {
    log.warn(
      {
        trackerId: tracker.id,
        trackerTitle: tracker.title,
      },
      "tracker_missing_watch_description"
    );

    throw new DigestGenerationError(
      GenerationErrorCode.TRACKER_MISSING_DESCRIPTION,
      `Tracker has no watch description configured: ${tracker.title}`
    );
  }

  const normalized = extractDigestSettings(tracker.settings);

  log.info(
    {
      trackerId: tracker.id,
      trackerDescription: normalized.trackerDescription,
      topicCount: normalized.topics.length,
      hasEnrichedContext: !!normalized.enrichedContext.whyItMatters,
    },
    "tracker_configuration_validated"
  );

  // Step 5: Check cache for existing digest
  const normalizedDate = digestRepo.normalizeDateToYYYYMMDD(runDate);
  let existingDigest: Digest | null = null;

  try {
    existingDigest = await digestRepo.findByTrackerAndDate(trackerId, normalizedDate);
  } catch (error) {
    log.error(error, { trackerId, runDate: normalizedDate }, "cache_check_failed");
    captureException(error, {
      feature: "digest_generation",
      action: "generateDigestWithContext",
      step: "cache_check",
      trackerId,
    });

    throw new DigestGenerationError(
      GenerationErrorCode.DATABASE_ERROR,
      "Failed to check cache for existing digest",
      error instanceof Error ? error : undefined
    );
  }

  if (existingDigest?.status === "completed") {
    log.info(
      {
        digestId: existingDigest.id,
        trackerId,
        runDate: normalizedDate,
      },
      "cache_hit_returning_existing_digest"
    );

    return {
      digest: existingDigest,
      cacheHit: true,
      tracker,
    };
  }

  log.info(
    {
      existingStatus: existingDigest?.status ?? "not_found",
      trackerId,
      runDate: normalizedDate,
    },
    "cache_miss_proceeding_to_generation"
  );

  // Step 6: Generate digest (cache miss)
  try {
    const result = await getOrGenerateDigest({
      trackerId,
      runDate: normalizedDate,
      requestId,
    });

    log.info(
      {
        digestId: result.digest.id,
        trackerId,
        runDate: normalizedDate,
        cacheHit: result.cacheHit,
      },
      "digest_generation_completed"
    );

    return {
      digest: result.digest,
      cacheHit: result.cacheHit,
      tracker,
    };
  } catch (error) {
    log.error(
      error,
      {
        trackerId,
        runDate: normalizedDate,
        errorType: error instanceof Error ? error.constructor.name : "unknown",
      },
      "digest_generation_failed"
    );

    captureException(error, {
      feature: "digest_generation",
      action: "generateDigestWithContext",
      step: "generation",
      trackerId,
      runDate: normalizedDate,
    });

    throw new DigestGenerationError(
      GenerationErrorCode.AI_ERROR,
      error instanceof Error ? error.message : "AI generation failed",
      error instanceof Error ? error : undefined
    );
  }
}
