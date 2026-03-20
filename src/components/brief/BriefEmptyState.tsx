import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface BriefEmptyStateProps {
  viewContext:
    | { mode: "authenticated"; onBack: () => void }
    | { mode: "anonymous" };
}

export function BriefEmptyState({ viewContext }: BriefEmptyStateProps) {
  return (
    <div
      data-testid="brief-empty-state"
      className="bg-muted/50 rounded-lg p-8 sm:p-12 text-center"
    >
      <h2 className="text-lg font-semibold text-foreground mb-2">
        No signals found
      </h2>

      <div className="text-sm text-muted-foreground leading-relaxed mb-2">
        <p className="mb-3">
          This brief didn&apos;t find any relevant signals for this period.
        </p>
        <div className="inline-block text-left">
          <p className="mb-1">This can happen when:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>The topic had no significant developments in this timeframe</li>
            <li>Sources haven&apos;t published new content yet</li>
          </ul>
        </div>
      </div>

      {viewContext.mode === "authenticated" ? (
        <>
          <p className="text-sm text-muted-foreground mb-6">
            Your brief will check again on its next scheduled run.
          </p>
          <Button
            variant="outline"
            onClick={viewContext.onBack}
            className="inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Briefs
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground mb-6">
            Explore more intelligence briefs to find topics relevant to your
            business.
          </p>
          <Link href="/explore">
            <Button variant="outline">Explore More Briefs</Button>
          </Link>
        </>
      )}
    </div>
  );
}
