"use client";

/**
 * CuratedTrackerDetail Component
 *
 * @deprecated This client component is no longer used by the page route.
 * The explore/[id]/page.tsx now server-renders all content directly.
 * This file is retained only because existing tests cover it.
 * Interactive elements have been extracted to ExploreDetailActions.tsx.
 *
 * Original client component — fetches data via useEffect.
 * Crawlers saw "Loading tracker..." with this approach, which is why
 * the page was refactored to server-render.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CloneBriefConfigModal } from "@/components/explore/CloneBriefConfigModal";
import { FollowButton } from "@/components/FollowButton";
import { ShareButton } from "@/components/ShareButton";
import { BriefContentBody } from "@/components/brief";
import { trackCuratedBriefViewed, trackBriefCloned } from "@/lib/analytics";
import type { Database } from "@/lib/db/types";
import type { SubscriptionTier } from "@/lib/tier/limits";
import type { BriefDeliveryResponse } from "@/contracts/digest";
import { createBrowserClient } from "@/lib/supabase/browser";
import { routes } from "@/lib/routing";

type Tracker = Database["public"]["Tables"]["briefs"]["Row"];
type Digest = Database["public"]["Tables"]["brief_deliveries"]["Row"];

interface CuratedBriefConfigDetailProps {
  briefConfigId: string;
  action?: string;
}

export function CuratedBriefConfigDetail({
  briefConfigId,
  action,
}: CuratedBriefConfigDetailProps) {
  const router = useRouter();
  const { userId, isLoaded } = useAuth();
  const [tracker, setTracker] = useState<Tracker | null>(null);
  const [latestDigest, setLatestDigest] = useState<Digest | null>(null);
  const [digestResponse, setDigestResponse] =
    useState<BriefDeliveryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // User state for clone functionality
  const [userTier, setUserTier] = useState<SubscriptionTier>("free");
  const [currentTrackerCount, setCurrentTrackerCount] = useState(0);
  const [userTrackers, setUserTrackers] = useState<Tracker[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);

  const isAuthenticated = !!userId;

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);

        // Fetch tracker details
        const res = await fetch(`/api/explore/${briefConfigId}`);
        if (!res.ok) {
          if (res.status === 404) {
            throw new Error("Tracker not found");
          }
          throw new Error("Failed to fetch tracker");
        }

        const data = await res.json();
        setTracker(data.data.tracker);
        setLatestDigest(data.data.latestDigest);
        setDigestResponse(data.data.digestResponse);

        let userIsFollowing = false;

        if (userId) {
          // Get user's briefs and tier
          const trackersRes = await fetch("/api/briefs");
          if (trackersRes.ok) {
            const trackersData = await trackersRes.json();
            setUserTier(trackersData.data.limits.tier);
            setCurrentTrackerCount(trackersData.data.limits.used);
            setUserTrackers(trackersData.data.trackers);
          }

          // Check if user is following this tracker
          const supabase = createBrowserClient();
          const { data: subscription } = await supabase
            .from("user_brief_subscriptions")
            .select("id")
            .eq("user_id", userId)
            .eq("brief_id", briefConfigId)
            .single();

          userIsFollowing = !!subscription;
          setIsFollowing(userIsFollowing);
        }

        // Track curated tracker view
        trackCuratedBriefViewed({
          brief_id: data.data.tracker.id,
          brief_title: data.data.tracker.title,
          category: data.data.tracker.template_category ?? "Uncategorized",
          is_followed: userIsFollowing,
          has_digest: !!data.data.latestDigest,
        });
      } catch (err) {
        console.error("Error fetching tracker details:", err);
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [briefConfigId, userId, isLoaded]);

  const handleClone = async (data: {
    title?: string;
    replaceTrackerId?: string;
  }) => {
    if (!tracker) return;

    try {
      const res = await fetch(`/api/explore/${briefConfigId}/clone`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error ?? "Failed to clone tracker");
      }

      const result = await res.json();
      const clonedTracker = result.data.tracker;

      // Track clone action
      trackBriefCloned({
        brief_id: tracker.id,
        brief_title: tracker.title,
        category: tracker.template_category ?? "Uncategorized",
        schedule: clonedTracker.schedule ?? "manual",
        customized_title: !!(data.title && data.title !== tracker.title),
        customized_topics: false, // No topic customization in enriched format
        is_replacement: !!data.replaceTrackerId,
      });

      // Redirect to the briefs page after cloning
      router.push(routes.briefs());
    } catch (err) {
      console.error("Error cloning tracker:", err);
      throw err;
    }
  };

  if (loading) {
    return (
      <div
        className="flex min-h-[400px] items-center justify-center"
        data-testid="curated-brief-detail-loading"
      >
        <p className="text-muted-foreground">Loading tracker...</p>
      </div>
    );
  }

  if (error || !tracker) {
    return (
      <div className="space-y-4" data-testid="curated-brief-detail-error">
        <div className="flex items-center gap-2">
          <Link href="/explore">
            <Button variant="ghost" size="sm">
              ← Back to Explore
            </Button>
          </Link>
        </div>
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error ?? "Tracker not found"}</AlertDescription>
        </Alert>
      </div>
    );
  }

  // Calculate total sources for digest body
  const totalSources = digestResponse
    ? digestResponse.signals.reduce((acc, dev) => acc + dev.sources.length, 0)
    : 0;

  return (
    <div className="space-y-8" data-testid="curated-brief-detail-loaded">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Link href="/explore">
            <Button variant="ghost" size="sm">
              ← Back to Explore
            </Button>
          </Link>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 space-y-2">
            <h1 className="text-3xl font-bold">{tracker.title}</h1>
            <p className="text-lg text-muted-foreground">
              {tracker.template_outcome ?? tracker.description}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <FollowButton
              briefConfigId={briefConfigId}
              trackerTitle={tracker.title}
              trackerCategory={tracker.template_category ?? "Uncategorized"}
              source="detail_page"
            />
            {latestDigest && (
              <ShareButton
                briefId={latestDigest.id}
                storyCount={digestResponse?.signals.length ?? 0}
              />
            )}
            {isAuthenticated ? (
              <CloneBriefConfigModal
                tracker={tracker}
                userTier={userTier}
                currentTrackerCount={currentTrackerCount}
                userTrackers={userTrackers}
                onClone={handleClone}
              />
            ) : (
              <Button asChild>
                <Link href="/auth/sign-in">Sign in to Clone</Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Category */}
      {tracker.template_category && (
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{tracker.template_category}</Badge>
        </div>
      )}

      {/* Latest brief - using BriefContentBody component */}
      {digestResponse ? (
        <BriefContentBody
          digest={digestResponse}
          viewContext={
            isAuthenticated
              ? {
                  mode: "authenticated",
                  onBack: () => router.push(routes.explore()),
                }
              : { mode: "anonymous" }
          }
          trackerDescription={
            tracker.template_outcome ?? tracker.description ?? undefined
          }
          totalSources={totalSources}
        />
      ) : (
        <Alert data-testid="brief-delivery-content-error">
          <AlertTitle>No brief available</AlertTitle>
          <AlertDescription>
            This brief hasn&apos;t been generated yet. Check back soon!
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
