"use client";

/**
 * ExploreContent Component
 *
 * Client component for explore page implementing the new design:
 * - Progressive rendering: header/pills paint instantly, grid after data fetch
 * - Unified ExploreTrackerCard with Intelligence Recipe block
 * - Client-side search and category filtering
 * - Following shelf for authenticated users
 * - Bottom CTA with auth-aware messaging
 */

import { useEffect, useState, useMemo } from "react";
import { ExploreTrackerCard } from "@/components/explore/ExploreTrackerCard";
import type { ExploreTrackerData } from "@/components/explore/ExploreTrackerCard";
import { ExploreHeader } from "@/components/explore/ExploreHeader";
import { CategoryPills } from "@/components/explore/CategoryPills";
import { FollowingShelf } from "@/components/explore/FollowingShelf";
import { BottomCTA } from "@/components/explore/BottomCTA";
import { trackExplorePageViewed } from "@/lib/analytics";
import { createBrowserClient } from "@/lib/supabase/browser";

export function ExploreContent() {
  const [trackers, setTrackers] = useState<ExploreTrackerData[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [followedTrackers, setFollowedTrackers] = useState<ExploreTrackerData[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);

        // Phase 1: Public data (renders grid)
        const curatedRes = await fetch("/api/explore/curated");
        if (!curatedRes.ok) {
          throw new Error("Failed to fetch curated trackers");
        }
        const curatedData = await curatedRes.json();
        setTrackers(curatedData.data.trackers);
        setCategories(curatedData.data.categories);
        setLoading(false); // Grid is now paintable

        // Phase 2: Auth-dependent data (renders shelf)
        const supabase = createBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setIsAuthenticated(!!user);

        if (user) {
          const followedRes = await fetch("/api/explore/followed");
          if (followedRes.ok) {
            const followedData = await followedRes.json();
            if (followedData.success) {
              setFollowedTrackers(followedData.data.trackers);
            }
          }
        }

        // Analytics
        let followedCount = 0;
        if (user) {
          const { count } = await supabase
            .from("user_tracker_subscriptions")
            .select("*", { count: "exact", head: true })
            .eq("user_id", user.id);
          followedCount = count ?? 0;
        }

        trackExplorePageViewed({
          user_id: user?.id,
          is_authenticated: !!user,
          followed_count: followedCount,
        });
      } catch (err) {
        console.error("Error loading explore page:", err);
        setError(err instanceof Error ? err.message : "An error occurred");
        setLoading(false);
      }
    }

    load();
  }, []);

  // Client-side filtering
  const filteredTrackers = useMemo(() => {
    let result = trackers;

    if (activeCategory !== "All") {
      result = result.filter((t) => t.template_category === activeCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          (t.settings as { topics?: string[] })?.topics?.some((topic) =>
            topic.toLowerCase().includes(q)
          )
      );
    }

    return result;
  }, [trackers, activeCategory, searchQuery]);

  if (loading) {
    return (
      <div
        className="flex min-h-[400px] items-center justify-center"
        data-testid="explore-loading"
      >
        <p className="text-muted-foreground">Loading explore page...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="flex min-h-[400px] items-center justify-center"
        data-testid="explore-error"
      >
        <p className="text-destructive">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="explore-loaded">
      <ExploreHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isAuthenticated={isAuthenticated}
      />

      <CategoryPills
        categories={categories}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
      />

      {isAuthenticated && followedTrackers.length > 0 && (
        <FollowingShelf trackers={followedTrackers} />
      )}

      <section data-testid="explore-tracker-grid">
        {filteredTrackers.length === 0 ? (
          <p
            data-testid="explore-grid-empty"
            className="py-8 text-center text-muted-foreground"
          >
            {searchQuery
              ? "No trackers match your search."
              : "No trackers in this category yet."}
          </p>
        ) : (
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {filteredTrackers.map((tracker) => (
              <ExploreTrackerCard key={tracker.id} tracker={tracker} />
            ))}
          </div>
        )}
      </section>

      <BottomCTA isAuthenticated={isAuthenticated} />
    </div>
  );
}
