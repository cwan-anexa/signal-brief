/**
 * Explore Page
 *
 * Main explore page for browsing curated trackers and templates.
 * Shows featured trackers and template library organized by category.
 */

import { Suspense } from "react";
import { ExploreContent } from "./ExploreContent";

export const metadata = {
  title: "Explore Intelligence Briefs",
  description: "Browse curated news trackers and clone templates to create your own",
};

export default function ExplorePage() {
  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<div>Loading...</div>}>
        <ExploreContent />
      </Suspense>
    </div>
  );
}
