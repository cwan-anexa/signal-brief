import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface WatchesHeaderProps {
  userTrackersCount: number;
  dailyAutomationCount: number;
  weeklyAutomationCount: number;
  flexCreditsRemaining: number;
  tierLimits: {
    max_briefs: number;
    daily_automation_slots: number;
    weekly_automation_slots: number;
    flex_credits: number;
    flex_credits_allowance: number;
  };
  subscriptionTier: string;
}

export function WatchesHeader({
  userTrackersCount,
  dailyAutomationCount,
  weeklyAutomationCount,
  flexCreditsRemaining,
  tierLimits,
  subscriptionTier,
}: WatchesHeaderProps) {
  // Escalation thresholds
  const NEAR_LIMIT_RATIO = 0.8;
  const LOW_CREDITS_THRESHOLD = 10;

  const isNearLimit = (used: number, max: number) =>
    max > 0 && used / max >= NEAR_LIMIT_RATIO;
  const isAtLimit = (used: number, max: number) => used >= max;
  const isLowCredits = (remaining: number) => remaining < LOW_CREDITS_THRESHOLD;

  // Calculate escalation states
  const watchesNearLimit = isNearLimit(
    userTrackersCount,
    tierLimits.max_briefs,
  );
  const watchesAtLimit = isAtLimit(userTrackersCount, tierLimits.max_briefs);
  const dailyNearLimit = isNearLimit(
    dailyAutomationCount,
    tierLimits.daily_automation_slots,
  );
  const dailyAtLimit = isAtLimit(
    dailyAutomationCount,
    tierLimits.daily_automation_slots,
  );
  const weeklyNearLimit = isNearLimit(
    weeklyAutomationCount,
    tierLimits.weekly_automation_slots,
  );
  const weeklyAtLimit = isAtLimit(
    weeklyAutomationCount,
    tierLimits.weekly_automation_slots,
  );
  const creditsLow = isLowCredits(flexCreditsRemaining);

  // Show upgrade button if any limit is reached or credits are low
  const showUpgrade =
    watchesAtLimit || dailyAtLimit || weeklyAtLimit || creditsLow;

  // Format stats text
  const watchesText = watchesNearLimit
    ? `${userTrackersCount} of ${tierLimits.max_briefs} briefs`
    : `${userTrackersCount} active`;

  const dailyText = dailyNearLimit
    ? `${dailyAutomationCount} of ${tierLimits.daily_automation_slots} daily`
    : dailyAutomationCount > 0
      ? `${dailyAutomationCount} daily`
      : null;

  const weeklyText = weeklyNearLimit
    ? `${weeklyAutomationCount} of ${tierLimits.weekly_automation_slots} weekly`
    : weeklyAutomationCount > 0
      ? `${weeklyAutomationCount} weekly`
      : null;

  const creditsText = creditsLow
    ? `${flexCreditsRemaining} credits left`
    : `${flexCreditsRemaining} credits`;

  // Build stats array
  const stats = [watchesText, dailyText, weeklyText].filter(Boolean);

  return (
    <div className="flex flex-col gap-3" data-testid="watches-header-loaded">
      {/* Title and stats line */}
      <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">My Briefs</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Monitors your topics and delivers structured briefs on schedule.
          </p>
        </div>

        {/* Desktop: stats inline on right */}
        <div
          className="hidden md:flex md:flex-col md:items-end md:gap-1 md:mt-1"
          data-testid="watches-stats"
        >
          <div className="text-sm text-foreground whitespace-nowrap">
            {stats.join(" · ")}
          </div>
          <div
            className={cn(
              "text-sm whitespace-nowrap flex items-center gap-1.5",
              creditsLow ? "text-amber-600" : "text-foreground",
            )}
          >
            {creditsLow && (
              <AlertTriangle
                className="size-4"
                aria-label="Warning: low credits"
              />
            )}
            {creditsText}
          </div>
        </div>
      </div>

      {/* Mobile: stats wrap below subtitle */}
      <div className="flex flex-col gap-1.5 md:hidden">
        <div className="text-sm text-foreground">{stats.join(" · ")}</div>
        <div
          className={cn(
            "text-sm flex items-center gap-1.5",
            creditsLow ? "text-amber-600" : "text-foreground",
          )}
        >
          {creditsLow && (
            <AlertTriangle
              className="size-4"
              aria-label="Warning: low credits"
            />
          )}
          {creditsText}
        </div>
      </div>

      {/* Contextual upgrade button */}
      {showUpgrade && subscriptionTier !== "pro" && (
        <div className="flex justify-end">
          <Button asChild size="sm" variant="outline">
            <Link href="/pricing?returnUrl=/briefs">Upgrade</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
