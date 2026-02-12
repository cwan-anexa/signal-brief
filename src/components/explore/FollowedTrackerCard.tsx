"use client";

/**
 * FollowedTrackerCard Component
 *
 * Displays a followed tracker card with:
 * - Title and description
 * - Category and topics
 * - Latest digest preview (if available)
 * - Follow button (to unfollow)
 * - Action buttons (View and Clone)
 */

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FollowButton } from "@/components/FollowButton";

interface FollowedTracker {
  id: string;
  title: string;
  description: string;
  template_type: string | null;
  template_category: string | null;
  template_outcome: string | null;
  settings: Record<string, unknown>;
  created_at: string;
  latestDigest: {
    id: string;
    generatedAt: string;
    summary: string;
    developmentCount: number;
  } | null;
}

interface FollowedTrackerCardProps {
  tracker: FollowedTracker;
}

export function FollowedTrackerCard({ tracker }: FollowedTrackerCardProps) {
  const settings = tracker.settings as { topics?: string[] };
  const topics = settings.topics ?? [];

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <CardTitle className="text-lg">{tracker.title}</CardTitle>
          </div>
          <FollowButton trackerId={tracker.id} variant="ghost" size="sm" />
        </div>
        <CardDescription>
          {tracker.template_outcome ?? tracker.description ?? "No description"}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-4">
        {/* Category badge */}
        {tracker.template_category && (
          <div>
            <Badge variant="secondary">{tracker.template_category}</Badge>
          </div>
        )}

        {/* Topics */}
        {topics.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {topics.slice(0, 5).map((topic) => (
              <Badge key={topic} variant="outline">
                {topic}
              </Badge>
            ))}
            {topics.length > 5 && (
              <Badge variant="outline">+{topics.length - 5} more</Badge>
            )}
          </div>
        )}

        {/* Latest digest preview */}
        {tracker.latestDigest && (
          <div className="space-y-2 rounded-lg border p-3 text-sm">
            <p className="text-xs text-muted-foreground">
              Last updated:{" "}
              {new Date(tracker.latestDigest.generatedAt).toLocaleDateString()}
            </p>
            <p className="line-clamp-2">{tracker.latestDigest.summary}</p>
            <p className="text-xs text-muted-foreground">
              {tracker.latestDigest.developmentCount} developments
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex gap-2">
        <Button asChild variant="outline" className="flex-1">
          <Link href={`/explore/${tracker.id}`}>View</Link>
        </Button>
        <Button asChild className="flex-1">
          <Link href={`/explore/${tracker.id}?action=clone`}>Clone</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
