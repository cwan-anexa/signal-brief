"use client";

import { cn } from "@/lib/utils";
import { SectionLabel } from "./SectionLabel";
import { SourceCard } from "./SourceCard";

export interface Source {
  url: string;
  title?: string;
  publisher?: string;
}

export interface SourcesSectionProps {
  sources: Source[];
  sourceCount: number;
  className?: string;
}

export function SourcesSection({
  sources,
  sourceCount,
  className,
}: SourcesSectionProps) {
  return (
    <div data-testid="development-sources-section" className={cn("mt-8", className)}>
      <div className="flex items-center justify-between mb-3">
        <SectionLabel label="SOURCES" />
        <span className="text-xs text-muted-foreground">
          Based on {sourceCount} sources
        </span>
      </div>

      <div className="space-y-3">
        {sources.map((source, index) => (
          <SourceCard
            key={index}
            url={source.url}
            title={source.title}
            publisher={source.publisher}
          />
        ))}
      </div>
    </div>
  );
}
