/**
 * Inngest Function: Daily Cron Job
 *
 * Triggered by: cron schedule (6 AM daily, Vancouver time)
 *
 * Key Concepts:
 * - Cron scheduling: Uses Inngest's cron trigger
 * - Automation slots: Only generates for trackers assigned to daily slots
 * - Fan-out pattern: Sends individual events for each tracker
 * - Empty list handling: Gracefully returns when no trackers exist
 * - Idempotent: Safe to run multiple times
 *
 * Flow:
 * 1. get-daily-slots: Query DB for all active daily automation slots
 * 2. Handle empty list: Return early if no slots
 * 3. trigger-generations: Fan out digest/generate.requested events
 *
 * @see https://www.inngest.com/docs/guides/scheduled-functions
 */

import { inngest } from "@/inngest/client";
import { getSupabaseServerClient } from "@/lib/db/client";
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

    // Step 1: Fetch all active daily slots with their trackers
    const dailySlots = await step.run("get-daily-slots", async () => {
      log.info({}, "fetching_daily_automation_slots");

      const supabase = getSupabaseServerClient();

      const { data: slots, error } = await supabase
        .from("automation_slots")
        .select("tracker_id, trackers(*)")
        .eq("slot_type", "daily")
        .eq("is_active", true);

      if (error) {
        log.error(
          error,
          {
            error: error.message,
          },
          "failed_to_fetch_daily_slots"
        );
        throw error;
      }

      log.info(
        {
          slotsCount: slots?.length ?? 0,
        },
        "daily_slots_fetched"
      );

      return slots ?? [];
    });

    // Step 2: Handle empty list
    if (dailySlots.length === 0) {
      log.info({}, "no_daily_slots_found_exiting");

      return {
        success: true,
        triggered: 0,
        message: "No daily automation slots found",
      };
    }

    // Step 3: Fan out digest generation events
    const runDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD format

    // Filter out any slots with null or inactive trackers
    const validSlots = dailySlots.filter(
      (slot: any) => slot.trackers && slot.trackers.is_active
    );

    if (validSlots.length === 0) {
      log.info({}, "no_active_trackers_in_daily_slots_exiting");

      return {
        success: true,
        triggered: 0,
        message: "No active trackers in daily slots",
      };
    }

    await step.sendEvent("trigger-generations",
      validSlots.map((slot: any) => ({
        name: "digest/generate.requested",
        data: {
          trackerId: slot.trackers.id,
          runDate,
        },
      }))
    );

    log.info(
      {
        trackersCount: validSlots.length,
        runDate,
      },
      "digest_generation_events_triggered"
    );

    return {
      success: true,
      triggered: validSlots.length,
      runDate,
      message: `Triggered digest generation for ${validSlots.length} tracker(s) in daily slots`,
    };
}

export default inngest.createFunction(
  {
    id: "daily-cron",
  },
  { cron: "TZ=America/Vancouver 0 6 * * *" },
  dailyCronHandler
);
