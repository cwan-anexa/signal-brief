"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CadenceBadge } from "./CadenceBadge";
import { GenerateNowButton } from "./GenerateNowButton";
import { formatScheduledTime } from "@/lib/utils/formatters";
import { formatRelativeTime } from "@/lib/hooks/use-relative-time";
import { getTrackerHealth } from "@/lib/utils/tracker-health";
import type { TrackerStatus } from "@/app/(app)/trackers/types";
import {
  Clock,
  FileText,
  CalendarClock,
  ExternalLink,
  MoreHorizontal,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { generateDigestAction } from "@/app/actions/digest-actions";

interface StatusTrackerCardProps {
  tracker: TrackerStatus;
  variant: "user" | "curated";
  availableCredits?: number;
  onChangeSchedule?: (tracker: TrackerStatus) => void;
  onDelete?: (tracker: TrackerStatus) => void;
  onUnfollow?: (tracker: TrackerStatus) => void;
  onDigestView?: (tracker: TrackerStatus) => void;
  onGenerateComplete?: () => void;
}

export function StatusTrackerCard({
  tracker,
  variant,
  availableCredits = 0,
  onChangeSchedule,
  onDelete,
  onUnfollow,
  onDigestView,
  onGenerateComplete,
}: StatusTrackerCardProps) {
  const hasDigest = !!tracker.last_digest_id;
  const hasUnread = tracker.unread_development_count > 0;
  const isManual = tracker.cadence === "manual";
  const isUserOwned = variant === "user";
  const isManualCustomWatch = isManual && isUserOwned;
  const health = getTrackerHealth(tracker);

  const router = useRouter();
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  const isRegenDisabled =
    isRegenerating ||
    tracker.digestStatus === "processing" ||
    tracker.digestStatus === "pending";

  async function handleRegenerate() {
    setIsRegenerating(true);
    setRegenError(null);
    let skipSpinnerReset = false;
    try {
      const result = await generateDigestAction(tracker.id);
      if (!result.success) {
        if (result.code === "GENERATION_IN_PROGRESS") {
          // Already in progress — trigger re-fetch so digestStatus:"processing"
          // re-mounts the component with the spinner initialized from server state.
          skipSpinnerReset = true;
          if (onGenerateComplete) {
            onGenerateComplete();
          } else {
            router.refresh();
          }
          return;
        }
        throw new Error(result.error ?? "Failed to regenerate brief. Please try again.");
      }
      if (onGenerateComplete) {
        onGenerateComplete();
      } else {
        router.refresh();
      }
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      if (!skipSpinnerReset) {
        setIsRegenerating(false);
      }
    }
  }

  // Health status dot color
  const statusColor = {
    healthy: "bg-status-healthy",
    stale: "bg-status-warning",
    pending: "bg-gray-400",
  }[health];

  const statusLabel = {
    healthy: "Status: healthy",
    stale: "Status: stale",
    pending: "Status: pending",
  }[health];

  return (
    <Card className="transition-shadow duration-150 hover:shadow-md motion-reduce:transition-none" data-tracker-id={tracker.id} data-testid="tracker-card">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-1">
            {/* Title row with status dot and unread badge */}
            <div className="flex items-center gap-2">
              <span
                className={cn("h-2.5 w-2.5 rounded-full", statusColor)}
                role="status"
                aria-label={statusLabel}
              />
              <CardTitle className="truncate text-base">
                {tracker.title}
              </CardTitle>
              {hasUnread && (
                <Badge variant="default" className="shrink-0" aria-label={`${tracker.unread_development_count} new signals`} data-testid="tracker-card-new-signals-badge">
                  {tracker.unread_development_count} new
                </Badge>
              )}
            </div>

            {/* Description */}
            {tracker.description && (
              <CardDescription className="line-clamp-1">
                {tracker.description}
              </CardDescription>
            )}
          </div>

          {/* Right side: CadenceBadge and DropdownMenu */}
          <div className="flex items-start gap-2">
            <CadenceBadge
              cadence={variant === "curated" ? "curated" : tracker.cadence}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Watch actions" className="focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {variant === "user" ? (
                  <>
                    <DropdownMenuItem asChild>
                      <a href={`/watch/${tracker.id}/edit`}>
                        Edit Watch
                      </a>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete?.(tracker)}
                    >
                      Delete Watch
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onUnfollow?.(tracker)}
                  >
                    Unfollow
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {hasDigest ? (
          <div className="grid grid-cols-2 gap-2">
            {/* Row 1 Left: Last updated */}
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="size-3.5 text-muted-foreground" />
              <span>
                Updated {formatRelativeTime(tracker.last_digest_generated_at)}
              </span>
            </div>

            {/* Row 1 Right: Development count */}
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <FileText className="size-3.5 text-muted-foreground" />
              <span>{tracker.unread_development_count} signals</span>
            </div>

            {/* Row 2 Left: Next scheduled or cadence fallback */}
            {!isManual && (tracker.next_scheduled_at ? (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarClock className="size-3.5 text-muted-foreground" />
                <span>Next: {formatScheduledTime(tracker.next_scheduled_at)}</span>
              </div>
            ) : variant === "curated" ? (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarClock className="size-3.5 text-muted-foreground" />
                <span>Updated {tracker.cadence === "curated" ? "regularly" : tracker.cadence}</span>
              </div>
            ) : null)}

            {/* Row 2 Right: Source count */}
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <ExternalLink className="size-3.5 text-muted-foreground" />
              <span>{tracker.last_digest_source_count} sources</span>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed bg-muted/30 p-3 text-center">
            <p className="text-sm text-muted-foreground">Awaiting first brief</p>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex gap-2">
        {/* Regenerate icon button — manual custom watches with an existing brief */}
        {hasDigest && isManualCustomWatch && (
          <Button
            variant="ghost"
            size="icon"
            title="Regenerate brief"
            aria-label="Regenerate brief"
            disabled={isRegenDisabled}
            onClick={handleRegenerate}
            data-testid="regenerate-brief-button"
          >
            <RefreshCw className={cn("h-4 w-4", isRegenerating && "animate-spin")} />
          </Button>
        )}

        {/* View Brief / Generate Now button */}
        {hasDigest ? (
          <Link
            href={`/digest/${tracker.last_digest_id}`}
            className="flex-1"
            onClick={() => onDigestView?.(tracker)}
          >
            <Button
              variant="outline"
              className={cn(
                "w-full",
                hasUnread && "border-primary text-primary hover:bg-primary/10"
              )}
              data-testid={hasUnread ? "view-new-updates-button" : "view-brief-button"}
            >
              {hasUnread ? "View New Updates" : "View Brief"}
            </Button>
          </Link>
        ) : isManual ? (
          <GenerateNowButton
            trackerId={tracker.id}
            availableCredits={availableCredits}
            digestStatus={tracker.digestStatus}
            className="flex-1"
            onGenerateComplete={onGenerateComplete}
          />
        ) : null}

        {/* Regen error display */}
        {regenError && (
          <p className="text-sm text-destructive" role="alert">
            {regenError}
          </p>
        )}
      </CardFooter>
    </Card>
  );
}
