"use client";

import { cn } from "@/lib/utils";

export interface SignificanceBlockProps {
  significance: string;
  className?: string;
}

export function SignificanceBlock({
  significance,
  className,
}: SignificanceBlockProps) {
  return (
    <div
      data-testid="development-significance"
      className={cn(
        "bg-muted/50 rounded-lg p-4 border border-border/50",
        "text-base leading-relaxed text-foreground",
        "mt-6 mb-8",
        className
      )}
    >
      {significance}
    </div>
  );
}
