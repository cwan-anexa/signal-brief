import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductVisual } from "@/components/marketing/ProductVisual";
import { routes } from "@/lib/routing";
import { formatBriefCount } from "@/lib/format/brief-count";

interface HeroSectionV2Props {
  briefCount: number;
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
              Clarity on what matters. Before you have to look for it.
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-lg mt-5">
              Describe what matters to your business in plain language. Get a
              structured daily brief with what changed, why it matters, and
              what to do next.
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
              {showLiveCount ? (
                <>
                  <span>{formatBriefCount(briefCount)} briefs delivered</span>
                  <span className="text-border">·</span>
                  <span>Plain language setup</span>
                  <span className="text-border">·</span>
                  <span>Free to start</span>
                </>
              ) : (
                <>
                  <span>Plain language setup</span>
                  <span className="text-border">·</span>
                  <span>Decision-ready briefs</span>
                  <span className="text-border">·</span>
                  <span>Free to start</span>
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
