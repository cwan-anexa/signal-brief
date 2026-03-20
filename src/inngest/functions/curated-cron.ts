/**
 * Inngest Function: Curated Trackers Weekly Generation
 *
 * Triggered by: cron schedule (Sunday at midnight UTC)
 *
 * Key Concepts:
 * - Cron scheduling: Uses Inngest's cron trigger
 * - Curated trackers: System-managed trackers for all users
 * - Fan-out pattern: Sends individual events for each tracker
 * - Empty list handling: Gracefully returns when no trackers exist
 * - Idempotent: Safe to run multiple times
 *
 * Flow:
 * 1. get-curated-trackers: Query DB for all active curated trackers
 * 2. Handle empty list: Return early if no trackers
 * 3. trigger-generations: Fan out brief/generate.requested events
 *
 * @see https://www.inngest.com/docs/guides/scheduled-functions
 */

import { inngest } from "@/inngest/client";
import { type GetFunctionInput } from "inngest";
import { getSupabaseServerClient } from "@/lib/db/client";
import { createLogger } from "@/lib/logging/logger";
import { captureException } from "@/lib/monitoring/sentry";

export async function curatedCronHandler({
  step,
}: GetFunctionInput<typeof inngest>) {
  const requestId = `curated-cron-${new Date().toISOString()}`;

  const log = createLogger({
    requestId,
    method: "INNGEST",
    path: "curated-cron",
  });

  log.info(
    {
      function: "curated-trackers-weekly-generation",
      scheduledTime: new Date().toISOString(),
    },
    "curated_cron_job_started",
  );

  // Step 1: Fetch all curated trackers with weekly cadence
  const curatedTrackers = await step.run("get-curated-trackers", async () => {
    log.info({}, "fetching_curated_trackers");

    const supabase = getSupabaseServerClient();

    const { data: trackers, error } = await supabase
      .from("briefs")
      .select("*")
      .eq("is_curated", true)
      .eq("generation_cadence", "weekly")
      .eq("is_active", true);

    if (error) {
      log.error(
        error,
        {
          error: error.message,
        },
        "failed_to_fetch_curated_trackers",
      );
      captureException(error, {
        context: "curated-cron",
        step: "get-curated-trackers",
      });
      throw error;
    }

    log.info(
      {
        trackersCount: trackers?.length ?? 0,
      },
      "curated_trackers_fetched",
    );

    return trackers ?? [];
  });

  // Step 2: Handle empty list
  if (curatedTrackers.length === 0) {
    log.info({}, "no_curated_trackers_found_exiting");

    return {
      success: true,
      triggered: 0,
      message: "No curated trackers found",
    };
  }

  // Step 3: Fan out digest generation events
  const runDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD format

  await step.sendEvent(
    "trigger-generations",
    (curatedTrackers as { id: string }[]).map((tracker) => ({
      name: "brief/generate.requested",
      data: {
        briefConfigId: tracker.id,
        runDate,
      },
    })),
  );

  log.info(
    {
      trackersCount: curatedTrackers.length,
      runDate,
    },
    "brief_generation_events_triggered",
  );

  return {
    success: true,
    triggered: curatedTrackers.length,
    runDate,
    message: `Triggered brief generation for ${curatedTrackers.length} curated brief config(s)`,
  };
}

export default inngest.createFunction(
  {
    id: "curated-trackers-weekly-generation",
  },
  { cron: "0 0 * * 0" }, // Sunday at midnight UTC
  curatedCronHandler,
);
