"use client";

import { cn } from "@/lib/utils";
import { ExternalLink } from "lucide-react";

export interface SourceCardProps {
  url: string;
  title?: string;
  publisher?: string;
  className?: string;
}

export function SourceCard({
  url,
  title,
  publisher,
  className,
}: SourceCardProps) {
  // Extract domain from URL if no publisher provided
  const displayPublisher = publisher || extractDomain(url);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="signal-source-card"
      className={cn(
        "block rounded-lg border p-4 hover:bg-accent transition-colors",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold text-muted-foreground mb-1">
            {displayPublisher}
          </div>
          {title && (
            <div
              className="text-sm font-medium text-foreground line-clamp-2 mb-1"
              title={title}
            >
              {title}
            </div>
          )}
          <div className="text-xs text-muted-foreground truncate" title={url}>
            {url}
          </div>
        </div>
        <ExternalLink className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      </div>
    </a>
  );
}

function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace(/^www\./, "");
  } catch {
    return "Unknown";
  }
}
