import { RecipeCard } from "@/components/marketing/RecipeCard";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Pencil } from "lucide-react";
import type { TrackerWithDigest } from "@/lib/db/repositories/curated-tracker-repository";

interface RecipeShowcaseV2Props {
  watches: TrackerWithDigest[];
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
            Intelligence Recipes
          </h2>
          <p
            className="text-muted-foreground max-w-2xl mx-auto"
            data-testid="recipe-showcase-subheadline"
          >
            Pre-configured watches that combine the right sources, timing, and
            framing to deliver clarity on what matters most.
          </p>
        </div>

        {/* Featured tracker cards - 3 column grid OR empty state */}
        {watches.length === 0 ? (
          <div
            className="text-center py-12 mb-12"
            data-testid="recipe-showcase-empty"
          >
            <p className="text-muted-foreground text-lg mb-4">
              Featured intelligence recipes are being prepared.
            </p>
            <p className="text-muted-foreground text-sm">
              In the meantime, create your own custom watch to get started.
            </p>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12"
            data-testid="recipe-showcase-grid"
          >
            {watches.map((tracker) => (
              <RecipeCard key={tracker.id} tracker={tracker} />
            ))}
          </div>
        )}

        {/* CTA card */}
        <div className="max-w-sm mx-auto mt-8">
          <div
            className="border-2 border-dashed border-border/60 rounded-md p-6 text-center"
            data-testid="recipe-showcase-v2-cta"
          >
            <Pencil className="h-6 w-6 mx-auto mb-3 text-muted-foreground" />
            <h3 className="text-base font-semibold mb-3">
              Create Your Own Watch
            </h3>
            <div className="space-y-1.5 mb-4">
              <p className="text-xs text-muted-foreground italic">
                &ldquo;Track EU AI regulation changes affecting fintech&rdquo;
              </p>
              <p className="text-xs text-muted-foreground italic">
                &ldquo;Monitor competitor pricing moves in enterprise SaaS&rdquo;
              </p>
              <p className="text-xs text-muted-foreground italic">
                &ldquo;Follow supply chain disruptions in semiconductor
                industry&rdquo;
              </p>
            </div>
            <Button asChild size="sm">
              <Link href="/sign-up">Get Started</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
