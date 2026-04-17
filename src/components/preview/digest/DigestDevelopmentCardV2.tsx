import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface DigestDevelopmentCardV2Props {
  id: string;
  title: string;
  bullets: string[];
  significance?: string;
  actionHint?: string;
  sourceCount: number;
  importance?: "high" | "medium" | "low";
  briefId: string;
  showAction?: boolean;
}

export function DigestDevelopmentCardV2({
  id,
  title,
  bullets,
  significance,
  actionHint,
  sourceCount,
  importance = "medium",
  briefId,
  showAction = true,
}: DigestDevelopmentCardV2Props) {
  const isHighImpact = importance === "high";

  return (
    <Link href={`/signal/${id}?digestId=${briefId}`} className="block">
      <Card
        data-testid="digest-development-card-v2"
        className={cn(
          "p-4 sm:p-5 transition-shadow hover:shadow-md cursor-pointer",
          isHighImpact && "border-l-4 border-highlight",
        )}
      >
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <h3
            className="text-base font-semibold text-foreground leading-snug line-clamp-2 flex-1"
            data-testid="digest-development-card-title"
          >
            {title}
          </h3>
          <Badge
            variant="secondary"
            className="text-xs font-medium shrink-0"
            data-testid="digest-development-card-sources"
          >
            {sourceCount} {sourceCount === 1 ? "source" : "sources"}
          </Badge>
        </div>

        {significance ? (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {significance}
          </p>
        ) : (
          <ul className="space-y-1">
            {bullets.map((bullet, index) => (
              <li
                key={index}
                className="flex items-start gap-1.5 text-sm text-muted-foreground leading-relaxed"
              >
                <span className="text-muted-foreground/50 select-none shrink-0">
                  •
                </span>
                <span className="line-clamp-2">{bullet}</span>
              </li>
            ))}
          </ul>
        )}

        {showAction && actionHint && (
          <div className="flex items-start gap-2 mt-3 pt-3 border-t border-border/50">
            <div className="text-xs font-semibold uppercase tracking-wider text-highlight">
              ACTION
            </div>
            <div className="text-sm text-foreground">{actionHint}</div>
          </div>
        )}
      </Card>
    </Link>
  );
}
