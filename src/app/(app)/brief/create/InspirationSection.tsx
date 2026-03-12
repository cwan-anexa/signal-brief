"use client";

import { useState, useEffect } from "react";
import { InspirationCard } from "@/app/(app)/onboarding/InspirationCard";
import { getRecommendedCategories } from "@/lib/onboarding/watch-recommendations";

interface CuratedTracker {
  id: string;
  title: string;
  description: string | null;
  template_category: string | null;
  last_brief_delivery_generated_at: string | null;
}

export interface InspirationSectionProps {
  watchCount: number;
  profileIndustry: string | null;
  onUseThis: (watchFor: string, whyItMatters: string) => void;
}

export function InspirationSection({
  watchCount,
  profileIndustry,
  onUseThis,
}: InspirationSectionProps) {
  const isNewUser = watchCount <= 5;
  const [isExpanded, setIsExpanded] = useState(isNewUser);
  const [cards, setCards] = useState<CuratedTracker[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  useEffect(() => {
    if (!isExpanded || hasFetched) return;

    const fetchCards = async () => {
      setIsLoading(true);
      try {
        const res = await fetch("/api/explore/curated");
        if (!res.ok) throw new Error("Failed to fetch");

        const data = await res.json();
        if (!data.success) throw new Error(data.error ?? "Unknown error");

        const recommendedCategories = getRecommendedCategories(profileIndustry);
        const filtered = data.data.trackers.filter(
          (tracker: CuratedTracker) =>
            tracker.template_category &&
            recommendedCategories.includes(tracker.template_category)
        );

        setCards(filtered.slice(0, 3));
      } catch (error) {
        console.error("Failed to fetch inspiration cards:", error);
        setCards([]);
      } finally {
        setIsLoading(false);
        setHasFetched(true);
      }
    };

    fetchCards();
  }, [isExpanded, hasFetched, profileIndustry]);

  if (isNewUser && isLoading && cards.length === 0) {
    return null;
  }

  if (hasFetched && cards.length === 0 && isExpanded) {
    return null;
  }

  return (
    <div data-testid="inspiration-section">
      {!isExpanded ? (
        <div className="text-center py-2">
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors underline"
            data-testid="inspiration-expand-button"
          >
            Need ideas? Browse brief templates ›
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4 my-4">
            <div className="flex-1 border-t border-border"></div>
            <div className="text-xs font-medium uppercase text-muted-foreground">
              Need inspiration?
            </div>
            <div className="flex-1 border-t border-border"></div>
          </div>

          {isLoading ? (
            <div className="text-sm text-muted-foreground text-center py-4">
              Loading templates...
            </div>
          ) : (
            <div className="space-y-3" data-testid="inspiration-cards">
              {cards.map((tracker) => (
                <InspirationCard
                  key={tracker.id}
                  tracker={{
                    id: tracker.id,
                    title: tracker.title,
                    description: tracker.description,
                    template_category: tracker.template_category,
                    latestDigest: tracker.last_brief_delivery_generated_at
                      ? { created_at: tracker.last_brief_delivery_generated_at }
                      : null,
                  }}
                  onUseThis={onUseThis}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
