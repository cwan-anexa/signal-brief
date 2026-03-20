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

export interface ExploreBriefConfigData {
  id: string;
  title: string;
  description: string | null;
  template_category: string | null;
  is_featured: boolean;
  settings: Record<string, unknown>;
  last_brief_delivery_generated_at: string | null;
  last_brief_delivery_id: string | null;
  unread_signal_count: number;
  followerCount: number;
}

interface ExploreBriefConfigCardProps {
  tracker: ExploreBriefConfigData;
  onFollowChange?: (following: boolean) => void;
}

export function ExploreBriefConfigCard({
  tracker,
  onFollowChange,
}: ExploreBriefConfigCardProps) {
  const hasDigest = !!tracker.last_brief_delivery_id;

  return (
    <Card
      className="flex flex-col transition-shadow hover:shadow-md"
      data-testid="explore-brief-card"
    >
      <CardHeader className="pb-3">
        {/* Badges and Follow Button row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {tracker.is_featured && (
              <Badge
                className="bg-highlight/15 text-highlight border-highlight/30"
                data-testid="explore-brief-card-featured-badge"
              >
                Featured
              </Badge>
            )}
            {tracker.template_category && (
              <Badge
                variant="secondary"
                data-testid="explore-brief-card-category-badge"
              >
                {tracker.template_category}
              </Badge>
            )}
          </div>
          <FollowButton
            briefConfigId={tracker.id}
            variant="outline"
            size="sm"
            source="explore_card"
            trackerTitle={tracker.title}
            trackerCategory={tracker.template_category ?? undefined}
            onFollowChange={onFollowChange}
          />
        </div>

        {/* Title */}
        <h3
          className="text-base font-bold truncate mt-2"
          data-testid="explore-brief-card-title"
        >
          {tracker.title}
        </h3>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {/* Intelligence Recipe block */}
        <div
          className="bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground"
          data-testid="explore-brief-card-recipe"
        >
          {tracker.description ?? "No description available"}
        </div>

        {/* Metrics row */}
        <div
          className="flex items-center gap-3 text-xs text-muted-foreground"
          data-testid="explore-brief-card-metrics"
        >
          {hasDigest ? (
            <>
              <span className="flex items-center gap-1">
                <FileText className="h-3 w-3" />
                {tracker.unread_signal_count} signals
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatRelativeTime(tracker.last_brief_delivery_generated_at)}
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
            data-testid="explore-brief-card-cta"
          >
            <Link href={`/explore/${tracker.id}`}>View Latest Brief</Link>
          </Button>
        ) : (
          <Button
            variant="outline"
            className="w-full"
            disabled
            data-testid="explore-brief-card-cta"
          >
            Coming Soon
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
