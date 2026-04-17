import Link from "next/link";

interface InlineCTAProps {
  totalSources: number;
}

export function InlineCTA({ totalSources }: InlineCTAProps) {
  return (
    <div
      data-testid="brief-inline-cta"
      className="mt-3 py-3 px-4 border border-dashed border-border/60 rounded-lg flex items-center justify-between flex-col sm:flex-row gap-1.5 sm:gap-0"
    >
      <p className="text-sm text-muted-foreground">
        {totalSources} {totalSources === 1 ? "source" : "sources"} distilled
        into what matters
      </p>
      <Link
        href="/sign-up"
        className="text-sm font-medium text-primary hover:text-primary/80 hover:underline"
      >
        Sign up free →
      </Link>
    </div>
  );
}
