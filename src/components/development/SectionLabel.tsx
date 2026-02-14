"use client";

import { cn } from "@/lib/utils";

export interface SectionLabelProps {
  label: string;
  variant?: "default" | "action";
  className?: string;
}

export function SectionLabel({
  label,
  variant = "default",
  className,
}: SectionLabelProps) {
  return (
    <h2
      className={cn(
        "text-xs font-semibold uppercase tracking-wider",
        variant === "default" && "text-muted-foreground",
        variant === "action" && "text-amber-600 dark:text-amber-400",
        className
      )}
    >
      {label}
    </h2>
  );
}
