"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { FollowButton } from "@/components/FollowButton";
import { formatRelativeTime } from "@/lib/hooks/use-relative-time";
import { formatFollowerCount } from "@/lib/utils/formatters";
import { FileText, Clock, Users } from "lucide-react";

export interface ExploreTrackerData {
  id: string;
  title: string;
  description: string | null;
  template_category: string | null;
  is_featured: boolean;
  settings: Record<string, unknown>;
  last_digest_generated_at: string | null;
  last_digest_id: string | null;
  unread_development_count: number;
  followerCount: number;
}

interface ExploreTrackerCardProps {
  tracker: ExploreTrackerData;
}

export function ExploreTrackerCard({ tracker }: ExploreTrackerCardProps) {
  const hasDigest = !!tracker.last_digest_id;

  return (
    <Card
      className="flex flex-col transition-shadow hover:shadow-md"
      data-testid="explore-tracker-card"
    >
      <CardHeader className="pb-3">
        {/* Badges and Follow Button row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {tracker.is_featured && (
              <Badge
                className="bg-amber-500/15 text-amber-700 border-amber-200 dark:bg-amber-500/25 dark:text-amber-400"
                data-testid="explore-tracker-card-featured-badge"
              >
                Featured
              </Badge>
            )}
            {tracker.template_category && (
              <Badge
                variant="secondary"
                data-testid="explore-tracker-card-category-badge"
              >
                {tracker.template_category}
              </Badge>
            )}
          </div>
          <FollowButton
            trackerId={tracker.id}
            variant="outline"
            size="sm"
            source="explore_card"
            trackerTitle={tracker.title}
            trackerCategory={tracker.template_category ?? undefined}
          />
        </div>

        {/* Title */}
        <h3
          className="text-base font-bold truncate mt-2"
          data-testid="explore-tracker-card-title"
        >
          {tracker.title}
        </h3>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {/* Intelligence Recipe block */}
        <div
          className="bg-muted/50 rounded-md px-3 py-2"
          data-testid="explore-tracker-card-recipe"
        >
          <p className="text-xs text-muted-foreground font-medium mb-1">
            Tracking
          </p>
          <p className="text-sm italic line-clamp-4">
            {tracker.description ?? "No description available"}
          </p>
        </div>

        {/* Metrics row */}
        <div
          className="flex items-center gap-3 text-xs text-muted-foreground"
          data-testid="explore-tracker-card-metrics"
        >
          {hasDigest ? (
            <>
              <span className="flex items-center gap-1">
                <FileText className="h-3 w-3" />
                {tracker.unread_development_count} developments
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatRelativeTime(tracker.last_digest_generated_at)}
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                {formatFollowerCount(tracker.followerCount)} followers
              </span>
            </>
          ) : (
            <span>Awaiting first brief</span>
          )}
        </div>
      </CardContent>

      <CardFooter>
        {hasDigest ? (
          <Button
            asChild
            variant="outline"
            className="w-full"
            data-testid="explore-tracker-card-cta"
          >
            <Link href={`/explore/${tracker.id}`}>View Latest Brief</Link>
          </Button>
        ) : (
          <Button
            variant="outline"
            className="w-full"
            disabled
            data-testid="explore-tracker-card-cta"
          >
            Coming Soon
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
