/**
 * Brief Generation Service - Actor-Based Core Service
 *
 * Provides a unified interface for brief generation that can be called from
 * multiple entry points (server actions, Inngest functions) while maintaining
 * separation of concerns.
 *
 * Key Concepts:
 * - **Actor-based context**: Handles both user-initiated and system-initiated requests
 * - **Ownership validation**: For user actors, validates access to private brief configs
 * - **Cache-first logic**: Checks for existing briefs before generating
 * - **Structured errors**: Returns typed error codes for proper handling by callers
 *
 * Responsibilities:
 * - Load brief config from database
 * - Validate brief config state (active, has topics)
 * - Validate ownership (if actor is user)
 * - Check cache for existing brief
 * - Delegate to existing generation pipeline
 *
 * Non-responsibilities (handled by callers):
 * - Authentication/authorization checks
 * - Rate limiting
 * - Credit reservation/confirmation/release
 * - Step-based execution (Inngest)
 * - Retry logic
 *
 * @see src/app/actions/brief-actions.ts - Server action entry point
 * @see src/inngest/functions/generate-brief.ts - Inngest entry point
 * @see src/lib/services/brief-service.ts - Underlying generation logic
 */

import type { Actor } from "@/lib/auth/get-user";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import * as briefConfigRepo from "@/lib/db/repositories/brief-config-repository";
import type { BriefConfig } from "@/lib/db/repositories/brief-config-repository";
import * as briefRepo from "@/lib/db/repositories/brief-repository";
import type { Brief } from "@/lib/db/repositories/brief-repository";
import { getOrGenerateBrief } from "@/lib/services/brief-service";
import { createLogger } from "@/lib/logging/logger";
import { captureException } from "@/lib/monitoring/sentry";
import { extractBriefSettings } from "@/lib/services/settings-extractor";

/**
 * Context for brief generation
 *
 * Provides all necessary context for the generation service to operate.
 * The actor field determines whether ownership validation is required.
 */
export interface GenerationContext {
  /**
   * Actor initiating the generation
   * - User actor: Requires ownership validation for private brief configs
   * - null (system): No ownership validation, can access all brief configs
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
 * Result of successful brief generation
 */
export interface GenerationResult {
  /** Generated or cached brief */
  brief: Brief;

  /** Whether the brief was from cache (true) or freshly generated (false) */
  cacheHit: boolean;

  /** BriefConfig metadata */
  briefConfig: BriefConfig;
}

/**
 * Error codes for brief generation failures
 *
 * These codes allow callers to handle different failure scenarios appropriately:
 * - Configuration errors (BRIEF_CONFIG_NOT_FOUND, BRIEF_CONFIG_INACTIVE, BRIEF_CONFIG_MISSING_TOPICS)
 *   should be non-retriable
 * - Access errors (BRIEF_CONFIG_FORBIDDEN) should return 403
 * - Transient errors (AI_ERROR, DATABASE_ERROR) may be retriable
 */
export enum GenerationErrorCode {
  /** Brief config not found in database */
  BRIEF_NOT_FOUND = "BRIEF_NOT_FOUND",

  /** Brief config exists but is inactive */
  BRIEF_INACTIVE = "BRIEF_INACTIVE",

  /** User doesn't own private brief config (access denied) */
  BRIEF_FORBIDDEN = "BRIEF_FORBIDDEN",

  /** Brief config has no watch description configured */
  BRIEF_MISSING_DESCRIPTION = "BRIEF_MISSING_DESCRIPTION",

