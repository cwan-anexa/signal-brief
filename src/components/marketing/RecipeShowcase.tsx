/**
 * RecipeShowcase Component
 *
 * Server component that displays 3 featured trackers and custom input.
 * Fetches data server-side for optimal performance and SEO.
 */

import { fetchFeaturedWatches } from "@/lib/api/fetch-featured-watches";
import { RecipeCard } from "./RecipeCard";
import { RecipeShowcaseInput } from "./RecipeShowcaseInput";

export async function RecipeShowcase() {
  const trackers = await fetchFeaturedWatches();

  return (
    <section
      className="bg-muted/20 py-16 lg:py-24 border-y border-border/30"
      data-testid="recipe-showcase"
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
        {trackers.length === 0 ? (
          <div
            className="text-center py-12 mb-12"
            data-testid="recipe-showcase-empty"
          >
            <p className="text-muted-foreground text-lg mb-4">
              Featured intelligence recipes are being prepared.
            </p>
            <p className="text-muted-foreground text-sm">
              In the meantime, describe your own custom tracker below to get started.
            </p>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12"
            data-testid="recipe-showcase-grid"
          >
            {trackers.map((tracker) => (
              <RecipeCard key={tracker.id} tracker={tracker} />
            ))}
          </div>
        )}

        {/* Custom tracker input */}
        <div className="max-w-3xl mx-auto">
          <div className="bg-card rounded-md border border-border p-6 sm:p-8">
            <h3
              className="text-lg font-semibold mb-2"
              data-testid="recipe-showcase-custom-headline"
            >
              Or describe your own
            </h3>
            <p
              className="text-sm text-muted-foreground mb-4"
              data-testid="recipe-showcase-custom-subheadline"
            >
              Tell us what you need to track, and we&apos;ll help you configure the
              perfect intelligence brief.
            </p>
            <RecipeShowcaseInput />
          </div>
        </div>
      </div>
    </section>
  );
}
