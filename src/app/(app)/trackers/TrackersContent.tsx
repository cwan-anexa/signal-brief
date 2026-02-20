"use client";

/**
 * TrackersContent Component
 *
 * Client component that fetches and displays:
 * - User's custom trackers (with status indicators)
 * - Followed curated trackers
 * - Overview stats (limits, slots, credits)
 *
 * Uses SWR for data fetching with:
 * - Conditional polling (3s interval only while a digest is generating)
 * - Auto-deduplication of concurrent requests
 * - Instant optimistic invalidation via mutate() after generate actions
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import useSWR from "swr";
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

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function hasInFlightGeneration(data: { data: TrackersPageData } | undefined): boolean {
  if (!data?.data) return false;
  return data.data.user_trackers.some(
    (t) => t.digestStatus === "processing" || t.digestStatus === "pending"
  );
}

export function TrackersContent() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();

  const {
    data: result,
    error,
    isLoading,
    mutate,
  } = useSWR(
    // Only start fetching once Clerk auth is resolved and user is signed in
    isLoaded && isSignedIn ? "/api/trackers/status" : null,
    fetcher,
    {
      // Poll every 3s only while a digest is generating; stop automatically when done
      refreshInterval: (data) => (hasInFlightGeneration(data) ? 3000 : 0),
      // Don't re-fetch on window focus — avoids surprise refetches mid-interaction
      revalidateOnFocus: false,
    }
  );

  const data: TrackersPageData | null = result?.success ? result.data : null;

  // Redirect unauthenticated users
  React.useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push(routes.login());
    }
  }, [isLoaded, isSignedIn, router]);

  // Track page view once on initial data load (not on every SWR poll)
  const trackedRef = React.useRef(false);
  React.useEffect(() => {
    if (!data || trackedRef.current) return;
    trackedRef.current = true;
    trackTrackersPageViewed({
      user_id: data.user_id,
      custom_tracker_count: data.user_trackers.length,
      followed_tracker_count: data.followed_trackers.length,
      subscription_tier: data.subscription_tier,
      daily_slots_used: data.daily_slots_used,
      weekly_slots_used: data.weekly_slots_used,
      credits_remaining: data.tier_limits.flex_credits,
    });
  }, [data]);

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = React.useState<{
    open: boolean;
    type: "delete" | "unfollow";
    tracker: TrackerStatus | null;
    isLoading: boolean;
  }>({ open: false, type: "delete", tracker: null, isLoading: false });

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

  const handleDelete = (tracker: TrackerStatus) => {
    setConfirmDialog({ open: true, type: "delete", tracker, isLoading: false });
  };

  const handleUnfollow = (tracker: TrackerStatus) => {
    setConfirmDialog({ open: true, type: "unfollow", tracker, isLoading: false });
  };

  const handleConfirmAction = async () => {
    if (!confirmDialog.tracker) return;
    setConfirmDialog((prev) => ({ ...prev, isLoading: true }));

    try {
      if (confirmDialog.type === "delete") {
        const response = await fetch(`/api/trackers/${confirmDialog.tracker.id}`, {
          method: "DELETE",
        });

        if (!response.ok) throw new Error("Failed to delete tracker");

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

        if (!response.ok) throw new Error("Failed to unfollow tracker");

        trackTrackerUnfollowedFromTrackers({
          tracker_id: confirmDialog.tracker.id,
          tracker_title: confirmDialog.tracker.title,
          category: confirmDialog.tracker.template_category ?? "Uncategorized",
        });
      }

      setConfirmDialog({ open: false, type: "delete", tracker: null, isLoading: false });
      await mutate(); // revalidate after delete/unfollow
    } catch (err) {
      setConfirmDialog((prev) => ({ ...prev, isLoading: false }));
      console.error(`${confirmDialog.type} error:`, err);
    }
  };

  if (!isLoaded || isLoading) {
    return (
      <div className="flex items-center justify-center py-12" data-testid="trackers-loading">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading watches...</p>
        </div>
      </div>
    );
  }

  if (error || (result && !result.success)) {
    return (
      <div className="text-center py-12" data-testid="trackers-error">
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>
            Error: {error?.message ?? result?.error ?? "Failed to fetch trackers"}
          </AlertDescription>
        </Alert>
        <Button onClick={() => mutate()}>Retry</Button>
      </div>
    );
  }

  if (!data) {
    return null;
  }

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
      />

      {/* My Custom Trackers Section */}
      <TrackerSection
        title="My Custom Watches"
        count={data.user_trackers.length}
        action={
          <Button asChild>
            <Link href={routes.watchCreate()}>Create Watch</Link>
          </Button>
        }
      >
        {data.user_trackers.length === 0 ? (
          <EmptyState
            icon="📊"
            title="No custom watches yet"
            description="Create a custom watch to stay updated on topics that matter to you"
            action={
              <Button asChild>
                <Link href={routes.watchCreate()}>Create Watch</Link>
              </Button>
            }
          />
        ) : (
          <TrackerGrid>
            {data.user_trackers.map((tracker) => (
              <StatusTrackerCard
                key={tracker.id}
                tracker={tracker}
                variant="user"
                availableCredits={data.tier_limits.flex_credits}
                onDelete={handleDelete}
                onDigestView={handleDigestView}
                onGenerateComplete={() => mutate()}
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
          <Button asChild variant="outline">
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
              <Button asChild>
                <Link href="/explore">Browse Watches</Link>
              </Button>
            }
          />
        ) : (
          <TrackerGrid>
            {data.followed_trackers.map((tracker) => (
              <StatusTrackerCard
                key={tracker.id}
                tracker={tracker}
                variant="curated"
                availableCredits={data.tier_limits.flex_credits}
                onUnfollow={handleUnfollow}
                onDigestView={handleDigestView}
                onGenerateComplete={() => mutate()}
              />
            ))}
          </TrackerGrid>
        )}
      </TrackerSection>

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => {
          if (!open) setConfirmDialog((prev) => ({ ...prev, open: false }));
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
      <p className="mb-6 text-sm text-muted-foreground max-w-md">{description}</p>
      {action}
    </div>
  );
}
