"use client";

/**
 * ExploreContent Component
 *
 * Client component for explore page that fetches and displays:
 * - Featured trackers
 * - Template library organized by category
 */

import { useEffect, useState } from "react";
import { CuratedTrackerCard } from "@/components/explore/CuratedTrackerCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Database } from "@/lib/db/types";

type Tracker = Database["public"]["Tables"]["trackers"]["Row"];

interface FeaturedTracker {
  tracker: Tracker;
  latestDigest: {
    id: string;
    generatedAt: string;
    summary: string;
    developmentCount: number;
  } | null;
}

export function ExploreContent() {
  const [featured, setFeatured] = useState<FeaturedTracker[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [trackers, setTrackers] = useState<Tracker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);

        // Fetch featured trackers
        const featuredRes = await fetch("/api/explore/featured");
        if (!featuredRes.ok) {
          throw new Error("Failed to fetch featured trackers");
        }
        const featuredData = await featuredRes.json();
        setFeatured(featuredData.data.featured);

        // Fetch templates
        const templatesRes = await fetch("/api/explore/templates");
        if (!templatesRes.ok) {
          throw new Error("Failed to fetch templates");
        }
        const templatesData = await templatesRes.json();
        setCategories(templatesData.data.categories);
        setTrackers(templatesData.data.trackers);
      } catch (err) {
        console.error("Error fetching explore data:", err);
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-muted-foreground">Loading explore page...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-destructive">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Hero section */}
      <section className="space-y-4">
        <h1 className="text-4xl font-bold">Explore Intelligence Briefs</h1>
        <p className="text-lg text-muted-foreground">
          Browse curated news trackers or clone templates to create your own
        </p>
      </section>

      {/* Featured trackers */}
      {featured.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-bold">Featured Briefs</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {featured.map(({ tracker, latestDigest }) => (
              <CuratedTrackerCard
                key={tracker.id}
                tracker={tracker}
                latestDigest={latestDigest}
              />
            ))}
          </div>
        </section>
      )}

      {/* Template library */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold">Template Library</h2>

        <Tabs defaultValue="all" className="w-full">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            {categories.map((category) => (
              <TabsTrigger key={category} value={category}>
                {category}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="all" className="mt-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {trackers.map((tracker) => (
                <CuratedTrackerCard key={tracker.id} tracker={tracker} />
              ))}
            </div>
          </TabsContent>

          {categories.map((category) => (
            <TabsContent key={category} value={category} className="mt-6">
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {trackers
                  .filter((t) => t.template_category === category)
                  .map((tracker) => (
                    <CuratedTrackerCard key={tracker.id} tracker={tracker} />
                  ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  );
}
