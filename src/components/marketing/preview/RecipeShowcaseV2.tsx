import { RecipeCard } from "@/components/marketing/RecipeCard";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Pencil } from "lucide-react";
import type { BriefConfigWithDelivery } from "@/lib/db/repositories/curated-brief-config-repository";

interface RecipeShowcaseV2Props {
  watches: BriefConfigWithDelivery[];
}

export function RecipeShowcaseV2({ watches }: RecipeShowcaseV2Props) {
  return (
    <section
      className="bg-muted/20 py-16 lg:py-24 border-y border-border/30"
      data-testid="recipe-showcase-v2"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center mb-12">
          <h2
            className="text-2xl sm:text-3xl font-bold mb-3"
            data-testid="recipe-showcase-headline"
          >
            What do you need briefed on?
          </h2>
          <p
            className="text-muted-foreground max-w-2xl mx-auto"
            data-testid="recipe-showcase-subheadline"
          >
            Describe any topic in your own words. Get a structured brief with
            what changed, why it matters, and what to do next.
          </p>
        </div>

        {/* Primary CTA block */}
        <div className="max-w-2xl mx-auto mb-12">
          <div
            className="border border-border rounded-md p-6 sm:p-8 bg-card"
            data-testid="recipe-showcase-v2-cta"
          >
            <div className="flex items-center gap-2 mb-4">
              <Pencil className="h-5 w-5 text-foreground" />
              <h3 className="text-lg font-semibold">Create Your Brief</h3>
            </div>
            <div className="space-y-3">
              <div className="bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm">
                Track EU AI regulation changes affecting fintech compliance and
                licensing requirements
              </div>
              <div className="bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm">
                Monitor competitor pricing moves in enterprise SaaS — new tiers,
                packaging changes, discounting patterns
              </div>
              <div className="bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm">
                Follow supply chain disruptions in semiconductor industry
                affecting consumer electronics production timelines
              </div>
            </div>
            <div className="text-center mt-6">
              <Button size="lg" asChild>
                <Link href="/sign-up">Get Started Free</Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Example watches divider + curated card grid */}
        {watches.length > 0 && (
          <>
            <div className="flex items-center gap-4 mb-12">
              <div className="flex-1 h-px bg-border/50" />
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Popular briefs
              </span>
              <div className="flex-1 h-px bg-border/50" />
            </div>

            <div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              data-testid="recipe-showcase-grid"
            >
              {watches.map((tracker) => (
                <RecipeCard key={tracker.id} tracker={tracker} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
