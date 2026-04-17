import type { BriefStatus } from "@/app/(app)/briefs/types";

export type BriefHealth = "healthy" | "stale" | "pending";

export function getBriefHealth(brief: BriefStatus): BriefHealth {
  if (!brief.last_brief_delivery_generated_at) return "pending";

  const lastGenerated = new Date(
    brief.last_brief_delivery_generated_at,
  ).getTime();
  const now = Date.now();
  const hoursSinceLastDelivery = (now - lastGenerated) / (1000 * 60 * 60);

  // Manual briefs are never "stale" — user controls timing
  if (brief.cadence === "manual") return "healthy";

  // Daily/curated: stale after 36 hours
  if (
    (brief.cadence === "daily" || brief.cadence === "curated") &&
    hoursSinceLastDelivery > 36
  )
    return "stale";

  // Weekly: stale after 10 days (240 hours)
  if (brief.cadence === "weekly" && hoursSinceLastDelivery > 240)
    return "stale";

  return "healthy";
}