  /** Enriched brief config is missing required watchFor topic configuration */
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
 * Custom error for brief generation failures
 *
 * Provides structured error information that callers can use to:
 * - Map to appropriate HTTP status codes
 * - Determine retry strategy (NonRetriableError in Inngest)
 * - Show user-friendly error messages
 */
export class BriefGenerationError extends Error {
  /**
   * Create a brief generation error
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
    this.name = "BriefGenerationError";
  }
}

/**
 * Generate brief with actor-based context
 *
 * This is the core orchestration function that:
 * 1. Loads brief config from database
 * 2. Validates brief config is active and configured
 * 3. Validates ownership (if actor is user)
 * 4. Checks cache for existing brief
 * 5. Delegates to generation pipeline if cache miss
 *
 * @param briefConfigId - UUID of the brief config
 * @param runDate - Date for the brief (will be normalized to YYYY-MM-DD)
 * @param context - Generation context (actor, supabase, requestId)
 * @returns Generation result with brief and cache hit status
 * @throws {BriefGenerationError} If generation fails with structured error code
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
 *   const result = await generateBriefWithContext(briefConfigId, runDate, {
 *     actor,
 *     supabase,
 *     requestId: generateRequestId(),
 *   });
 *
 *   console.log("Brief generated:", result.brief.id);
 *   console.log("Cache hit:", result.cacheHit);
 * } catch (error) {
 *   if (error instanceof BriefGenerationError) {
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
 * const result = await step.run("generate-brief", async () => {
 *   const supabase = getSupabaseServerClient();
 *
 *   try {
 *     const genResult = await generateBriefWithContext(briefConfigId, runDate, {
 *       actor: null, // System-initiated, no ownership check
 *       supabase,
 *       requestId: event.id,
 *     });
 *
 *     return { success: true, briefId: genResult.brief.id };
 *   } catch (error) {
 *     if (error instanceof BriefGenerationError) {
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
export async function generateBriefWithContext(
  briefConfigId: string,
  runDate: Date | string,
  context: GenerationContext,
): Promise<GenerationResult> {
  const { actor, supabase, requestId } = context;

  const log = createLogger({
    requestId,
    method: actor === null ? "SYSTEM" : "USER",
    path: "generateBriefWithContext",
  });

  log.info(
    {
      briefConfigId,
      runDate,
      actorType: actor === null ? "system" : actor.actorType,
      actorId:
        actor === null
          ? "system"
          : actor.actorType === "user"
            ? actor.userId
            : actor.anonId,
    },
    "brief_generation_started",
  );

  // Step 1: Load brief config from database
  let briefConfig: BriefConfig;
  try {
    const briefConfigData = await briefConfigRepo.findById(
      supabase,
      briefConfigId,
    );

    if (!briefConfigData) {
      log.warn({ briefConfigId }, "brief_config_not_found");
      throw new BriefGenerationError(
        GenerationErrorCode.BRIEF_NOT_FOUND,
        `BriefConfig with ID "${briefConfigId}" not found`,
      );
    }

    briefConfig = briefConfigData;

    log.info(
      {
        briefConfigId: briefConfig.id,
        briefConfigTitle: briefConfig.title,
        isActive: briefConfig.is_active,
        ownerUserId: briefConfig.owner_user_id,
      },
      "brief_config_loaded",
    );
  } catch (error) {
    if (error instanceof BriefGenerationError) {
      throw error;
    }

    log.error(error, { briefConfigId }, "brief_config_load_failed");
    captureException(error, {
      feature: "brief_generation",
      action: "generateBriefWithContext",
      briefConfigId,
    });

    throw new BriefGenerationError(
      GenerationErrorCode.DATABASE_ERROR,
      "Failed to load brief config from database",
      error instanceof Error ? error : undefined,
    );
  }

  // Step 2: Validate brief config is active
  if (!briefConfig.is_active) {
    log.warn(
      {
        briefConfigId: briefConfig.id,
        briefConfigTitle: briefConfig.title,
      },
      "brief_config_inactive",
    );

    throw new BriefGenerationError(
      GenerationErrorCode.BRIEF_INACTIVE,
      `BriefConfig is inactive: ${briefConfig.title}`,
    );
  }

  // Step 3: Validate ownership (if actor is user)
  if (actor !== null && actor.actorType === "user") {
    // User-initiated: check ownership for user-owned brief configs
    if (
      briefConfig.owner_user_id &&
      briefConfig.owner_user_id !== actor.userId
    ) {
      log.warn(
        {
          briefConfigId: briefConfig.id,
          briefConfigOwner: briefConfig.owner_user_id,
          requestingUser: actor.userId,
        },
        "ownership_validation_failed",
      );

      throw new BriefGenerationError(
        GenerationErrorCode.BRIEF_FORBIDDEN,
        "You don't have permission to generate this brief",
      );
    }

    log.info(
      {
        briefConfigId: briefConfig.id,
        userId: actor.userId,
        ownershipCheck: briefConfig.owner_user_id
          ? "owner_match"
          : "curated_brief_config",
      },
      "ownership_validation_passed",
    );
  } else {
    // System-initiated: no ownership check
    log.info(
      {
        briefConfigId: briefConfig.id,
        actor: "system",
      },
      "ownership_validation_skipped_system_actor",
    );
  }

  // Step 4: Validate brief config configuration
  const settings = briefConfig.settings as
    | Record<string, unknown>
    | null
    | undefined;

  // Check if watchFor key is entirely absent (enriched settings missing required field)
  if (!settings || !("watchFor" in settings)) {
    log.warn(
      {
        briefConfigId: briefConfig.id,
        briefConfigTitle: briefConfig.title,
      },
      "brief_config_missing_topics",
    );

    throw new BriefGenerationError(
      GenerationErrorCode.TRACKER_MISSING_TOPICS,
      `BriefConfig is missing required watchFor topic configuration: ${briefConfig.title}`,
    );
  }

  // Check if watchFor is present but empty
  if (!settings.watchFor) {
    log.warn(
      {
        briefConfigId: briefConfig.id,
        briefConfigTitle: briefConfig.title,
      },
      "brief_config_missing_watch_description",
    );

    throw new BriefGenerationError(
      GenerationErrorCode.BRIEF_MISSING_DESCRIPTION,
      `BriefConfig has no watch description configured: ${briefConfig.title}`,
    );
  }

  const normalized = extractBriefSettings(briefConfig.settings);

  log.info(
    {
      briefConfigId: briefConfig.id,
      briefConfigDescription: normalized.trackerDescription,
      topicCount: normalized.topics.length,
      hasEnrichedContext: !!normalized.enrichedContext.whyItMatters,
    },
    "brief_config_configuration_validated",
  );

  // Step 5: Check cache for existing brief
  const normalizedDate = briefRepo.normalizeDateToYYYYMMDD(runDate);
  let existingBrief: Brief | null = null;

  try {
    existingBrief = await briefRepo.findByBriefAndDate(
      briefConfigId,
      normalizedDate,
    );
  } catch (error) {
    log.error(
      error,
      { briefConfigId, runDate: normalizedDate },
      "cache_check_failed",
    );
    captureException(error, {
      feature: "brief_generation",
      action: "generateBriefWithContext",
      step: "cache_check",
      briefConfigId,
    });

    throw new BriefGenerationError(
      GenerationErrorCode.DATABASE_ERROR,
      "Failed to check cache for existing brief",
      error instanceof Error ? error : undefined,
    );
  }

  if (existingBrief?.status === "completed") {
    log.info(
      {
        briefId: existingBrief.id,
        briefConfigId,
        runDate: normalizedDate,
      },
      "cache_hit_returning_existing_brief",
    );

    return {
      brief: existingBrief,
      cacheHit: true,
      briefConfig,
    };
  }

  log.info(
    {
      existingStatus: existingBrief?.status ?? "not_found",
      briefConfigId,
      runDate: normalizedDate,
    },
    "cache_miss_proceeding_to_generation",
  );

  // Step 6: Generate brief (cache miss)
  try {
    const result = await getOrGenerateBrief({
      briefConfigId,
      runDate: normalizedDate,
      requestId,
    });

    log.info(
      {
        briefId: result.brief.id,
        briefConfigId,
        runDate: normalizedDate,
        cacheHit: result.cacheHit,
      },
      "brief_generation_completed",
    );

    return {
      brief: result.brief,
      cacheHit: result.cacheHit,
      briefConfig,
    };
  } catch (error) {
    log.error(
      error,
      {
        briefConfigId,
        runDate: normalizedDate,
        errorType: error instanceof Error ? error.constructor.name : "unknown",
      },
      "brief_generation_failed",
    );

    captureException(error, {
      feature: "brief_generation",
      action: "generateBriefWithContext",
      step: "generation",
      briefConfigId,
      runDate: normalizedDate,
    });

    throw new BriefGenerationError(
      GenerationErrorCode.AI_ERROR,
      error instanceof Error ? error.message : "AI generation failed",
      error instanceof Error ? error : undefined,
    );
  }
}
