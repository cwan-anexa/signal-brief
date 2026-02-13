interface ExecutiveSummaryProps {
  summary: string;
}

export function ExecutiveSummary({ summary }: ExecutiveSummaryProps) {
  return (
    <div className="mb-8" data-testid="digest-executive-summary">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
        Executive Summary
      </div>
      <div className="bg-muted/50 border border-border/50 rounded-lg p-4">
        <p className="text-sm leading-relaxed text-foreground">{summary}</p>
      </div>
    </div>
  );
}
