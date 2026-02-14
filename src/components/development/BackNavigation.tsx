"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export interface BackNavigationProps {
  digestId?: string;
  className?: string;
}

export function BackNavigation({ digestId, className }: BackNavigationProps) {
  if (!digestId) {
    return null;
  }

  return (
    <Link
      href={`/digest/${digestId}`}
      data-testid="development-back-nav"
      className={cn(
        "text-sm font-medium text-muted-foreground hover:text-foreground transition-colors",
        className
      )}
    >
      ← Back to Brief
    </Link>
  );
}
