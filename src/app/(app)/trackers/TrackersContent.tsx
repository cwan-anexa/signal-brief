"use client";

/**
 * TrackersContent Component (Day 3 Implementation)
 *
 * Client component that fetches and displays:
 * - User's custom trackers (with status indicators)
 * - Followed curated trackers
 * - Overview stats (limits, slots, credits)
 *
 * Provides actions:
 * - Change schedule (via SlotAssignmentDialog)
 * - Unfollow curated tracker
 * - Delete custom tracker
 * - Generate manual digest
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  StatusTrackerCard,
  WatchesHeader,
  TrackerSection,
  TrackerGrid,
} from "@/components/tracker";
import { ConfirmDialog } from "@/components/tracker/ConfirmDialog";
import {
  trackTrackersPageViewed,
  trackDigestOpenedFromTrackers,
  trackTrackerDeleted,
  trackTrackerUnfollowedFromTrackers,
} from "@/lib/analytics";
import type { TrackersPageData, TrackerStatus } from "./types";
import { routes } from "@/lib/routing";

/**
 * Sort trackers: unread first, then by recency
 */
function sortUnreadFirst(trackers: TrackerStatus[]): TrackerStatus[] {
  return [...trackers].sort((a, b) => {
    // Sort by unread count (descending)
    const aUnread = a.unread_development_count > 0 ? 1 : 0;
    const bUnread = b.unread_development_count > 0 ? 1 : 0;
    if (bUnread !== aUnread) return bUnread - aUnread;

    // Then by last digest generation time (descending)
    const aTime = a.last_digest_generated_at ? new Date(a.last_digest_generated_at).getTime() : 0;
    const bTime = b.last_digest_generated_at ? new Date(b.last_digest_generated_at).getTime() : 0;
    return bTime - aTime;
  });
}

