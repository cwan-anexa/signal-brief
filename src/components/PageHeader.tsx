import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  backHref?: string;
  backLabel?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  metadata?: React.ReactNode;
  className?: string;
  borderBottom?: boolean;
}

export function PageHeader({
  backHref,
  backLabel,
  title,
  subtitle,
  actions,
  metadata,
  className,
  borderBottom = false,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        borderBottom && "border-b border-border pb-6 mb-6",
        className
      )}
    >
      {backHref && backLabel && (
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="size-4" />
          {backLabel}
        </Link>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>

        {actions && <div>{actions}</div>}
      </div>

      {metadata && (
        <div className="text-sm text-muted-foreground mt-2">{metadata}</div>
      )}
    </div>
  );
}
