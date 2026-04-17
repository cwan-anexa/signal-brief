/**
 * Inngest Function: Weekly Cron Job
 *
 * Triggered by: cron schedule (Sunday at midnight, Vancouver time)
 *
 * Key Concepts:
 * - Cron scheduling: Uses Inngest's cron trigger
 * - Automation slots: Only generates for trackers assigned to weekly slots
 * - Fan-out pattern: Sends individual events for each tracker
 * - Empty list handling: Gracefully returns when no trackers exist
 * - Idempotent: Safe to run multiple times
 *
 * Flow:
 * 1. get-weekly-slots: Query DB for all active weekly automation slots
 * 2. Handle empty list: Return early if no slots
 * 3. trigger-generations: Fan out brief/generate.requested events
 *
 * @see https://www.inngest.com/docs/guides/scheduled-functions
 */

import { inngest } from "@/inngest/client";
import { type GetFunctionInput } from "inngest";
import { getSupabaseServerClient } from "@/lib/db/client";
import { createLogger } from "@/lib/logging/logger";
import { captureException } from "@/lib/monitoring/sentry";

export async function weeklyCronHandler({
  step,
}: GetFunctionInput<typeof inngest>) {
  const requestId = `weekly-cron-${new Date().toISOString()}`;

  const log = createLogger({
    requestId,
    method: "INNGEST",
    path: "weekly-cron",
  });

  log.info(
    {
      function: "weekly-cron",
      scheduledTime: new Date().toISOString(),
    },
    "weekly_cron_job_started",
  );

  // Step 1: Fetch all active weekly slots with their trackers
  const weeklySlots = await step.run("get-weekly-slots", async () => {
    log.info({}, "fetching_weekly_automation_slots");

    const supabase = getSupabaseServerClient();

    const { data: slots, error } = await supabase
      .from("automation_slots")
      .select("brief_id, briefs(*)")
      .eq("slot_type", "weekly")
      .eq("is_active", true);

    if (error) {
      log.error(
        error,
        {
          error: error.message,
        },
        "failed_to_fetch_weekly_slots",
      );
      captureException(error, {
        context: "weekly-cron",
        step: "get-weekly-slots",
      });
      throw error;
    }

    log.info(
      {
        slotsCount: slots?.length ?? 0,
      },
      "weekly_slots_fetched",
    );

    return slots ?? [];
  });

  // Step 2: Handle empty list
  if (weeklySlots.length === 0) {
    log.info({}, "no_weekly_slots_found_exiting");

    return {
      success: true,
      triggered: 0,
      message: "No weekly automation slots found",
    };
  }

  // Step 3: Fan out digest generation events
  const runDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD format

  // Filter out any slots with null or inactive trackers
  type SlotWithBrief = { briefs: { id: string; is_active: boolean } | null };
  const validSlots = (weeklySlots as SlotWithBrief[]).filter(
    (slot) => slot.briefs && slot.briefs.is_active,
  );

  if (validSlots.length === 0) {
    log.info({}, "no_active_trackers_in_weekly_slots_exiting");

    return {
      success: true,
      triggered: 0,
      message: "No active brief configs in weekly slots",
    };
  }

  await step.sendEvent(
    "trigger-generations",
    validSlots.map((slot) => ({
      name: "brief/generate.requested",
      data: {
        briefConfigId: slot.briefs!.id,
        runDate,
      },
    })),
  );

  log.info(
    {
      trackersCount: validSlots.length,
      runDate,
    },
    "brief_generation_events_triggered",
  );

  return {
    success: true,
    triggered: validSlots.length,
    runDate,
    message: `Triggered brief generation for ${validSlots.length} brief config(s) in weekly slots`,
  };
}

export default inngest.createFunction(
  {
    id: "weekly-cron",
  },
  { cron: "TZ=America/Vancouver 0 0 * * 0" }, // Sunday at midnight
  weeklyCronHandler,
);
