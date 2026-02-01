/**
 * Inngest Function: Daily Cron Job
 *
 * Triggered by: cron schedule (6 AM daily, Vancouver time)
 *
 * Key Concepts:
 * - Cron scheduling: Uses Inngest's cron trigger
 * - Fan-out pattern: Sends individual events for each tracker
 * - Empty list handling: Gracefully returns when no trackers exist
 * - Idempotent: Safe to run multiple times
 *
 * Flow:
 * 1. get-active-trackers: Query DB for all active trackers
 * 2. Handle empty list: Return early if no trackers
 * 3. trigger-generations: Fan out digest/generate.requested events
 *
 * @see https://www.inngest.com/docs/guides/scheduled-functions
 */

import { inngest } from "@/inngest/client";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { createLogger } from "@/lib/logging/logger";

export async function dailyCronHandler({ step }: { step: any }) {
    const requestId = `daily-cron-${new Date().toISOString()}`;

    const log = createLogger({
      requestId,
      method: "INNGEST",
      path: "daily-cron",
    });

    log.info(
      {
        function: "daily-cron",
        scheduledTime: new Date().toISOString(),
      },
      "daily_cron_job_started"
    );

    // Step 1: Fetch all active trackers
    const activeTrackers = await step.run("get-active-trackers", async () => {
      log.info({}, "fetching_active_trackers");

      const trackers = await trackerRepo.findActive();

      log.info(
        {
          trackersCount: trackers.length,
        },
        "active_trackers_fetched"
      );

      return trackers;
    });

    // Step 2: Handle empty list
    if (activeTrackers.length === 0) {
      log.info({}, "no_active_trackers_found_exiting");

      return {
        success: true,
        triggered: 0,
        message: "No active trackers found",
      };
    }

    // Step 3: Fan out digest generation events
    const runDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD format

    await step.sendEvent("trigger-generations",
      activeTrackers.map((tracker: any) => ({
        name: "digest/generate.requested",
        data: {
          trackerId: tracker.id,
          runDate,
        },
      }))
    );

    log.info(
      {
        trackersCount: activeTrackers.length,
        runDate,
      },
      "digest_generation_events_triggered"
    );

    return {
      success: true,
      triggered: activeTrackers.length,
      runDate,
      message: `Triggered digest generation for ${activeTrackers.length} tracker(s)`,
    };
}

export default inngest.createFunction(
  {
    id: "daily-cron",
  },
  { cron: "TZ=America/Vancouver 0 6 * * *" },
  dailyCronHandler
);
