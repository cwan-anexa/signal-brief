import Link from "next/link";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routing";

/**
 * FinalCTA Component
 *
 * Decision-First styled closing CTA with structured brief format.
 * Final conversion opportunity using familiar BOTTOM LINE / ACTION NEEDED pattern.
 */
export function FinalCTA() {
  return (
    <section className="py-16 lg:py-20" data-testid="final-cta">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-muted/50 border border-border/50 rounded-md p-8 sm:p-10">
          {/* BOTTOM LINE label */}
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Bottom Line
          </div>

          {/* Core value proposition */}
          <p className="text-base sm:text-lg text-foreground leading-relaxed">
            Describe what matters to your business. Get a structured brief —
            what changed, why it matters, and what to do next — delivered
            before you have to ask.
          </p>

          {/* ACTION NEEDED label */}
          <div className="text-xs font-semibold uppercase tracking-wider text-highlight mt-6 mb-4">
            Action Needed
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button size="lg" asChild data-testid="final-cta-primary">
              <Link href={routes.signUp()}>Get Started Free</Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              asChild
              data-testid="final-cta-secondary"
            >
              <Link href="/explore">Explore Briefs</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
