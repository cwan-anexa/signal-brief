import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface DigestMobileListItemProps {
  id: string;
  title: string;
  significance?: string;
  sourceCount: number;
  importance?: "high" | "medium" | "low";
  digestId: string;
}

export function DigestMobileListItem({
  id,
  title,
  significance,
  sourceCount,
  importance,
  digestId,
}: DigestMobileListItemProps) {
  const isHighImpact = importance === "high";

  return (
    <Link
      href={`/development/${id}?digestId=${digestId}`}
      data-testid="digest-mobile-list-item"
      className={cn(
        "block min-h-[72px] py-3 px-4 border-b border-border",
        "hover:bg-accent/50 active:bg-accent transition-colors",
        isHighImpact && "border-l-4 border-highlight pl-3"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <h3 className="text-sm font-medium text-foreground truncate">
              {title}
            </h3>
            <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
              {sourceCount} {sourceCount === 1 ? "source" : "sources"}
            </span>
          </div>

          {significance && (
            <p className="text-xs text-muted-foreground line-clamp-2">
              {significance}
            </p>
          )}
        </div>

        <ChevronRight className="size-4 text-muted-foreground flex-shrink-0 mt-0.5" />
      </div>
    </Link>
  );
}