export function TrackersContent() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const [data, setData] = React.useState<TrackersPageData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = React.useState<{
    open: boolean;
    type: "delete" | "unfollow";
    tracker: TrackerStatus | null;
    isLoading: boolean;
  }>({ open: false, type: "delete", tracker: null, isLoading: false });

  // Fetch trackers data
  const fetchTrackers = React.useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const response = await fetch("/api/trackers/status");

      if (!response.ok) {
        if (response.status === 401) {
          router.push(routes.login());
          return;
        }
        throw new Error("Failed to fetch trackers");
      }

      const result = await response.json();

      if (result.success) {
        setData(result.data);

        // Track page view after successful data fetch
        trackTrackersPageViewed({
          user_id: result.data.user_id,
          custom_tracker_count: result.data.user_trackers.length,
          followed_tracker_count: result.data.followed_trackers.length,
          subscription_tier: result.data.subscription_tier,
          daily_slots_used: result.data.daily_slots_used,
          weekly_slots_used: result.data.weekly_slots_used,
          credits_remaining: result.data.tier_limits.flex_credits,
        });
      } else {
        throw new Error(result.error || "Failed to fetch trackers");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [router]);

  const refreshTrackers = React.useCallback(() => fetchTrackers(true), [fetchTrackers]);

  React.useEffect(() => {
    // Wait for Clerk auth to load before fetching
    if (!isLoaded) return;

    // Redirect to login if not signed in
    if (!isSignedIn) {
      router.push(routes.login());
      return;
    }

    fetchTrackers();
  }, [isLoaded, isSignedIn, fetchTrackers, router]);

  // Handle unfollow curated tracker
  const handleUnfollow = (tracker: TrackerStatus) => {
    setConfirmDialog({ open: true, type: "unfollow", tracker, isLoading: false });
  };

  // Handle digest view
  const handleDigestView = (tracker: TrackerStatus) => {
    if (!tracker.last_digest_id) return;

    trackDigestOpenedFromTrackers({
      tracker_id: tracker.id,
      digest_id: tracker.last_digest_id,
      tracker_type: tracker.owner_user_id ? "custom" : "curated",
      unread_count: tracker.unread_development_count,
      cadence: tracker.cadence as "daily" | "weekly" | "manual",
    });
  };

  // Handle delete custom tracker
  const handleDelete = (tracker: TrackerStatus) => {
    setConfirmDialog({ open: true, type: "delete", tracker, isLoading: false });
  };

  // Handle confirmation action (delete or unfollow)
  const handleConfirmAction = async () => {
    if (!confirmDialog.tracker) return;
    setConfirmDialog(prev => ({ ...prev, isLoading: true }));

    try {
      if (confirmDialog.type === "delete") {
        const response = await fetch(`/api/trackers/${confirmDialog.tracker.id}`, {
          method: "DELETE",
        });

        if (!response.ok) {
          throw new Error("Failed to delete tracker");
        }

        // Track deletion
        trackTrackerDeleted({
          tracker_id: confirmDialog.tracker.id,
          cadence: confirmDialog.tracker.cadence as "daily" | "weekly" | "manual",
          had_digests: !!confirmDialog.tracker.last_digest_id,
          source: "trackers_page",
        });
      } else {
        const response = await fetch(`/api/explore/${confirmDialog.tracker.id}/follow`, {
          method: "DELETE",
        });

        if (!response.ok) {
          throw new Error("Failed to unfollow tracker");
        }

        // Track unfollow action
        trackTrackerUnfollowedFromTrackers({
          tracker_id: confirmDialog.tracker.id,
          tracker_title: confirmDialog.tracker.title,
          category: confirmDialog.tracker.template_category ?? "Uncategorized",
        });
      }

      setConfirmDialog({ open: false, type: "delete", tracker: null, isLoading: false });
      await fetchTrackers();
    } catch (err) {
      setConfirmDialog(prev => ({ ...prev, isLoading: false }));
      console.error(`${confirmDialog.type} error:`, err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12" data-testid="trackers-loading">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading watches...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12" data-testid="trackers-error">
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>Error: {error}</AlertDescription>
        </Alert>
        <Button onClick={() => fetchTrackers()} className="h-11 md:h-9">Retry</Button>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  // Sort trackers: unread first, then by recency
  const sortedUserTrackers = sortUnreadFirst(data.user_trackers);
  const sortedFollowedTrackers = sortUnreadFirst(data.followed_trackers);

  // Compute watches with new signals for header status line
  const watchesWithNewSignals = [...data.user_trackers, ...data.followed_trackers]
    .filter((t) => t.unread_development_count > 0)
    .map((t) => ({ id: t.id, title: t.title, digestId: t.last_digest_id }));

  return (
    <div className="space-y-8" data-testid="trackers-loaded">
      {/* Page Header with inline stats */}
      <WatchesHeader
        userTrackersCount={data.user_trackers.length}
        dailyAutomationCount={data.daily_slots_used}
        weeklyAutomationCount={data.weekly_slots_used}
        flexCreditsRemaining={data.tier_limits.flex_credits}
        tierLimits={data.tier_limits}
        subscriptionTier={data.subscription_tier}
        watchesWithNewSignals={watchesWithNewSignals}
      />

      {/* My Custom Trackers Section */}
      <TrackerSection
        title="My Custom Watches"
        count={data.user_trackers.length}
      >
        {data.user_trackers.length === 0 ? (
          <EmptyState
            icon="📊"
            title="No custom watches yet"
            description="Create a custom watch to stay updated on topics that matter to you"
            action={
              <Button asChild className="h-11 md:h-9">
                <Link href="/tracker/create">Create Watch</Link>
              </Button>
            }
          />
        ) : (
          <TrackerGrid>
            {sortedUserTrackers.map((tracker) => (
              <StatusTrackerCard
                key={tracker.id}
                tracker={tracker}
                variant="user"
                availableCredits={data.tier_limits.flex_credits}
                onDelete={handleDelete}
                onDigestView={handleDigestView}
                onGenerateComplete={refreshTrackers}
              />
            ))}
          </TrackerGrid>
        )}
      </TrackerSection>

      {/* Following Curated Trackers Section */}
      <TrackerSection
        title="Following Curated Watches"
        count={data.followed_trackers.length}
        action={
          <Button asChild variant="outline" className="h-11 md:h-9">
            <Link href="/explore">Browse Watches</Link>
          </Button>
        }
      >
        {data.followed_trackers.length === 0 ? (
          <EmptyState
            icon="🌐"
            title="Not following any curated watches"
            description="Browse expert-curated watches to stay informed on key topics"
            action={
              <Button asChild className="h-11 md:h-9">
                <Link href="/explore">Browse Watches</Link>
              </Button>
            }
          />
        ) : (
          <TrackerGrid>
            {sortedFollowedTrackers.map((tracker) => (
              <StatusTrackerCard
                key={tracker.id}
                tracker={tracker}
                variant="curated"
                availableCredits={data.tier_limits.flex_credits}
                onUnfollow={handleUnfollow}
                onDigestView={handleDigestView}
                onGenerateComplete={refreshTrackers}
              />
            ))}
          </TrackerGrid>
        )}
      </TrackerSection>

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => {
          if (!open) setConfirmDialog(prev => ({ ...prev, open: false }));
        }}
        title={confirmDialog.type === "delete" ? "Delete Watch" : "Unfollow Watch"}
        description={
          confirmDialog.type === "delete"
            ? `Are you sure you want to delete "${confirmDialog.tracker?.title}"? This action cannot be undone and all brief history will be lost.`
            : `Are you sure you want to unfollow "${confirmDialog.tracker?.title}"? You can follow it again later from the Explore page.`
        }
        confirmLabel={confirmDialog.type === "delete" ? "Delete" : "Unfollow"}
        confirmVariant="destructive"
        onConfirm={handleConfirmAction}
        isLoading={confirmDialog.isLoading}
      />
    </div>
  );
}

/**
 * EmptyState Component
 *
 * Reusable empty state for tracker sections.
 */
function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: string;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
      <div className="mb-4 text-5xl">{icon}</div>
      <h3 className="mb-2 text-lg font-semibold">{title}</h3>
      <p className="mb-6 text-sm text-muted-foreground max-w-md">
        {description}
      </p>
      {action}
    </div>
  );
}
