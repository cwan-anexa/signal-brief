import * as React from "react";
import Link from "next/link";
import { Check, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routing";

interface WatchesHeaderV3Props {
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
  watchesWithNewSignals: Array<{
    id: string;
    title: string;
    digestId: string | null;
  }>;
}

export function WatchesHeaderV3({
  userTrackersCount,
  dailyAutomationCount,
  weeklyAutomationCount,
  flexCreditsRemaining,
  tierLimits,
  subscriptionTier,
  watchesWithNewSignals,
}: WatchesHeaderV3Props) {
  // Escalation thresholds
  const NEAR_LIMIT_RATIO = 0.8;
  const LOW_CREDITS_THRESHOLD = 10;

  const isNearLimit = (used: number, max: number) =>
    max > 0 && used / max >= NEAR_LIMIT_RATIO;
  const isAtLimit = (used: number, max: number) => used >= max;

  // Calculate escalation states
  const watchesNearLimit = isNearLimit(
    userTrackersCount,
    tierLimits.max_briefs,
  );
  const watchesAtLimit = isAtLimit(userTrackersCount, tierLimits.max_briefs);
  const creditsLow = flexCreditsRemaining < LOW_CREDITS_THRESHOLD;

  // Show upgrade button if at limit
  const showUpgrade = watchesAtLimit || creditsLow;

  // Build automation cadence text
  const cadenceParts = [];
  if (dailyAutomationCount > 0) {
    cadenceParts.push(
      `${dailyAutomationCount} daily brief${dailyAutomationCount === 1 ? "" : "s"}`,
    );
  }
  if (weeklyAutomationCount > 0) {
    cadenceParts.push(`${weeklyAutomationCount} weekly`);
  }

  // Build status line content
  const hasNewSignals = watchesWithNewSignals.length > 0;
  const statusLineContent = hasNewSignals ? (
    <>
      {/* New signals state */}
      <span className="text-sm text-muted-foreground">
        {watchesWithNewSignals.length} new signal
        {watchesWithNewSignals.length === 1 ? "" : "s"} —{" "}
        {watchesWithNewSignals.slice(0, 3).map((watch, index, arr) => (
          <span key={watch.id}>
            {watch.digestId ? (
              <Link
                href={routes.digest(watch.digestId)}
                className="text-primary hover:underline"
              >
                {watch.title}
              </Link>
            ) : (
              <span className="text-primary">{watch.title}</span>
            )}
            {index < arr.length - 1 && ", "}
          </span>
        ))}
        {watchesWithNewSignals.length > 3 && (
          <span> + {watchesWithNewSignals.length - 3} more</span>
        )}
      </span>
    </>
  ) : cadenceParts.length > 0 ? (
    <>
      {/* Healthy state with automation */}
      <Check className="size-3.5 text-status-healthy shrink-0" />
      <span className="text-sm text-muted-foreground">
        {cadenceParts.join(" · ")}
      </span>
    </>
  ) : null;

  // Build escalation suffix
  const escalationParts: React.ReactNode[] = [];
  if (watchesNearLimit) {
    escalationParts.push(
      <span key="watches" className="text-sm text-muted-foreground">
        {userTrackersCount} of {tierLimits.max_briefs} briefs
      </span>,
    );
  }
  if (creditsLow) {
    escalationParts.push(
      <span
        key="credits"
        className="flex items-center gap-1 text-sm text-amber-600"
      >
        <AlertTriangle className="size-3.5" />
        {flexCreditsRemaining} credit{flexCreditsRemaining === 1 ? "" : "s"}{" "}
        left
      </span>,
    );
  }

  return (
    <div className="flex flex-col gap-1" data-testid="watches-header-loaded">
      {/* Title row with Create Watch button */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Briefs
        </h1>
        <Button asChild variant="default" size="sm">
          <Link href={routes.watchCreate()}>Create Brief</Link>
        </Button>
      </div>

      {/* Dynamic status line */}
      <div
        className="flex items-center gap-1.5 flex-wrap"
        role="status"
        aria-live="polite"
      >
        {statusLineContent}
        {escalationParts.length > 0 && (
          <>
            {(statusLineContent || cadenceParts.length > 0) && (
              <span className="text-sm text-muted-foreground">·</span>
            )}
            {escalationParts.map((part, index) => (
              <React.Fragment key={index}>
                {index > 0 && (
                  <span className="text-sm text-muted-foreground"> · </span>
                )}
                {part}
              </React.Fragment>
            ))}
          </>
        )}
        {showUpgrade && subscriptionTier !== "pro" && (
          <>
            <span className="text-sm text-muted-foreground">·</span>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-6 px-2 text-xs"
            >
              <Link href={routes.pricing()}>Upgrade</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
