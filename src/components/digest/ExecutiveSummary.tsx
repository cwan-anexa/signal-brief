type StructuredSummary = {
  bottomLine: string;
  whyItMatters: string;
  actionNeeded: string;
  whatToWatch: string;
};

interface ExecutiveSummaryProps {
  summary: string | StructuredSummary;
}

export function ExecutiveSummary({ summary }: ExecutiveSummaryProps) {
  const isStructured = typeof summary === "object";

  return (
    <div className="mb-8" data-testid="digest-executive-summary">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
        Executive Summary
      </div>
      <div className="bg-muted/50 border border-border/50 rounded-lg p-4">
        {isStructured ? (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
                BOTTOM LINE
              </div>
              <div className="text-sm leading-relaxed text-foreground flex-1">
                {summary.bottomLine}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
                WHY IT MATTERS
              </div>
              <div className="text-sm leading-relaxed text-foreground flex-1">
                {summary.whyItMatters}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
                ACTION NEEDED
              </div>
              <div className="text-sm leading-relaxed text-foreground flex-1">
                {summary.actionNeeded}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
                WATCH FOR
              </div>
              <div className="text-sm leading-relaxed text-foreground flex-1">
                {summary.whatToWatch}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-foreground">{summary}</p>
        )}
      </div>
    </div>
  );
}
