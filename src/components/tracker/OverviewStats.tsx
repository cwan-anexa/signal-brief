import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { TrackersPageData } from "@/app/(app)/trackers/types";

interface OverviewStatsProps {
  data: TrackersPageData;
}

interface StatCardProps {
  label: string;
  current: number;
  max: number;
  unit?: string;
  showProgress?: boolean;
}

function StatCard({ label, current, max, unit = "", showProgress = true }: StatCardProps) {
  const percentage = max > 0 ? (current / max) * 100 : 0;
  const isNearLimit = percentage >= 80;
  const isAtLimit = current >= max;

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium text-muted-foreground">
            {label}
          </span>
          <span
            className={cn(
              "text-2xl font-bold",
              isAtLimit
                ? "text-destructive"
                : isNearLimit
                  ? "text-orange-500"
                  : "text-foreground"
            )}
          >
            {current}
            <span className="text-base font-normal text-muted-foreground">
              {" "}
              / {max}
              {unit}
            </span>
          </span>
        </div>

        {showProgress && (
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={cn(
                "h-full transition-all duration-300",
                isAtLimit
                  ? "bg-destructive"
                  : isNearLimit
                    ? "bg-orange-500"
                    : "bg-primary"
              )}
              style={{ width: `${Math.min(percentage, 100)}%` }}
              role="progressbar"
              aria-valuenow={current}
              aria-valuemin={0}
              aria-valuemax={max}
              aria-label={`${label}: ${current} of ${max} used`}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function OverviewStats({ data }: OverviewStatsProps) {
  const { user_trackers, daily_slots_used, weekly_slots_used, tier_limits } =
    data;

  const isFree = tier_limits.flex_credits_allowance === 0;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Tracker Limits */}
      <StatCard
        label="Custom Trackers"
        current={user_trackers.length}
        max={tier_limits.max_trackers}
      />

      {/* Daily Automation Slots */}
      <StatCard
        label="Daily Automation"
        current={daily_slots_used}
        max={tier_limits.daily_automation_slots}
        unit=" slots"
      />

      {/* Weekly Automation Slots */}
      <StatCard
        label="Weekly Automation"
        current={weekly_slots_used}
        max={tier_limits.weekly_automation_slots}
        unit=" slots"
      />

      {/* Flex Credits */}
      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Flex Credits
            </span>
            <div className="flex flex-col items-end">
              <span
                className={cn(
                  "text-2xl font-bold",
                  tier_limits.flex_credits <= 5
                    ? "text-destructive"
                    : tier_limits.flex_credits <= 20
                      ? "text-orange-500"
                      : "text-foreground"
                )}
              >
                {tier_limits.flex_credits}
              </span>
              <span className="text-xs text-muted-foreground">
                {isFree ? "lifetime" : `of ${tier_limits.flex_credits_allowance}/mo`}
              </span>
            </div>
          </div>

          {!isFree && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  tier_limits.flex_credits <= 5
                    ? "bg-destructive"
                    : tier_limits.flex_credits <= 20
                      ? "bg-orange-500"
                      : "bg-primary"
                )}
                style={{
                  width: `${Math.min(
                    (tier_limits.flex_credits /
                      tier_limits.flex_credits_allowance) *
                      100,
                    100
                  )}%`,
                }}
                role="progressbar"
                aria-valuenow={tier_limits.flex_credits}
                aria-valuemin={0}
                aria-valuemax={tier_limits.flex_credits_allowance}
                aria-label={`Flex Credits: ${tier_limits.flex_credits} of ${tier_limits.flex_credits_allowance} remaining`}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
