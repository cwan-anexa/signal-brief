import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductVisual } from "./ProductVisual";
import { routes } from "@/lib/routing";

export function HeroSection() {
  return (
    <section className="py-16 lg:py-24" data-testid="hero-section">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: Text content */}
          <div>
            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]"
              data-testid="hero-headline"
            >
              Clarity before your morning meeting.
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-lg mt-5">
              Describe what matters to your business. Get structured briefs that
              surface what changed, why it matters, and what to do next.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <Button size="lg" asChild data-testid="hero-cta-primary">
                <Link href={routes.signUp()}>Get Started Free</Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                asChild
                data-testid="hero-cta-secondary"
              >
                <Link href="/explore">Explore Briefs</Link>
              </Button>
            </div>

            {/* Trust line */}
            <div className="text-sm text-muted-foreground mt-6 flex flex-wrap items-center gap-x-2">
              <span>50+ curated watches</span>
              <span className="text-border">·</span>
              <span>Free to follow</span>
              <span className="text-border">·</span>
              <span>No credit card</span>
            </div>
          </div>

          {/* Right: Product visual */}
          <div>
            <ProductVisual />
          </div>
        </div>
      </div>
    </section>
  );
}
