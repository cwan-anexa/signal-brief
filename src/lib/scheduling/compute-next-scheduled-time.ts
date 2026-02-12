/**
 * Computes the next scheduled time for a tracker based on its cadence
 *
 * @param cadence - The automation cadence: 'daily', 'weekly', or 'manual'
 * @param referenceTime - Optional reference time (defaults to now, used for testing)
 * @returns ISO timestamp of next scheduled time, or null for manual trackers
 *
 * Schedule Details:
 * - Daily: Every day at 6 AM PST (14:00 UTC)
 * - Weekly: Every Monday at 6 AM PST (14:00 UTC)
 * - Manual: Returns null (no automatic scheduling)
 */
export function computeNextScheduledTime(
  cadence: "daily" | "weekly" | "manual",
  referenceTime?: Date
): string | null {
  if (cadence === "manual") {
    return null;
  }

  const now = referenceTime ? new Date(referenceTime) : new Date();

  // 6 AM PST = 14:00 UTC
  const SCHEDULED_HOUR_UTC = 14;
  const SCHEDULED_MINUTE = 0;

  if (cadence === "daily") {
    // Calculate next occurrence of 14:00 UTC
    const nextRun = new Date(now);
    nextRun.setUTCHours(SCHEDULED_HOUR_UTC, SCHEDULED_MINUTE, 0, 0);

    // If today's 14:00 UTC has passed, schedule for tomorrow
    if (nextRun <= now) {
      nextRun.setUTCDate(nextRun.getUTCDate() + 1);
    }

    return nextRun.toISOString();
  }

  if (cadence === "weekly") {
    // Calculate next Monday at 14:00 UTC
    const nextRun = new Date(now);
    nextRun.setUTCHours(SCHEDULED_HOUR_UTC, SCHEDULED_MINUTE, 0, 0);

    // Get current day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
    const currentDay = nextRun.getUTCDay();

    // Calculate days until next Monday
    let daysUntilMonday: number;
    if (currentDay === 0) {
      // Sunday: 1 day until Monday
      daysUntilMonday = 1;
    } else if (currentDay === 1) {
      // Monday: check if 14:00 UTC has passed
      if (nextRun <= now) {
        // Today's run time has passed, schedule for next Monday
        daysUntilMonday = 7;
      } else {
        // Today's run time hasn't passed yet, schedule for today
        daysUntilMonday = 0;
      }
    } else {
      // Tuesday-Saturday: calculate days until next Monday
      daysUntilMonday = 8 - currentDay;
    }

    nextRun.setUTCDate(nextRun.getUTCDate() + daysUntilMonday);

    return nextRun.toISOString();
  }

  // Should never reach here with TypeScript strict mode
  return null;
}
