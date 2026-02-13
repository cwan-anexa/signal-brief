"use client";

import Link from "next/link";
import { ExploreTrackerCard } from "./ExploreTrackerCard";
import type { ExploreTrackerData } from "./ExploreTrackerCard";

interface FollowingShelfProps {
  trackers: ExploreTrackerData[];
}

export function FollowingShelf({ trackers }: FollowingShelfProps) {
  return (
    <section className="space-y-4" data-testid="following-shelf">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          Following ({trackers.length})
        </h2>
        <Link
          href="/trackers"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          data-testid="following-shelf-view-all"
        >
          View All
        </Link>
      </div>

      <div
        className="overflow-x-auto pr-8 snap-x snap-mandatory"
        data-testid="following-shelf-scroll"
      >
        <div className="flex gap-4">
          {trackers.map((tracker) => (
            <div key={tracker.id} className="min-w-[300px] snap-start">
              <ExploreTrackerCard tracker={tracker} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
