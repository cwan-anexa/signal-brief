import { BulletList } from "@/components/signal/BulletList";

type StructuredSummary = {
  bottomLine: string;
  // Arrays are the new Stage B2 shape (bullets). Strings are legacy briefs
  // generated before 2026-04-21 where `whyItMatters` was a single paragraph.
  whyItMatters: string | string[];
  actionNeeded: string;
  whatToWatch: string;
};

interface ExecutiveSummaryProps {
  summary: string | StructuredSummary;
}

const labelClass =
  "text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5";
const valueClass = "text-sm leading-relaxed text-foreground flex-1";
const rowClass = "flex flex-col sm:flex-row gap-1 sm:gap-3";

export function ExecutiveSummary({ summary }: ExecutiveSummaryProps) {
  const isStructured = typeof summary === "object";

  return (
    <div className="mb-8" data-testid="digest-executive-summary">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
        Executive Summary
      </div>
      <div
        className="bg-muted/50 border border-border/50 rounded-lg p-4"
        data-print-block
      >
        {isStructured ? (
          <div className="space-y-3">
            <div className={rowClass}>
              <div className={labelClass}>BOTTOM LINE</div>
              <div className={valueClass}>{summary.bottomLine}</div>
            </div>
            <div className={rowClass}>
              <div className={labelClass}>WHY IT MATTERS</div>
              <div className="flex-1">
                {Array.isArray(summary.whyItMatters) ? (
                  <BulletList
                    items={summary.whyItMatters}
                    className="space-y-1.5"
                  />
                ) : (
                  <div className={valueClass}>{summary.whyItMatters}</div>
                )}
              </div>
            </div>
            <div className={rowClass}>
              <div
                className={`${labelClass.replace("text-muted-foreground", "text-highlight")}`}
              >
                ACTION NEEDED
              </div>
              <div className={valueClass}>{summary.actionNeeded}</div>
            </div>
            <div className={rowClass}>
              <div className={labelClass}>LOOK AHEAD</div>
              <div className={valueClass}>{summary.whatToWatch}</div>
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-foreground">{summary}</p>
        )}
      </div>
    </div>
  );
}
