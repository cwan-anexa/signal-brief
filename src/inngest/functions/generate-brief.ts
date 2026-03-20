/**
 * Inngest Function: Generate Brief
 *
 * Triggered by: brief/generate.requested
 * Payload: { briefConfigId: string, runDate: string (YYYY-MM-DD) }
 *
 * Key Concepts:
 * - Idempotent: Checks for existing brief before generating
 * - Step Checkpoints: Uses step.run() for safer retries
 * - Retries: Configured to retry 3 times on failure
 *
 * Flow:
 * 1. check-existing: Query DB for existing brief (idempotency gate)
 * 2. generate-content: Call AI to generate brief
 * 3. save-brief: Upsert brief to database
 *
 * @see https://www.inngest.com/docs/guides/step-functions
 */

import { inngest } from "@/inngest/client";
import {
  generateBriefWithContext,
  BriefGenerationError,
  GenerationErrorCode,
} from "@/lib/services/brief-generation-service";
import { createLogger } from "@/lib/logging/logger";
import { type GetFunctionInput, NonRetriableError } from "inngest";
import { captureException } from "@/lib/monitoring/sentry";
import { getSupabaseServerClient } from "@/lib/db/client";

/**
 * Event payload schema for brief/generate.requested
 */
interface BriefGenerateRequestedEvent {
  data: {
    briefConfigId: string;
    runDate: string; // YYYY-MM-DD format
  };
}

export async function generateBriefHandler({
  event,
  step,
}: GetFunctionInput<typeof inngest>) {
  const { briefConfigId, runDate } =
    event.data as BriefGenerateRequestedEvent["data"];
  const requestId = event.id ?? `brief-gen-${Date.now()}`;

  const log = createLogger({
    requestId,
    method: "INNGEST",
    path: "brief/generate.requested",
  });

  log.info(
    {
      function: "generate-brief",
      briefConfigId,
      runDate,
    },
    "brief_generation_job_started",
  );

  // Step: Generate digest using core service
  const result = await step.run("generate-brief", async () => {
    const supabase = getSupabaseServerClient();

    try {
      log.info(
        {
          briefConfigId,
          runDate,
        },
        "calling_core_generation_service",
      );

      const genResult = await generateBriefWithContext(briefConfigId, runDate, {
        actor: null, // System-initiated, no ownership check
        supabase,
        requestId,
      });

      log.info(
        {
          briefId: genResult.brief.id,
          briefConfigId,
          runDate,
          cacheHit: genResult.cacheHit,
        },
        "brief_generation_completed",
      );

      return {
        success: true,
        skipped: genResult.cacheHit,
        briefId: genResult.brief.id,
        message: genResult.cacheHit
          ? "Brief already exists"
          : "Brief generated and saved successfully",
      };
    } catch (error) {
      // Convert configuration errors to NonRetriableError
      if (error instanceof BriefGenerationError) {
        const configErrors = [
          GenerationErrorCode.TRACKER_NOT_FOUND,
          GenerationErrorCode.TRACKER_INACTIVE,
          GenerationErrorCode.TRACKER_MISSING_DESCRIPTION,
        ];

        if (configErrors.includes(error.code)) {
          log.error(
            error,
            {
              briefConfigId,
              runDate,
              errorCode: error.code,
            },
            "non_retriable_error_brief_config_configuration",
          );
          captureException(error, {
            context: "generate-brief",
            briefConfigId,
            runDate,
            errorCode: error.code,
          });
          throw new NonRetriableError(error.message);
        }

        // Database and AI errors are retriable
        log.error(
          error,
          {
            briefConfigId,
            runDate,
            errorCode: error.code,
          },
          "retriable_error_will_retry",
        );
        captureException(error, {
          context: "generate-brief",
          briefConfigId,
          runDate,
          errorCode: error.code,
        });
        throw error;
      }

      // Unknown errors are retriable
      log.error(
        error,
        {
          briefConfigId,
          runDate,
        },
        "unknown_error_will_retry",
      );
      captureException(error, {
        context: "generate-brief",
        briefConfigId,
        runDate,
      });
      throw error;
    }
  });

  log.info(
    {
      success: result.success,
      skipped: result.skipped,
      briefId: result.briefId,
      briefConfigId,
      runDate,
    },
    "brief_generation_job_completed",
  );

  return result;
}

export default inngest.createFunction(
  {
    id: "generate-brief",
    retries: 3, // Retry up to 3 times on failure
  },
  { event: "brief/generate.requested" },
  generateBriefHandler,
);
