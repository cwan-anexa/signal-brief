import type { TrackerStatus } from "@/app/(app)/trackers/types";

export type TrackerHealth = "healthy" | "stale" | "pending";

export function getTrackerHealth(tracker: TrackerStatus): TrackerHealth {
  if (!tracker.last_digest_generated_at) return "pending";

  const lastGenerated = new Date(tracker.last_digest_generated_at).getTime();
  const now = Date.now();
  const hoursSinceLastDigest = (now - lastGenerated) / (1000 * 60 * 60);

  // Manual trackers are never "stale" — user controls timing
  if (tracker.cadence === "manual") return "healthy";

  // Daily/curated: stale after 36 hours
  if ((tracker.cadence === "daily" || tracker.cadence === "curated") && hoursSinceLastDigest > 36) return "stale";

  // Weekly: stale after 10 days (240 hours)
  if (tracker.cadence === "weekly" && hoursSinceLastDigest > 240) return "stale";

  return "healthy";
}
