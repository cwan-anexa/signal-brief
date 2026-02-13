import type { ReactNode } from "react";

interface TrackerSectionProps {
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
}

export function TrackerSection({
  title,
  count,
  action,
  children,
}: TrackerSectionProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <h2 className="text-xl font-semibold">{title}</h2>
          {count !== undefined && (
            <span className="text-sm text-muted-foreground">
              {count} {count === 1 ? "tracker" : "trackers"}
            </span>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>
      {children}
    </section>
  );
}
