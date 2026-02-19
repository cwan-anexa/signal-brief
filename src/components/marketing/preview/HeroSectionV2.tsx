import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductVisual } from "@/components/marketing/ProductVisual";
import { routes } from "@/lib/routing";

interface HeroSectionV2Props {
  briefCount: number;
}

/**
 * Format brief count: round down to nearest 100 with "+" suffix
 * e.g., 1234 → "1,200+", 500 → "500+", 99 → not displayed
 */
function formatBriefCount(count: number): string {
  const rounded = Math.floor(count / 100) * 100;
  return `${rounded.toLocaleString()}+`;
}

export function HeroSectionV2({ briefCount }: HeroSectionV2Props) {
  const showLiveCount = briefCount >= 100;

  return (
    <section className="py-16 lg:py-24" data-testid="hero-section-v2">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: Text content */}
          <div>
            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]"
              data-testid="hero-v2-headline"
            >
              Describe what matters. We deliver the signal.
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-lg mt-5">
              Set up a watch in plain language. Get structured briefs with what
              changed, why it matters, and what to do next.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <Button size="lg" asChild>
                <Link href={routes.signUp()}>Get Started Free</Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/explore">Explore Briefs</Link>
              </Button>
            </div>

            {/* Mobile: compact ProductVisual between CTAs and trust line */}
            <div className="mt-8 lg:hidden">
              <ProductVisual compact />
            </div>

            {/* Trust line */}
            <div
              className="text-sm text-muted-foreground mt-6 flex flex-wrap items-center gap-x-2"
              data-testid="hero-v2-trust-line"
            >
              {showLiveCount && (
                <>
                  <span>{formatBriefCount(briefCount)} briefs delivered</span>
                  <span className="text-border">·</span>
                </>
              )}
              <span>50+ curated watches</span>
              <span className="text-border">·</span>
              <span>Free to follow</span>
              {!showLiveCount && (
                <>
                  <span className="text-border">·</span>
                  <span>No credit card</span>
                </>
              )}
            </div>
          </div>

          {/* Right: Product visual (desktop only - mobile shows compact version above) */}
          <div className="hidden lg:block">
            <ProductVisual />
          </div>
        </div>
      </div>
    </section>
  );
}
