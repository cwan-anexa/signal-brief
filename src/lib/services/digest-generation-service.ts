/**
 * Brief Delivery Generation Service - Actor-Based Core Service
 *
 * Provides a unified interface for brief delivery generation that can be called from
 * multiple entry points (server actions, Inngest functions) while maintaining
 * separation of concerns.
 *
 * Key Concepts:
 * - **Actor-based context**: Handles both user-initiated and system-initiated requests
 * - **Ownership validation**: For user actors, validates access to private briefs
 * - **Cache-first logic**: Checks for existing deliveries before generating
 * - **Structured errors**: Returns typed error codes for proper handling by callers
 *
 * Responsibilities:
 * - Load brief from database
 * - Validate brief state (active, has topics)
 * - Validate ownership (if actor is user)
 * - Check cache for existing brief delivery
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
import type { Brief } from "@/lib/db/repositories/tracker-repository";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import type { BriefDelivery } from "@/lib/db/repositories/digest-repository";
import { getOrGenerateDigest } from "@/lib/services/digest-service";
import { createLogger } from "@/lib/logging/logger";
import { captureException } from "@/lib/monitoring/sentry";
import { extractDigestSettings } from "@/lib/services/settings-extractor";

/**
 * Context for brief delivery generation
 *
 * Provides all necessary context for the generation service to operate.
 * The actor field determines whether ownership validation is required.
 */
export interface GenerationContext {
  /**
   * Actor initiating the generation
   * - User actor: Requires ownership validation for private briefs
   * - null (system): No ownership validation, can access all briefs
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
 * Result of successful brief delivery generation
 */
export interface GenerationResult {
  /** Generated or cached brief delivery */
  digest: BriefDelivery;

  /** Whether the delivery was from cache (true) or freshly generated (false) */
  cacheHit: boolean;

  /** Brief metadata */
  tracker: Brief;
}

/**
 * Error codes for brief delivery generation failures
 *
 * These codes allow callers to handle different failure scenarios appropriately:
 * - Configuration errors (BRIEF_NOT_FOUND, BRIEF_INACTIVE, TRACKER_MISSING_TOPICS)
 *   should be non-retriable
 * - Access errors (BRIEF_FORBIDDEN) should return 403
 * - Transient errors (AI_ERROR, DATABASE_ERROR) may be retriable
 */
export enum GenerationErrorCode {
  /** Brief not found in database */
  BRIEF_NOT_FOUND = "BRIEF_NOT_FOUND",

  /** Brief exists but is inactive */
  BRIEF_INACTIVE = "BRIEF_INACTIVE",

  /** User doesn't own private brief (access denied) */
  BRIEF_FORBIDDEN = "BRIEF_FORBIDDEN",

  /** Brief has no watch description configured */
  BRIEF_MISSING_DESCRIPTION = "BRIEF_MISSING_DESCRIPTION",

  /** Enriched brief is missing required watchFor topic configuration */
  TRACKER_MISSING_TOPICS = "TRACKER_MISSING_TOPICS",

  /** AI generation failed */
  AI_ERROR = "AI_ERROR",

  /** Database operation failed */
  DATABASE_ERROR = "DATABASE_ERROR",

  // ---------------------------------------------------------------------------
  // Backward-compat aliases (kept so existing switch/case callers don't break)
  // ---------------------------------------------------------------------------

  /** @deprecated Use BRIEF_NOT_FOUND instead */
  TRACKER_NOT_FOUND = "TRACKER_NOT_FOUND",

  /** @deprecated Use BRIEF_INACTIVE instead */
  TRACKER_INACTIVE = "TRACKER_INACTIVE",

  /** @deprecated Use BRIEF_FORBIDDEN instead */
  TRACKER_FORBIDDEN = "TRACKER_FORBIDDEN",

