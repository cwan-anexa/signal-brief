"use client";

/**
 * CuratedTrackerDetail Component
 *
 * Client component for curated tracker detail page.
 * Fetches and displays tracker details with latest digest.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CloneTrackerModal } from "@/components/explore/CloneTrackerModal";
import { FollowButton } from "@/components/FollowButton";
import { ShareButton } from "@/components/ShareButton";
import { trackCuratedTrackerViewed, trackTrackerCloned } from "@/lib/analytics";
import type { Database } from "@/lib/db/types";
import type { SubscriptionTier } from "@/lib/tier/limits";
import { createBrowserClient } from "@/lib/supabase/browser";

type Tracker = Database["public"]["Tables"]["trackers"]["Row"];
type Digest = Database["public"]["Tables"]["digests"]["Row"];

interface CuratedTrackerDetailProps {
  trackerId: string;
  action?: string;
}

export function CuratedTrackerDetail({
  trackerId,
  action,
}: CuratedTrackerDetailProps) {
  const router = useRouter();
  const [tracker, setTracker] = useState<Tracker | null>(null);
  const [latestDigest, setLatestDigest] = useState<Digest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // User state for clone functionality
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userTier, setUserTier] = useState<SubscriptionTier>("free");
  const [currentTrackerCount, setCurrentTrackerCount] = useState(0);
  const [userTrackers, setUserTrackers] = useState<Tracker[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);

        // Fetch tracker details
        const res = await fetch(`/api/explore/${trackerId}`);
        if (!res.ok) {
          if (res.status === 404) {
            throw new Error("Tracker not found");
          }
          throw new Error("Failed to fetch tracker");
        }

        const data = await res.json();
        setTracker(data.data.tracker);
        setLatestDigest(data.data.latestDigest);

        // Check authentication for clone functionality
        const supabase = createBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        let userIsFollowing = false;

        if (user) {
          setIsAuthenticated(true);

          // Get user's trackers and tier
          const trackersRes = await fetch("/api/trackers");
          if (trackersRes.ok) {
            const trackersData = await trackersRes.json();
            setUserTier(trackersData.data.limits.tier);
            setCurrentTrackerCount(trackersData.data.limits.used);
            setUserTrackers(trackersData.data.trackers);
          }

          // Check if user is following this tracker
          const { data: subscription } = await supabase
            .from("user_tracker_subscriptions")
            .select("id")
            .eq("user_id", user.id)
            .eq("tracker_id", trackerId)
            .single();

          userIsFollowing = !!subscription;
          setIsFollowing(userIsFollowing);
        }

        // Track curated tracker view
        trackCuratedTrackerViewed({
          tracker_id: data.data.tracker.id,
          tracker_title: data.data.tracker.title,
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
  }, [trackerId]);

  const handleClone = async (data: {
    title?: string;
    topics?: string[];
    replaceTrackerId?: string;
  }) => {
    if (!tracker) return;

    try {
      const res = await fetch(`/api/explore/${trackerId}/clone`, {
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

      // Get default topics for comparison
      const settings = tracker.settings as { topics?: string[] };
      const defaultTopics = settings.topics ?? [];

      // Track clone action
      trackTrackerCloned({
        tracker_id: tracker.id,
        tracker_title: tracker.title,
        category: tracker.template_category ?? "Uncategorized",
        schedule: clonedTracker.schedule ?? "manual",
        customized_title: !!(data.title && data.title !== tracker.title),
        customized_topics: !!(
          data.topics &&
          JSON.stringify(data.topics) !== JSON.stringify(defaultTopics)
        ),
        is_replacement: !!data.replaceTrackerId,
      });

      // Redirect to the new tracker
      router.push(`/trackers/${clonedTracker.id}`);
    } catch (err) {
      console.error("Error cloning tracker:", err);
      throw err;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center" data-testid="curated-tracker-detail-loading">
        <p className="text-muted-foreground">Loading tracker...</p>
      </div>
    );
  }

  if (error || !tracker) {
    return (
      <div className="space-y-4" data-testid="curated-tracker-detail-error">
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

  const settings = tracker.settings as { topics?: string[] };
  const topics = settings.topics ?? [];

  const digestContent = latestDigest?.content as
    | {
        summary?: string | {
          bottomLine?: string;
          whyItMatters?: string;
          actionNeeded?: string;
          whatToWatch?: string;
        };
        developments?: Array<{
          id?: string;
          title?: string;
          bullets?: string[];
          summary?: string[];
          whyItMatters?: string[];
        }>;
      }
    | null
    | undefined;

  return (
    <div className="space-y-8" data-testid="curated-tracker-detail-loaded">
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
              trackerId={trackerId}
              trackerTitle={tracker.title}
              trackerCategory={tracker.template_category ?? "Uncategorized"}
              source="detail_page"
            />
            {latestDigest && (
              <ShareButton
                digestId={latestDigest.id}
                storyCount={digestContent?.developments?.length ?? 0}
              />
            )}
            {isAuthenticated ? (
              <CloneTrackerModal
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

      {/* Topics */}
      <div className="flex flex-wrap gap-2">
        {tracker.template_category && (
          <Badge variant="secondary">{tracker.template_category}</Badge>
        )}
        {topics.map((topic) => (
          <Badge key={topic} variant="outline">
            {topic}
          </Badge>
        ))}
      </div>

      {/* Latest digest */}
      {latestDigest && digestContent ? (
        <div className="space-y-6" data-testid="digest-content-loaded">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Latest Brief</h2>
            <p className="text-sm text-muted-foreground">
              Generated: {new Date(latestDigest.created_at).toLocaleDateString()}
            </p>
          </div>

          {/* Summary */}
          {digestContent.summary && (
            <div className="rounded-lg border p-6">
              <h3 className="mb-4 text-lg font-semibold">Summary</h3>
              {typeof digestContent.summary === "string" ? (
                <p className="text-muted-foreground">{digestContent.summary}</p>
              ) : (
                <div className="space-y-3 text-sm text-muted-foreground">
                  {digestContent.summary.bottomLine && (
                    <div>
                      <p className="font-semibold text-foreground">Bottom Line</p>
                      <p>{digestContent.summary.bottomLine}</p>
                    </div>
                  )}
                  {digestContent.summary.whyItMatters && (
                    <div>
                      <p className="font-semibold text-foreground">Why It Matters</p>
                      <p>{digestContent.summary.whyItMatters}</p>
                    </div>
                  )}
                  {digestContent.summary.actionNeeded && (
                    <div>
                      <p className="font-semibold text-foreground">Action Needed</p>
                      <p>{digestContent.summary.actionNeeded}</p>
                    </div>
                  )}
                  {digestContent.summary.whatToWatch && (
                    <div>
                      <p className="font-semibold text-foreground">What to Watch</p>
                      <p>{digestContent.summary.whatToWatch}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Developments */}
          {digestContent.developments && digestContent.developments.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Key Developments</h3>
              {digestContent.developments.map((dev, idx) => (
                <div key={dev.id ?? idx} className="rounded-lg border p-6">
                  <h4 className="mb-3 text-lg font-semibold">{dev.title}</h4>

                  {dev.bullets && dev.bullets.length > 0 && (
                    <ul className="mb-3 space-y-1">
                      {dev.bullets.map((bullet, i) => (
                        <li key={i} className="text-sm text-muted-foreground">
                          • {bullet}
                        </li>
                      ))}
                    </ul>
                  )}

                  {dev.summary && dev.summary.length > 0 && (
                    <div className="mb-3">
                      <p className="mb-2 text-sm font-medium">Details:</p>
                      <ul className="space-y-1">
                        {dev.summary.map((item, i) => (
                          <li key={i} className="text-sm text-muted-foreground">
                            • {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {dev.whyItMatters && dev.whyItMatters.length > 0 && (
                    <div>
                      <p className="mb-2 text-sm font-medium">Why It Matters:</p>
                      <ul className="space-y-1">
                        {dev.whyItMatters.map((item, i) => (
                          <li key={i} className="text-sm text-muted-foreground">
                            • {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <Alert data-testid="digest-content-error">
          <AlertTitle>No digest available</AlertTitle>
          <AlertDescription>
            This tracker hasn't generated a digest yet. Check back soon!
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
