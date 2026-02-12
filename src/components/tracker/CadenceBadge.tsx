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
    className: "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400",
  },
  weekly: {
    label: "Weekly",
    icon: "🔵",
    className: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-400",
  },
  manual: {
    label: "Manual",
    icon: "⚪",
    className: "border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400",
  },
  curated: {
    label: "Curated",
    icon: "🌐",
    className: "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-400",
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
