"use client";

/**
 * RecipeCard Component
 *
 * Simplified tracker card for marketing pages.
 * Static version of ExploreTrackerCard without auth features.
 */

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/hooks/use-relative-time";
import { Clock } from "lucide-react";
import type { BriefConfigWithDelivery } from "@/lib/db/repositories/curated-brief-config-repository";

interface RecipeCardProps {
  tracker: BriefConfigWithDelivery;
}

export function RecipeCard({ tracker }: RecipeCardProps) {
  const hasDigest = !!tracker.latestDigest;

  return (
    <Card
      className="flex flex-col rounded-md shadow-sm hover:shadow-md transition-shadow duration-150"
      data-testid="recipe-card"
    >
      <CardHeader className="pb-3">
        {/* Category badge */}
        {tracker.template_category && (
          <div className="flex items-center gap-2">
            <Badge variant="secondary" data-testid="recipe-card-category-badge">
              {tracker.template_category}
            </Badge>
          </div>
        )}

        {/* Title */}
        <h3
          className="text-base font-bold mt-2"
          data-testid="recipe-card-title"
        >
          {tracker.title}
        </h3>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {/* Intelligence Recipe block */}
        <div
          className="bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground"
          data-testid="recipe-card-recipe"
        >
          {tracker.description ?? "No description available"}
        </div>

        {/* Metrics row */}
        {hasDigest && tracker.latestDigest && (
          <div
            className="flex items-center gap-2 text-xs text-muted-foreground"
            data-testid="recipe-card-metrics"
          >
            <Clock className="h-3 w-3" />
            <span>
              Updated {formatRelativeTime(tracker.latestDigest.created_at)}
            </span>
          </div>
        )}
      </CardContent>

      <CardFooter>
        {hasDigest ? (
          <Button
            asChild
            variant="outline"
            className="w-full"
            data-testid="recipe-card-cta"
          >
            <Link href={`/explore/${tracker.id}`}>View Latest Brief</Link>
          </Button>
        ) : (
          <Button
            variant="outline"
            className="w-full"
            disabled
            data-testid="recipe-card-cta"
          >
            Coming Soon
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
