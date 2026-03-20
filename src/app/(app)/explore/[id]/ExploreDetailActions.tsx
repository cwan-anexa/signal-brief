"use client";

/**
 * ExploreDetailActions — client island for interactive elements
 *
 * Handles auth-dependent interactions: follow, share, clone.
 * Receives static props from the server-rendered parent page.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CloneBriefConfigModal } from "@/components/explore/CloneBriefConfigModal";
import { FollowButton } from "@/components/FollowButton";
import { ShareButton } from "@/components/ShareButton";
import { trackBriefCloned } from "@/lib/analytics";
import { routes } from "@/lib/routing";
import type { Database } from "@/lib/db/types";
import type { SubscriptionTier } from "@/lib/tier/limits";

type Tracker = Database["public"]["Tables"]["briefs"]["Row"];

interface ExploreDetailActionsProps {
  tracker: Tracker;
  latestDigestId: string | null;
  signalCount: number;
}

export function ExploreDetailActions({
  tracker,
  latestDigestId,
  signalCount,
}: ExploreDetailActionsProps) {
  const router = useRouter();
  const { userId } = useAuth();

  const [userTier, setUserTier] = useState<SubscriptionTier>("free");
  const [currentTrackerCount, setCurrentTrackerCount] = useState(0);
  const [userTrackers, setUserTrackers] = useState<Tracker[]>([]);
  const [brieFetched, setBriefFetched] = useState(false);

  // Lazy-fetch user brief data only when CloneBriefConfigModal is about to open
  async function ensureUserBriefData() {
    if (brieFetched || !userId) return;
    const res = await fetch("/api/briefs");
    if (res.ok) {
      const data = await res.json();
      setUserTier(data.data.limits.tier);
      setCurrentTrackerCount(data.data.limits.used);
      setUserTrackers(data.data.trackers);
      setBriefFetched(true);
    }
  }

  async function handleClone(data: {
    title?: string;
    replaceTrackerId?: string;
  }) {
    const res = await fetch(`/api/explore/${tracker.id}/clone`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error ?? "Failed to clone tracker");
    }

    const result = await res.json();
    const clonedTracker = result.data.tracker;

    trackBriefCloned({
      brief_id: tracker.id,
      brief_title: tracker.title,
      category: tracker.template_category ?? "Uncategorized",
      schedule: clonedTracker.schedule ?? "manual",
      customized_title: !!(data.title && data.title !== tracker.title),
      customized_topics: false,
      is_replacement: !!data.replaceTrackerId,
    });

    router.push(routes.briefs());
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <FollowButton
        briefConfigId={tracker.id}
        trackerTitle={tracker.title}
        trackerCategory={tracker.template_category ?? "Uncategorized"}
        source="detail_page"
      />
      {latestDigestId && (
        <ShareButton briefId={latestDigestId} storyCount={signalCount} />
      )}
      {userId ? (
        <div onMouseEnter={ensureUserBriefData} onFocus={ensureUserBriefData}>
          <CloneBriefConfigModal
            tracker={tracker}
            userTier={userTier}
            currentTrackerCount={currentTrackerCount}
            userTrackers={userTrackers}
            onClone={handleClone}
          />
        </div>
      ) : (
        <Button asChild>
          <Link href="/sign-in">Sign in to Clone</Link>
        </Button>
      )}
    </div>
  );
}
