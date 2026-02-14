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
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { generateDigest, type GenerateDigestInput } from "@/lib/ai/generate-digest";
import { createLogger } from "@/lib/logging/logger";
import { NonRetriableError } from "inngest";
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

export async function generateDigestHandler({ event, step }: { event: any; step: any }) {
    const { trackerId, runDate } = event.data as DigestGenerateRequestedEvent["data"];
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
      "digest_generation_job_started"
    );

    // Step 1: Check for existing digest (idempotency gate)
    const existingDigest = await step.run("check-existing", async () => {
      log.info(
        {
          trackerId,
          runDate,
        },
        "checking_for_existing_digest"
      );

      const digest = await digestRepo.findByTrackerAndDate(trackerId, runDate);

      if (digest && digest.status === "completed") {
        log.info(
          {
            digestId: digest.id,
            trackerId,
            runDate,
            status: digest.status,
          },
          "digest_already_exists_skipping"
        );
        return { skipped: true, digestId: digest.id, digest };
      }

      log.info(
        {
          existingStatus: digest?.status ?? "not_found",
          trackerId,
          runDate,
        },
        "no_completed_digest_found_proceeding"
      );

      return { skipped: false, digestId: null, digest: null };
    });

    // If digest already exists and is completed, skip generation
    if (existingDigest.skipped) {
      log.info(
        {
          digestId: existingDigest.digestId,
          trackerId,
          runDate,
        },
        "digest_generation_job_skipped"
      );

      return {
        success: true,
        skipped: true,
        digestId: existingDigest.digestId,
        message: "Digest already exists",
      };
    }

    // Step 2: Load tracker configuration
    const tracker = await step.run("load-tracker", async () => {
      log.info(
        {
          trackerId,
        },
        "loading_tracker_configuration"
      );

      const supabase = getSupabaseServerClient();
      const trackerData = await trackerRepo.findById(supabase, trackerId);

      if (!trackerData) {
        const error = new Error(`Tracker not found: ${trackerId}`);
        log.error(error, { trackerId }, "tracker_not_found");
        throw new NonRetriableError(error.message);
      }

      if (!trackerData.is_active) {
        const error = new Error(`Tracker is inactive: ${trackerData.title}`);
        log.warn({ trackerId, trackerTitle: trackerData.title }, "tracker_inactive");
        throw new NonRetriableError(error.message);
      }

      log.info(
        {
          trackerId,
          trackerTitle: trackerData.title,
          settings: trackerData.settings,
        },
        "tracker_loaded"
      );

      return trackerData;
    });

    // Step 3: Generate digest content via AI
    const aiResponse = await step.run("generate-content", async () => {
      log.info(
        {
          trackerId,
          runDate,
        },
        "ai_generation_starting"
      );

      // Extract settings from tracker
      const settings = tracker.settings as {
        topics?: string[];
        locale?: string;
        timeframe?: string;
        maxStories?: number;
      };

      const topics = settings.topics ?? [];
      const locale = settings.locale ?? "en-US";
      const timeframe = (settings.timeframe ?? "today") as "today" | "24h" | "7d";
      const maxStories = settings.maxStories ?? 5;

      if (topics.length === 0) {
        const error = new Error(`Tracker has no topics configured: ${tracker.title}`);
        log.error(error, { trackerId, trackerTitle: tracker.title }, "tracker_missing_topics");
        throw new NonRetriableError(error.message);
      }

      const generateInput: GenerateDigestInput = {
        topics,
        locale: {
          country: locale.split("-")[0]?.toUpperCase() ?? "US",
          region: locale.split("-")[1],
        },
        timeframe,
        maxStories,
        requestId,
      };

      log.info(
        {
          topics,
          locale: generateInput.locale,
          timeframe,
          maxStories,
        },
        "calling_ai_to_generate_digest"
      );

      const digest = await generateDigest(generateInput);

      log.info(
        {
          digestId: digest.id,
          developmentCount: digest.developments.length,
        },
        "ai_generation_completed"
      );

      return digest;
    });

    // Step 4: Save digest to database
    const savedDigest = await step.run("save-digest", async () => {
      log.info(
        {
          trackerId,
          runDate,
        },
        "saving_digest_to_database"
      );

      const saved = await digestRepo.upsert({
        tracker_id: trackerId,
        run_date: runDate,
        status: "completed",
        content: {
          developments: aiResponse.developments,
          summary: aiResponse.summary,
          generatedAt: aiResponse.generatedAt,
          trackerTitle: tracker.title,
          trackerDescription: tracker.description,
        },
        sources: aiResponse.developments.flatMap((development: any) =>
          development.sources.map((source: any) => ({
            url: source.url,
            title: source.title,
            publisher: source.publisher,
          }))
        ),
        token_usage: 0, // TODO: Extract token usage from aiResponse when available
      });

      log.info(
        {
          digestId: saved.id,
          trackerId,
          runDate,
        },
        "digest_saved_successfully"
      );

      return saved;
    });

    log.info(
      {
        digestId: savedDigest.id,
        trackerId,
        runDate,
      },
      "digest_generation_job_completed"
    );

    return {
      success: true,
      skipped: false,
      digestId: savedDigest.id,
      message: "Digest generated and saved successfully",
    };
}

export default inngest.createFunction(
  {
    id: "generate-digest",
    retries: 3, // Retry up to 3 times on failure
  },
  { event: "digest/generate.requested" },
  generateDigestHandler
);
