"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface TitleMetadataProps {
  title: string;
  importance?: "high" | "medium" | "low";
  sourceCount: number;
  publishedAt?: Date;
  className?: string;
}

export function TitleMetadata({
  title,
  importance,
  sourceCount,
  publishedAt,
  className,
}: TitleMetadataProps) {
  const isHighImportance = importance === "high";

  return (
    <div
      data-testid="development-title-metadata"
      className={cn(
        "pb-6 border-b border-border",
        isHighImportance && "border-l-4 border-amber-500 pl-4",
        className
      )}
    >
      <h1
        className={cn(
          "font-bold tracking-tight",
          "text-xl md:text-2xl"
        )}
      >
        {title}
      </h1>

      <div className="flex items-center gap-1.5 flex-wrap mt-2 text-sm text-muted-foreground">
        {isHighImportance && (
          <>
            <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold uppercase border-0">
              HIGH IMPACT
            </Badge>
            <span>·</span>
          </>
        )}

        <span>{sourceCount} sources</span>

        {publishedAt && (
          <>
            <span>·</span>
            <span>
              {publishedAt.toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
