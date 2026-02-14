"use client";

import { cn } from "@/lib/utils";

export interface BulletListProps {
  items: string[];
  className?: string;
}

export function BulletList({ items, className }: BulletListProps) {
  return (
    <ul
      className={cn(
        "list-disc pl-5 space-y-3 text-sm leading-relaxed text-foreground",
        className
      )}
    >
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
