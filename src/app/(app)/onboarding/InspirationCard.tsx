"use client";

import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/lib/hooks/use-relative-time";

export interface InspirationCardProps {
  tracker: {
    id: string;
    title: string;
    description: string | null;
    template_category: string | null;
    latestDigest?: {
      created_at: string;
    } | null;
  };
  onUseThis: (watchFor: string, whyItMatters: string) => void;
}

export function InspirationCard({ tracker, onUseThis }: InspirationCardProps) {
  const handleUseThis = () => {
    const watchFor = tracker.description || tracker.title;
    const whyItMatters = `Watching for signals in ${tracker.template_category || "this area"} that could impact my business.`;
    onUseThis(watchFor, whyItMatters);
  };

  return (
    <div
      className="border rounded-md p-4 hover:shadow-md transition-shadow"
      data-testid="inspiration-card"
    >
      {/* Title */}
      <h3 className="text-base font-semibold text-foreground">
        {tracker.title}
      </h3>

      {/* Intelligence recipe block */}
      <div className="bg-muted/50 border-l-3 border-accent rounded-md px-3 py-2 mt-2">
        <div className="text-xs text-muted-foreground font-medium mb-1">
          Watching
        </div>
        <div className="text-sm italic line-clamp-2">
          {tracker.description || "No description available"}
        </div>
      </div>

      {/* Metrics row and CTA */}
      <div className="flex items-center justify-between gap-3 mt-2">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {tracker.latestDigest?.created_at && (
            <span>Updated {formatRelativeTime(tracker.latestDigest.created_at)}</span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleUseThis}
          data-testid="use-this-button"
        >
          Use this
        </Button>
      </div>
    </div>
  );
}