  /** @deprecated Use BRIEF_MISSING_DESCRIPTION instead */
  TRACKER_MISSING_DESCRIPTION = "TRACKER_MISSING_DESCRIPTION",
}

/**
 * Custom error for brief delivery generation failures
 *
 * Provides structured error information that callers can use to:
 * - Map to appropriate HTTP status codes
 * - Determine retry strategy (NonRetriableError in Inngest)
 * - Show user-friendly error messages
 */
export class DigestGenerationError extends Error {
  /**
   * Create a brief delivery generation error
   *
   * @param code - Error code for categorization
   * @param message - Human-readable error message
   * @param cause - Optional underlying error that caused this failure
   */
  constructor(
    public readonly code: GenerationErrorCode,
    message: string,
    public readonly cause?: Error,
  ) {
    super(message);
    this.name = "DigestGenerationError";
  }
}

/**
 * Generate brief delivery with actor-based context
 *
 * This is the core orchestration function that:
 * 1. Loads brief from database
 * 2. Validates brief is active and configured
 * 3. Validates ownership (if actor is user)
 * 4. Checks cache for existing brief delivery
 * 5. Delegates to generation pipeline if cache miss
 *
 * @param trackerId - UUID of the brief (kept as trackerId for backward compat)
 * @param runDate - Date for the delivery (will be normalized to YYYY-MM-DD)
 * @param context - Generation context (actor, supabase, requestId)
 * @returns Generation result with delivery and cache hit status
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
 *   const result = await generateBriefDeliveryWithContext(briefId, runDate, {
 *     actor,
 *     supabase,
 *     requestId: generateRequestId(),
 *   });
 *
 *   console.log("Brief delivery generated:", result.digest.id);
 *   console.log("Cache hit:", result.cacheHit);
 * } catch (error) {
 *   if (error instanceof DigestGenerationError) {
 *     switch (error.code) {
 *       case GenerationErrorCode.BRIEF_NOT_FOUND:
 *         return { success: false, code: "NOT_FOUND" };
 *       case GenerationErrorCode.BRIEF_FORBIDDEN:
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
 * const result = await step.run("generate-brief-delivery", async () => {
 *   const supabase = getSupabaseServerClient();
 *
 *   try {
 *     const genResult = await generateBriefDeliveryWithContext(briefId, runDate, {
 *       actor: null, // System-initiated, no ownership check
 *       supabase,
 *       requestId: event.id,
 *     });
 *
 *     return { success: true, deliveryId: genResult.digest.id };
 *   } catch (error) {
 *     if (error instanceof DigestGenerationError) {
 *       // Non-retriable errors (configuration issues)
 *       if ([
 *         GenerationErrorCode.BRIEF_NOT_FOUND,
 *         GenerationErrorCode.BRIEF_INACTIVE,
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
export async function generateBriefDeliveryWithContext(
  trackerId: string,
  runDate: Date | string,
  context: GenerationContext,
): Promise<GenerationResult> {
  const { actor, supabase, requestId } = context;

  const log = createLogger({
    requestId,
    method: actor === null ? "SYSTEM" : "USER",
    path: "generateBriefDeliveryWithContext",
  });

  log.info(
    {
      briefId: trackerId,
      runDate,
      actorType: actor === null ? "system" : actor.actorType,
      actorId:
        actor === null
          ? "system"
          : actor.actorType === "user"
            ? actor.userId
            : actor.anonId,
    },
    "brief_delivery_generation_started",
  );

  // Step 1: Load brief from database
  let brief: Brief;
  try {
    const briefData = await trackerRepo.findById(supabase, trackerId);

    if (!briefData) {
      log.warn({ briefId: trackerId }, "brief_not_found");
      throw new DigestGenerationError(
        GenerationErrorCode.BRIEF_NOT_FOUND,
        `Brief with ID "${trackerId}" not found`,
      );
    }

    brief = briefData;

    log.info(
      {
        briefId: brief.id,
        briefTitle: brief.title,
        isActive: brief.is_active,
        ownerUserId: brief.owner_user_id,
      },
      "brief_loaded",
    );
  } catch (error) {
    if (error instanceof DigestGenerationError) {
      throw error;
    }

    log.error(error, { briefId: trackerId }, "brief_load_failed");
    captureException(error, {
      feature: "brief_delivery_generation",
      action: "generateBriefDeliveryWithContext",
      briefId: trackerId,
    });

    throw new DigestGenerationError(
      GenerationErrorCode.DATABASE_ERROR,
      "Failed to load brief from database",
      error instanceof Error ? error : undefined,
    );
  }

  // Step 2: Validate brief is active
  if (!brief.is_active) {
    log.warn(
      {
        briefId: brief.id,
        briefTitle: brief.title,
      },
      "brief_inactive",
    );

    throw new DigestGenerationError(
      GenerationErrorCode.BRIEF_INACTIVE,
      `Brief is inactive: ${brief.title}`,
    );
  }

  // Step 3: Validate ownership (if actor is user)
  if (actor !== null && actor.actorType === "user") {
    // User-initiated: check ownership for user-owned briefs
    if (brief.owner_user_id && brief.owner_user_id !== actor.userId) {
      log.warn(
        {
          briefId: brief.id,
          briefOwner: brief.owner_user_id,
          requestingUser: actor.userId,
        },
        "ownership_validation_failed",
      );

      throw new DigestGenerationError(
        GenerationErrorCode.BRIEF_FORBIDDEN,
        "You don't have permission to generate this brief",
      );
    }

    log.info(
      {
        briefId: brief.id,
        userId: actor.userId,
        ownershipCheck: brief.owner_user_id ? "owner_match" : "curated_brief",
      },
      "ownership_validation_passed",
    );
  } else {
    // System-initiated: no ownership check
    log.info(
      {
        briefId: brief.id,
        actor: "system",
      },
      "ownership_validation_skipped_system_actor",
    );
  }

  // Step 4: Validate brief configuration
  const settings = brief.settings as Record<string, unknown> | null | undefined;

  // Check if watchFor key is entirely absent (enriched settings missing required field)
  if (!settings || !("watchFor" in settings)) {
    log.warn(
      {
        briefId: brief.id,
        briefTitle: brief.title,
      },
      "brief_missing_topics",
    );

    throw new DigestGenerationError(
      GenerationErrorCode.TRACKER_MISSING_TOPICS,
      `Brief is missing required watchFor topic configuration: ${brief.title}`,
    );
  }

  // Check if watchFor is present but empty
  if (!settings.watchFor) {
    log.warn(
      {
        briefId: brief.id,
        briefTitle: brief.title,
      },
      "brief_missing_watch_description",
    );

    throw new DigestGenerationError(
      GenerationErrorCode.BRIEF_MISSING_DESCRIPTION,
      `Brief has no watch description configured: ${brief.title}`,
    );
  }

  const normalized = extractDigestSettings(brief.settings);

  log.info(
    {
      briefId: brief.id,
      briefDescription: normalized.trackerDescription,
      topicCount: normalized.topics.length,
      hasEnrichedContext: !!normalized.enrichedContext.whyItMatters,
    },
    "brief_configuration_validated",
  );

  // Step 5: Check cache for existing brief delivery
  const normalizedDate = digestRepo.normalizeDateToYYYYMMDD(runDate);
  let existingDelivery: BriefDelivery | null = null;

  try {
    existingDelivery = await digestRepo.findByBriefAndDate(
      trackerId,
      normalizedDate,
    );
  } catch (error) {
    log.error(
      error,
      { briefId: trackerId, runDate: normalizedDate },
      "cache_check_failed",
    );
    captureException(error, {
      feature: "brief_delivery_generation",
      action: "generateBriefDeliveryWithContext",
      step: "cache_check",
      briefId: trackerId,
    });

    throw new DigestGenerationError(
      GenerationErrorCode.DATABASE_ERROR,
      "Failed to check cache for existing brief delivery",
      error instanceof Error ? error : undefined,
    );
  }

  if (existingDelivery?.status === "completed") {
    log.info(
      {
        deliveryId: existingDelivery.id,
        briefId: trackerId,
        runDate: normalizedDate,
      },
      "cache_hit_returning_existing_delivery",
    );

    return {
      digest: existingDelivery,
      cacheHit: true,
      tracker: brief,
    };
  }

  log.info(
    {
      existingStatus: existingDelivery?.status ?? "not_found",
      briefId: trackerId,
      runDate: normalizedDate,
    },
    "cache_miss_proceeding_to_generation",
  );

  // Step 6: Generate brief delivery (cache miss)
  try {
    const result = await getOrGenerateDigest({
      trackerId,
      runDate: normalizedDate,
      requestId,
    });

    log.info(
      {
        deliveryId: result.digest.id,
        briefId: trackerId,
        runDate: normalizedDate,
        cacheHit: result.cacheHit,
      },
      "brief_delivery_generation_completed",
    );

    return {
      digest: result.digest,
      cacheHit: result.cacheHit,
      tracker: brief,
    };
  } catch (error) {
    log.error(
      error,
      {
        briefId: trackerId,
        runDate: normalizedDate,
        errorType: error instanceof Error ? error.constructor.name : "unknown",
      },
      "brief_delivery_generation_failed",
    );

    captureException(error, {
      feature: "brief_delivery_generation",
      action: "generateBriefDeliveryWithContext",
      step: "generation",
      briefId: trackerId,
      runDate: normalizedDate,
    });

    throw new DigestGenerationError(
      GenerationErrorCode.AI_ERROR,
      error instanceof Error ? error.message : "AI generation failed",
      error instanceof Error ? error : undefined,
    );
  }
}

// ---------------------------------------------------------------------------
// Backward-compatibility alias
// ---------------------------------------------------------------------------

/** @deprecated Use generateBriefDeliveryWithContext instead */
export { generateBriefDeliveryWithContext as generateDigestWithContext };
