import type { ReactNode } from "react";

interface BriefConfigSectionProps {
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
  "data-testid"?: string;
}

export function BriefConfigSection({
  title,
  count,
  action,
  children,
  "data-testid": testId,
}: BriefConfigSectionProps) {
  return (
    <section className="space-y-4" data-testid={testId}>
      <div
        className="flex items-center justify-between"
        data-testid={testId ? `${testId}-header` : undefined}
      >
        <div className="flex items-baseline gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          {count !== undefined && (
            <span className="text-sm text-muted-foreground">
              {count} {count === 1 ? "brief" : "briefs"}
            </span>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>
      {children}
    </section>
  );
}
