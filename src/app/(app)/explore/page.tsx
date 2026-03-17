/**
 * Explore Page
 *
 * Main explore page for browsing curated trackers and templates.
 * Shows featured trackers and template library organized by category.
 */

import { Suspense } from "react";
import type { Metadata } from "next";
import { ExploreContent } from "./ExploreContent";

export const metadata: Metadata = {
  title: "Explore Briefs — SignalBrief",
  description:
    "Browse 50+ curated intelligence briefs on competitive moves, regulation changes, and market signals. Free to follow. Updated weekly.",
  openGraph: {
    title: "Explore Briefs — SignalBrief",
    description:
      "Browse 50+ curated intelligence briefs on competitive moves, regulation changes, and market signals. Free to follow. Updated weekly.",
    type: "website",
    siteName: "SignalBrief",
  },
  twitter: {
    card: "summary_large_image",
    title: "Explore Briefs — SignalBrief",
    description:
      "Browse 50+ curated intelligence briefs on competitive moves, regulation changes, and market signals. Free to follow. Updated weekly.",
  },
  alternates: {
    canonical: "https://signalbrief.com/explore",
  },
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
