import Link from "next/link";
import { Button } from "@/components/ui/button";

interface BriefBottomCTAProps {
  trackerDescription?: string;
}

export function BriefBottomCTA({ trackerDescription }: BriefBottomCTAProps) {
  return (
    <div
      data-testid="brief-bottom-cta"
      className="mt-12 bg-muted/50 border border-border rounded-lg p-6 sm:p-8 text-center"
    >
      <p className="text-sm text-muted-foreground mb-3">
        This brief was created by SignalBrief monitoring:
      </p>

      {trackerDescription && (
        <p className="text-sm italic text-foreground line-clamp-2 mb-4">
          &quot;{trackerDescription}&quot;
        </p>
      )}

      <p className="text-base font-medium text-foreground mb-6">
        Create your own brief — describe any topic in plain English and get
        intelligence delivered automatically.
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link href="/sign-up">
          <Button
            variant="default"
            size="lg"
            data-testid="brief-bottom-cta-signup"
          >
            Get Started Free
          </Button>
        </Link>
        <Link href="/explore">
          <Button
            variant="outline"
            size="lg"
            data-testid="brief-bottom-cta-explore"
          >
            Explore More Briefs
          </Button>
        </Link>
      </div>
    </div>
  );
}
