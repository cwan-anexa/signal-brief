import { BulletList } from "@/components/signal/BulletList";

type StructuredSummary = {
  bottomLine: string;
  whyItMatters: string[];
  actionNeeded: string;
  whatToWatch: string;
};

interface BriefPreviewProps {
  watchFor: string;
  whyItMatters: string;
  industry: string | null;
  actionsFor: string | null;
  geographicFocus: string | null;
  show: boolean;
}

function interpolatePreview(fields: BriefPreviewProps): StructuredSummary {
  const role = fields.actionsFor || "your team";
  const geo = fields.geographicFocus || "your market";
  const industry = fields.industry || "your industry";

  const whyItMatters = [
    fields.whyItMatters ||
      `Framed for ${role} in ${industry}, not generic news.`,
    `Each signal is analyzed for relevance to ${geo}.`,
    `Impact angles called out so you can prioritize in one pass.`,
  ];

  return {
    bottomLine: `Your brief will synthesize the most significant signals about "${fields.watchFor}" into a single, actionable summary tailored to ${role} in ${industry}.`,
    whyItMatters,
    actionNeeded: `Specific recommendations personalized for ${role} — teams to brief, decisions to make, risks to mitigate.`,
    whatToWatch: `Forward-looking indicators and upcoming events in ${geo} that could affect what you're watching.`,
  };
}

export function BriefPreview(props: BriefPreviewProps) {
  if (!props.show) {
    return null;
  }

  const preview = interpolatePreview(props);

  return (
    <div
      className="transition-opacity duration-200"
      data-testid="brief-preview"
    >
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
        Here&apos;s what your daily brief will look like:
      </div>
      <div className="bg-muted/50 border border-border/50 rounded-lg p-4">
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
              BOTTOM LINE
            </div>
            <div className="text-sm leading-relaxed text-foreground flex-1">
              {preview.bottomLine}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
              WHY IT MATTERS
            </div>
            <div className="flex-1">
              <BulletList
                items={preview.whyItMatters}
                className="space-y-1.5"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-highlight whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
              ACTION NEEDED
            </div>
            <div className="text-sm leading-relaxed text-foreground flex-1">
              {preview.actionNeeded}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5">
              WHAT TO WATCH
            </div>
            <div className="text-sm leading-relaxed text-foreground flex-1">
              {preview.whatToWatch}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
