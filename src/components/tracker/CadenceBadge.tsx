import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface CadenceBadgeProps {
  cadence: "daily" | "weekly" | "manual" | "curated";
  className?: string;
}

const cadenceConfig = {
  daily: {
    label: "Daily",
    icon: "🟢",
    className: "border-status-healthy/30 bg-status-healthy/10 text-status-healthy",
  },
  weekly: {
    label: "Weekly",
    icon: "🔵",
    className: "border-accent/30 bg-accent/10 text-accent",
  },
  manual: {
    label: "Manual",
    icon: "⚪",
    className: "border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400",
  },
  curated: {
    label: "Curated",
    icon: "🌐",
    className: "border-muted-foreground/30 bg-muted text-muted-foreground",
  },
} as const;

export function CadenceBadge({ cadence, className }: CadenceBadgeProps) {
  const config = cadenceConfig[cadence];

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 font-medium",
        config.className,
        className
      )}
    >
      <span aria-hidden="true">{config.icon}</span>
      {config.label}
    </Badge>
  );
}
