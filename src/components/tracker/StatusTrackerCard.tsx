import Link from "next/link";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardAction,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CadenceBadge } from "./CadenceBadge";
import { GenerateNowButton } from "./GenerateNowButton";
import { formatScheduledTime } from "@/lib/utils/formatters";
import { formatRelativeTime } from "@/lib/hooks/use-relative-time";
import type { TrackerStatus } from "@/app/(app)/trackers/types";
import { Clock, ExternalLink, Users } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusTrackerCardProps {
  tracker: TrackerStatus;
  variant: "user" | "curated";
  availableCredits?: number;
  actionSlot?: React.ReactNode;
  onDigestView?: (tracker: TrackerStatus) => void;
}

export function StatusTrackerCard({
  tracker,
  variant,
  availableCredits = 0,
  actionSlot,
  onDigestView,
}: StatusTrackerCardProps) {
  const isUserTracker = variant === "user";
  const isCuratedTracker = variant === "curated";
  const hasDigest = !!tracker.last_digest_id;
  const hasUnread = tracker.unread_development_count > 0;
  const isManual = tracker.cadence === "manual";

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">{tracker.title}</CardTitle>
              {hasUnread && (
                <Badge variant="default" className="shrink-0">
                  {tracker.unread_development_count} new
                </Badge>
              )}
            </div>
            {tracker.description && (
              <CardDescription className="line-clamp-2">
                {tracker.description}
              </CardDescription>
            )}
          </div>
        </div>

        {actionSlot && <CardAction>{actionSlot}</CardAction>}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Cadence and Schedule Info */}
        <div className="flex flex-wrap items-center gap-3">
          <CadenceBadge
            cadence={isCuratedTracker ? "curated" : tracker.cadence}
          />

          {tracker.next_scheduled_at && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="size-4" />
              <span>
                Next: {formatScheduledTime(tracker.next_scheduled_at)}
              </span>
            </div>
          )}
        </div>

        {/* Latest Digest Info */}
        {hasDigest && (
          <div className="space-y-2 rounded-lg border bg-muted/50 p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Latest digest</span>
              <span className="text-muted-foreground">
                {formatRelativeTime(tracker.last_digest_generated_at)}
              </span>
            </div>

            {tracker.last_digest_source_count > 0 && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <ExternalLink className="size-4" />
                <span>{tracker.last_digest_source_count} sources</span>
              </div>
            )}
          </div>
        )}

        {/* Curated Tracker Stats */}
        {isCuratedTracker &&
          tracker.follower_count !== undefined &&
          tracker.follower_count !== null && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="size-4" />
              <span>{tracker.follower_count.toLocaleString()} followers</span>
            </div>
          )}

        {/* No Digest State */}
        {!hasDigest && !isManual && (
          <div className="rounded-lg border border-dashed bg-muted/30 p-3 text-center">
            <p className="text-sm text-muted-foreground">
              No digest yet. Next generation scheduled for{" "}
              {formatScheduledTime(tracker.next_scheduled_at)}.
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-3">
        {/* View Latest Brief Link */}
        {hasDigest && (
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
            >
              {hasUnread ? "View New Updates" : "View Latest Brief"}
            </Button>
          </Link>
        )}

        {/* Generate Now Button (Manual trackers without digest) */}
        {isManual && !hasDigest && (
          <GenerateNowButton
            trackerId={tracker.id}
            availableCredits={availableCredits}
            className="flex-1"
          />
        )}

        {/* Placeholder for empty state */}
        {!hasDigest && !isManual && <div className="flex-1" />}
      </CardFooter>
    </Card>
  );
}
