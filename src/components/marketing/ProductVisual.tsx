/**
 * Generate dynamic date string for ProductVisual header
 * Shows yesterday at 6:00 AM in format: "Tuesday, February 13, 2026 · 6:00 AM"
 */
function getYesterday6AM(): string {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  yesterday.setHours(6, 0, 0, 0);

  const dateStr = yesterday.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const timeStr = yesterday.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return `${dateStr} · ${timeStr}`;
}

interface ProductVisualProps {
  compact?: boolean;
}

export function ProductVisual({ compact = false }: ProductVisualProps = {}) {
  const sampleData = {
    bottomLine:
      "Major banks accelerating AI adoption in customer service, credit decisioning, and fraud detection. BlackRock, JPMorgan lead institutional AI integration. Regulatory frameworks lagging technology deployment.",
    whyItMatters:
      "Financial services transformation affects your competitive positioning, operational efficiency, and regulatory compliance. Early adopters gaining 20-30% efficiency improvements in back-office operations.",
    actionNeeded:
      "Review current AI readiness. Assess vendor AI capabilities in core banking platforms. Monitor competitor AI initiatives in customer experience.",
    whatToWatch:
      "SEC guidance on AI disclosure requirements (expected Q2 2026). European AI Act implementation timeline. Major vendor AI partnerships and acquisitions.",
  };

  return (
    <div
      className="shadow-lg border border-border rounded-md overflow-hidden bg-card"
      data-testid="product-visual"
    >
      {/* Mini header bar */}
      <div
        className="px-4 pt-3 pb-2 border-b border-border/50"
        data-testid="product-visual-header"
      >
        <div className="text-sm font-semibold">
          AI Disruption in Financial Services
        </div>
        <div className="text-xs text-muted-foreground mt-0.5">
          {getYesterday6AM()}
        </div>
      </div>

      {/* Watch prompt */}
      <div className="mx-4 mt-3 mb-0">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
          WATCHING FOR
        </div>
        <div className="bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground">
          Track when major banks or fintechs announce AI products that could
          replace financial advisors, loan officers, or compliance teams. Focus
          on deployment timelines, customer impact, and regulatory response.
        </div>
      </div>

      {/* Executive Summary content */}
      <div
        className={
          compact
            ? "p-4 space-y-3 max-h-[120px] overflow-hidden relative"
            : "p-4 space-y-3"
        }
      >
        <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
            BOTTOM LINE
          </div>
          <div className="text-sm leading-relaxed text-foreground flex-1">
            {sampleData.bottomLine}
          </div>
        </div>

        {!compact && (
          <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
              WHY IT MATTERS
            </div>
            <div className="text-sm leading-relaxed text-foreground flex-1">
              {sampleData.whyItMatters}
            </div>
          </div>
        )}

        {!compact && (
          <>
            <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-highlight whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
                ACTION NEEDED
              </div>
              <div className="text-sm leading-relaxed text-foreground flex-1">
                {sampleData.actionNeeded}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
                WATCH FOR
              </div>
              <div className="text-sm leading-relaxed text-foreground flex-1">
                {sampleData.whatToWatch}
              </div>
            </div>
          </>
        )}

        {compact && (
          <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-card to-transparent" />
        )}
      </div>

      {compact && (
        <div className="px-4 pb-3 text-center">
          <span className="text-xs text-muted-foreground">See full brief ↓</span>
        </div>
      )}
    </div>
  );
}
