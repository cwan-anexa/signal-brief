"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BackNavigationProps {
  digestId?: string;
  trackerId?: string;
  isCuratedTracker?: boolean;
  className?: string;
}

export function BackNavigation({
  digestId,
  trackerId,
  isCuratedTracker = false,
  className,
}: BackNavigationProps) {
  // Determine navigation based on tracker type
  const href = isCuratedTracker && trackerId
    ? `/explore/${trackerId}`
    : digestId
    ? `/digest/${digestId}`
    : null;

  if (!href) {
    return null;
  }

  return (
    <Link
      href={href}
      data-testid="development-back-nav"
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors",
        className
      )}
    >
      <ArrowLeft className="size-4" />
      {isCuratedTracker ? "Back to Explore" : "Back to Brief"}
    </Link>
  );
}
