"use client";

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
import { CadenceBadge } from "@/components/brief-config/CadenceBadge";
import { GenerateNowButton } from "@/components/brief-config/GenerateNowButton";
import { formatScheduledTime } from "@/lib/utils/formatters";
import { formatRelativeTime } from "@/lib/hooks/use-relative-time";
import { getBriefHealth } from "@/lib/utils/brief-config-health";
import type { BriefStatus } from "@/app/(app)/briefs/types";
import { Clock, FileText, CalendarClock, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface BriefConfigCardV3Props {
  tracker: BriefStatus;
  variant: "user" | "curated";
  availableCredits?: number;
  onChangeSchedule?: (tracker: BriefStatus) => void;
  onDelete?: (tracker: BriefStatus) => void;
  onUnfollow?: (tracker: BriefStatus) => void;
  onDigestView?: (tracker: BriefStatus) => void;
  onGenerateComplete?: () => void;
}

export function BriefConfigCardV3({
  tracker,
  variant,
  availableCredits = 0,
  onChangeSchedule,
  onDelete,
  onUnfollow,
  onDigestView,
  onGenerateComplete,
}: BriefConfigCardV3Props) {
  const hasDigest = !!tracker.last_brief_delivery_id;
  const hasUnread = tracker.unread_signal_count > 0;
  const isManual = tracker.cadence === "manual";
  const health = getBriefHealth(tracker);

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
    <Card
      className={cn(
        "transition-shadow duration-150 hover:shadow-md motion-reduce:transition-none",
        hasUnread && "bg-highlight/5",
        hasDigest && "cursor-pointer",
      )}
      data-tracker-id={tracker.id}
      onClick={hasDigest ? () => onDigestView?.(tracker) : undefined}
    >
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
                <Badge
                  variant="default"
                  className="shrink-0"
                  aria-label={`${tracker.unread_signal_count} new signals`}
                >
                  {tracker.unread_signal_count} new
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
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Brief actions"
                  className="focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                onClick={(e) => e.stopPropagation()}
              >
                {variant === "user" ? (
                  <>
                    <DropdownMenuItem asChild>
                      <a href={`/watch/${tracker.id}/edit`}>Edit Brief</a>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete?.(tracker)}
                    >
                      Delete Brief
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
          <div className="flex items-center gap-1.5 text-xs md:text-sm text-muted-foreground flex-wrap">
            {/* Freshness */}
            <Clock className="size-3.5" />
            <span>
              {formatRelativeTime(tracker.last_brief_delivery_generated_at)}
            </span>
            <span className="text-muted-foreground/50">·</span>

            {/* Signal count */}
            <FileText className="size-3.5" />
            <span>{tracker.unread_signal_count} signals</span>

            {/* Next scheduled (if not manual) */}
            {!isManual && (
              <>
                <span className="text-muted-foreground/50">·</span>
                <CalendarClock className="size-3.5" />
                <span>
                  {tracker.next_scheduled_at
                    ? formatScheduledTime(tracker.next_scheduled_at)
                    : variant === "curated"
                      ? "Updated daily"
                      : `Updated ${tracker.cadence}`}
                </span>
              </>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed bg-muted/30 p-3 text-center">
            <p className="text-sm text-muted-foreground">
              Awaiting first brief
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter>
        {/* View Brief / Generate Now button */}
        {hasDigest ? (
          <Link
            href={`/brief/${tracker.last_brief_delivery_id}`}
            className="flex-1"
            onClick={(e) => {
              e.stopPropagation();
              onDigestView?.(tracker);
            }}
          >
            <Button
              variant="outline"
              className={cn(
                "w-full h-11 md:h-9",
                hasUnread && "border-primary text-primary hover:bg-primary/10",
              )}
            >
              {hasUnread ? "View New Updates" : "View Brief"}
            </Button>
          </Link>
        ) : isManual ? (
          <GenerateNowButton
            briefConfigId={tracker.id}
            availableCredits={availableCredits}
            className="flex-1"
            onGenerateComplete={onGenerateComplete}
          />
        ) : null}
      </CardFooter>
    </Card>
  );
}
