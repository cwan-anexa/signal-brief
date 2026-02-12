import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TrackerGridProps {
  children: ReactNode;
  className?: string;
}

export function TrackerGrid({ children, className }: TrackerGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 md:grid-cols-2",
        className
      )}
    >
      {children}
    </div>
  );
}
