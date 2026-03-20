"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BackNavigationProps {
  briefId?: string;
  briefConfigId?: string;
  isCuratedTracker?: boolean;
  className?: string;
}

export function BackNavigation({
  briefId,
  briefConfigId,
  isCuratedTracker = false,
  className,
}: BackNavigationProps) {
  // Determine navigation based on tracker type
  const href =
    isCuratedTracker && briefConfigId
      ? `/explore/${briefConfigId}`
      : briefId
        ? `/brief/${briefId}`
        : null;

  if (!href) {
    return null;
  }

  return (
    <Link
      href={href}
      data-testid="signal-back-nav"
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors",
        className,
      )}
    >
      <ArrowLeft className="size-4" />
      {isCuratedTracker ? "Back to Explore" : "Back to Brief"}
    </Link>
  );
}
