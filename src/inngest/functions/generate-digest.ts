/**
 * Inngest Function: Generate Digest
 *
 * Triggered by: digest/generate.requested
 * Payload: { trackerId: string, runDate: string (YYYY-MM-DD) }
 *
 * Key Concepts:
 * - Idempotent: Checks for existing digest before generating
 * - Step Checkpoints: Uses step.run() for safer retries
 * - Retries: Configured to retry 3 times on failure
 *
 * Flow:
 * 1. check-existing: Query DB for existing digest (idempotency gate)
 * 2. generate-content: Call AI to generate digest
 * 3. save-digest: Upsert digest to database
 *
 * @see https://www.inngest.com/docs/guides/step-functions
 */

import { inngest } from "@/inngest/client";
import {
  generateDigestWithContext,
  DigestGenerationError,
  GenerationErrorCode,
} from "@/lib/services/digest-generation-service";
import { createLogger } from "@/lib/logging/logger";
import { type GetFunctionInput, NonRetriableError } from "inngest";
import { captureException } from "@/lib/monitoring/sentry";
import { getSupabaseServerClient } from "@/lib/db/client";

/**
 * Event payload schema for digest/generate.requested
 */
interface DigestGenerateRequestedEvent {
  data: {
    trackerId: string;
    runDate: string; // YYYY-MM-DD format
  };
}

export async function generateDigestHandler({
  event,
  step,
}: GetFunctionInput<typeof inngest>) {
  const { trackerId, runDate } =
    event.data as DigestGenerateRequestedEvent["data"];
  const requestId = event.id ?? `digest-gen-${Date.now()}`;

  const log = createLogger({
    requestId,
    method: "INNGEST",
    path: "digest/generate.requested",
  });

  log.info(
    {
      function: "generate-digest",
      trackerId,
      runDate,
    },
    "digest_generation_job_started",
  );

  // Step: Generate digest using core service
  const result = await step.run("generate-digest", async () => {
    const supabase = getSupabaseServerClient();

    try {
      log.info(
        {
          trackerId,
          runDate,
        },
        "calling_core_generation_service",
      );

      const genResult = await generateDigestWithContext(trackerId, runDate, {
        actor: null, // System-initiated, no ownership check
        supabase,
        requestId,
      });

      log.info(
        {
          digestId: genResult.digest.id,
          trackerId,
          runDate,
          cacheHit: genResult.cacheHit,
        },
        "digest_generation_completed",
      );

      return {
        success: true,
        skipped: genResult.cacheHit,
        digestId: genResult.digest.id,
        message: genResult.cacheHit
          ? "Digest already exists"
          : "Digest generated and saved successfully",
      };
    } catch (error) {
      // Convert configuration errors to NonRetriableError
      if (error instanceof DigestGenerationError) {
        const configErrors = [
          GenerationErrorCode.TRACKER_NOT_FOUND,
          GenerationErrorCode.TRACKER_INACTIVE,
          GenerationErrorCode.TRACKER_MISSING_DESCRIPTION,
        ];

        if (configErrors.includes(error.code)) {
          log.error(
            error,
            {
              trackerId,
              runDate,
              errorCode: error.code,
            },
            "non_retriable_error_tracker_configuration",
          );
          captureException(error, {
            context: "generate-digest",
            trackerId,
            runDate,
            errorCode: error.code,
          });
          throw new NonRetriableError(error.message);
        }

        // Database and AI errors are retriable
        log.error(
          error,
          {
            trackerId,
            runDate,
            errorCode: error.code,
          },
          "retriable_error_will_retry",
        );
        captureException(error, {
          context: "generate-digest",
          trackerId,
          runDate,
          errorCode: error.code,
        });
        throw error;
      }

      // Unknown errors are retriable
      log.error(
        error,
        {
          trackerId,
          runDate,
        },
        "unknown_error_will_retry",
      );
      captureException(error, {
        context: "generate-digest",
        trackerId,
        runDate,
      });
      throw error;
    }
  });

  log.info(
    {
      success: result.success,
      skipped: result.skipped,
      digestId: result.digestId,
      trackerId,
      runDate,
    },
    "digest_generation_job_completed",
  );

  return result;
}

export default inngest.createFunction(
  {
    id: "generate-digest",
    retries: 3, // Retry up to 3 times on failure
  },
  { event: "digest/generate.requested" },
  generateDigestHandler,
);
