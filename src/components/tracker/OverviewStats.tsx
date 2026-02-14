import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { TrackersPageData } from "@/app/(app)/trackers/types";

interface OverviewStatsProps {
  data: TrackersPageData;
}

export function OverviewStats({ data }: OverviewStatsProps) {
  const { user_trackers, daily_slots_used, weekly_slots_used, tier_limits } =
    data;

  const isFree = tier_limits.flex_credits_allowance === 0;

  // Calculate percentages for color coding
  const trackerPercentage =
    tier_limits.max_trackers > 0
      ? (user_trackers.length / tier_limits.max_trackers) * 100
      : 0;
  const dailyPercentage =
    tier_limits.daily_automation_slots > 0
      ? (daily_slots_used / tier_limits.daily_automation_slots) * 100
      : 0;
  const weeklyPercentage =
    tier_limits.weekly_automation_slots > 0
      ? (weekly_slots_used / tier_limits.weekly_automation_slots) * 100
      : 0;
  const creditsPercentage =
    tier_limits.flex_credits_allowance > 0
      ? (tier_limits.flex_credits / tier_limits.flex_credits_allowance) * 100
      : 0;

  // Helper to determine color class based on percentage
  const getValueColor = (percentage: number, isAtLimit: boolean) => {
    if (isAtLimit) return "text-destructive";
    if (percentage >= 80) return "text-status-warning";
    return "";
  };

  return (
    <Card>
      <CardContent className="p-0">
        <div className="flex flex-wrap items-center">
          {/* Trackers */}
          <div className="flex min-w-[120px] flex-col gap-1 px-4 py-3">
            <span className="text-xs text-muted-foreground">Trackers</span>
            <span
              className={cn(
                "text-sm font-semibold",
                getValueColor(
                  trackerPercentage,
                  user_trackers.length >= tier_limits.max_trackers
                )
              )}
            >
              {user_trackers.length} / {tier_limits.max_trackers}
            </span>
          </div>

          {/* Daily Slots */}
          <div className="flex min-w-[120px] flex-col gap-1 border-l border-border px-4 py-3 max-sm:border-l-0">
            <span className="text-xs text-muted-foreground">Daily Slots</span>
            <span
              className={cn(
                "text-sm font-semibold",
                getValueColor(
                  dailyPercentage,
                  daily_slots_used >= tier_limits.daily_automation_slots
                )
              )}
            >
              {daily_slots_used} / {tier_limits.daily_automation_slots}
            </span>
          </div>

          {/* Weekly Slots */}
          <div className="flex min-w-[120px] flex-col gap-1 border-l border-border px-4 py-3">
            <span className="text-xs text-muted-foreground">Weekly Slots</span>
            <span
              className={cn(
                "text-sm font-semibold",
                getValueColor(
                  weeklyPercentage,
                  weekly_slots_used >= tier_limits.weekly_automation_slots
                )
              )}
            >
              {weekly_slots_used} / {tier_limits.weekly_automation_slots}
            </span>
          </div>

          {/* Flex Credits */}
          <div className="flex min-w-[120px] flex-col gap-1 border-l border-border px-4 py-3 max-sm:border-l-0">
            <span className="text-xs text-muted-foreground">
              {isFree ? "Credits (lifetime)" : "Credits"}
            </span>
            <span
              className={cn(
                "text-sm font-semibold",
                !isFree &&
                  getValueColor(
                    creditsPercentage,
                    tier_limits.flex_credits <= 0
                  )
              )}
            >
              {isFree
                ? tier_limits.flex_credits
                : `${tier_limits.flex_credits} / ${tier_limits.flex_credits_allowance}`}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
