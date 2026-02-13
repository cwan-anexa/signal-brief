/**
 * Utility functions for formatting data in the UI
 */

/**
 * Format the next scheduled time for a tracker
 * Examples:
 * - "Today at 6:00 AM"
 * - "Tomorrow at 6:00 AM"
 * - "Monday at 6:00 AM"
 * - "Feb 15 at 6:00 AM"
 */
export function formatScheduledTime(isoTimestamp: string | null): string {
  if (!isoTimestamp) {
    return "Not scheduled";
  }

  const scheduledDate = new Date(isoTimestamp);
  const now = new Date();

  // Reset time to midnight for day comparison
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const scheduledMidnight = new Date(
    scheduledDate.getFullYear(),
    scheduledDate.getMonth(),
    scheduledDate.getDate()
  );

  const diffMs = scheduledMidnight.getTime() - todayMidnight.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  // Format time (e.g., "6:00 AM")
  const timeStr = scheduledDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  // Today
  if (diffDays === 0) {
    return `Today at ${timeStr}`;
  }

  // Tomorrow
  if (diffDays === 1) {
    return `Tomorrow at ${timeStr}`;
  }

  // Within next 6 days - show day name
  if (diffDays > 1 && diffDays <= 6) {
    const dayName = scheduledDate.toLocaleDateString("en-US", {
      weekday: "long",
    });
    return `${dayName} at ${timeStr}`;
  }

  // Beyond 6 days - show abbreviated date
  const dateStr = scheduledDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  return `${dateStr} at ${timeStr}`;
}

/**
 * Format follower count with k/M suffix
 * Examples:
 * - 123 → "123"
 * - 1234 → "1.2k"
 * - 12345 → "12k"
 * - 1234567 → "1.2M"
 */
export function formatFollowerCount(count: number): string {
  if (count < 1000) {
    return count.toString();
  }

  if (count < 10000) {
    return `${(count / 1000).toFixed(1)}k`;
  }

  if (count < 1000000) {
    return `${Math.floor(count / 1000)}k`;
  }

  return `${(count / 1000000).toFixed(1)}M`;
}
