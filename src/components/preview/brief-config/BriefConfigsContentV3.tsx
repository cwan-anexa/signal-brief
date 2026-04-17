"use client";

/**
 * BriefConfigsContentV3 - Preview version with v3 design
 *
 * Features:
 * - Dynamic status line header (shows automation summary or new signals)
 * - Unread-first sorting
 * - Single-line card metrics
 * - Tappable cards with hover states
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  BriefConfigCard,
  BriefConfigSection,
  BriefConfigGrid,
} from "@/components/brief-config";
import { WatchesHeaderV3 } from "./WatchesHeaderV3";
import { BriefConfigCardV3 } from "./BriefConfigCardV3";
import { ConfirmDialog } from "@/components/brief-config/ConfirmDialog";
import {
  trackBriefsPageViewed,
  trackBriefDeliveryOpened,
  trackBriefDeleted,
  trackBriefUnfollowedFromBriefs,
} from "@/lib/analytics";
import type { BriefsPageData, BriefStatus } from "@/app/(app)/briefs/types";
import { routes } from "@/lib/routing";

/**
 * Sort trackers: unread first, then by recency
 */
function sortUnreadFirst(trackers: BriefStatus[]): BriefStatus[] {
  return [...trackers].sort((a, b) => {
    // Sort by unread count (descending)
    const aUnread = a.unread_signal_count > 0 ? 1 : 0;
    const bUnread = b.unread_signal_count > 0 ? 1 : 0;
    if (bUnread !== aUnread) return bUnread - aUnread;

    // Then by last digest generation time (descending)
    const aTime = a.last_brief_delivery_generated_at
      ? new Date(a.last_brief_delivery_generated_at).getTime()
      : 0;
    const bTime = b.last_brief_delivery_generated_at
      ? new Date(b.last_brief_delivery_generated_at).getTime()
      : 0;
    return bTime - aTime;
  });
}

export function BriefConfigsContentV3() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const [data, setData] = React.useState<BriefsPageData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = React.useState<{
    open: boolean;
    type: "delete" | "unfollow";
    tracker: BriefStatus | null;
    isLoading: boolean;
  }>({ open: false, type: "delete", tracker: null, isLoading: false });

  // Fetch trackers data
  const fetchTrackers = React.useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const response = await fetch("/api/briefs/status");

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
          trackBriefsPageViewed({
            user_id: result.data.user_id,
            custom_brief_count: result.data.user_briefs.length,
            followed_brief_count: result.data.followed_briefs.length,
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
    },
    [router],
  );

  const refreshTrackers = React.useCallback(
    () => fetchTrackers(true),
    [fetchTrackers],
  );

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
  const handleUnfollow = (tracker: BriefStatus) => {
    setConfirmDialog({
      open: true,
      type: "unfollow",
      tracker,
      isLoading: false,
    });
  };

  // Handle digest view
  const handleDigestView = (tracker: BriefStatus) => {
    if (!tracker.last_brief_delivery_id) return;

    trackBriefDeliveryOpened({
      brief_id: tracker.id,
      brief_delivery_id: tracker.last_brief_delivery_id,
      brief_type: tracker.owner_user_id ? "custom" : "curated",
      unread_count: tracker.unread_signal_count,
      cadence: tracker.cadence as "daily" | "weekly" | "manual",
    });
  };

  // Handle delete custom tracker
  const handleDelete = (tracker: BriefStatus) => {
    setConfirmDialog({ open: true, type: "delete", tracker, isLoading: false });
  };

  // Handle confirmation action (delete or unfollow)
  const handleConfirmAction = async () => {
    if (!confirmDialog.tracker) return;
    setConfirmDialog((prev) => ({ ...prev, isLoading: true }));

    try {
      if (confirmDialog.type === "delete") {
        const response = await fetch(
          `/api/briefs/${confirmDialog.tracker.id}`,
          {
            method: "DELETE",
          },
        );

        if (!response.ok) {
          throw new Error("Failed to delete brief");
        }

        // Track deletion
        trackBriefDeleted({
          brief_id: confirmDialog.tracker.id,
          cadence: confirmDialog.tracker.cadence as
            | "daily"
            | "weekly"
            | "manual",
          had_digests: !!confirmDialog.tracker.last_brief_delivery_id,
          source: "trackers_page",
        });
      } else {
        const response = await fetch(
          `/api/explore/${confirmDialog.tracker.id}/follow`,
          {
            method: "DELETE",
          },
        );

        if (!response.ok) {
          throw new Error("Failed to unfollow tracker");
        }

        // Track unfollow action
        trackBriefUnfollowedFromBriefs({
          brief_id: confirmDialog.tracker.id,
          brief_title: confirmDialog.tracker.title,
          category: confirmDialog.tracker.template_category ?? "Uncategorized",
        });
      }

      setConfirmDialog({
        open: false,
        type: "delete",
        tracker: null,
        isLoading: false,
      });
      await fetchTrackers();
    } catch (err) {
      setConfirmDialog((prev) => ({ ...prev, isLoading: false }));
      console.error(`${confirmDialog.type} error:`, err);
    }
  };

  if (loading) {
    return (
      <div
        className="flex items-center justify-center py-12"
        data-testid="trackers-loading"
      >
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading briefs...</p>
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
        <Button onClick={() => fetchTrackers()} className="h-11 md:h-9">
          Retry
        </Button>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  // Sort trackers: unread first, then by recency
  const sortedUserTrackers = sortUnreadFirst(data.user_briefs);
  const sortedFollowedTrackers = sortUnreadFirst(data.followed_briefs);

  // Compute watches with new signals for header status line
  const watchesWithNewSignals = [...data.user_briefs, ...data.followed_briefs]
    .filter((t) => t.unread_signal_count > 0)
    .map((t) => ({
      id: t.id,
      title: t.title,
      digestId: t.last_brief_delivery_id,
    }));

  return (
    <div className="space-y-8" data-testid="trackers-loaded">
      {/* Page Header with inline stats */}
      <WatchesHeaderV3
        userTrackersCount={data.user_briefs.length}
        dailyAutomationCount={data.daily_slots_used}
        weeklyAutomationCount={data.weekly_slots_used}
        flexCreditsRemaining={data.tier_limits.flex_credits}
        tierLimits={data.tier_limits}
        subscriptionTier={data.subscription_tier}
        watchesWithNewSignals={watchesWithNewSignals}
      />

      {/* My Custom Trackers Section */}
      <BriefConfigSection
        title="My Custom Briefs"
        count={data.user_briefs.length}
      >
        {data.user_briefs.length === 0 ? (
          <EmptyState
            icon="📊"
            title="No custom briefs yet"
            description="Create a custom brief to stay updated on topics that matter to you"
            action={
              <Button asChild className="h-11 md:h-9">
                <Link href="/tracker/create">Create Brief</Link>
              </Button>
            }
          />
        ) : (
          <BriefConfigGrid>
            {sortedUserTrackers.map((tracker) => (
              <BriefConfigCardV3
                key={tracker.id}
                tracker={tracker}
                variant="user"
                availableCredits={data.tier_limits.flex_credits}
                onDelete={handleDelete}
                onDigestView={handleDigestView}
                onGenerateComplete={refreshTrackers}
              />
            ))}
          </BriefConfigGrid>
        )}
      </BriefConfigSection>

      {/* Following Curated Trackers Section */}
      <BriefConfigSection
        title="Following Curated Briefs"
        count={data.followed_briefs.length}
        action={
          <Button asChild variant="outline" className="h-11 md:h-9">
            <Link href="/explore">Browse Briefs</Link>
          </Button>
        }
      >
        {data.followed_briefs.length === 0 ? (
          <EmptyState
            icon="🌐"
            title="Not following any curated briefs"
            description="Browse expert-curated briefs to stay informed on key topics"
            action={
              <Button asChild className="h-11 md:h-9">
                <Link href="/explore">Browse Briefs</Link>
              </Button>
            }
          />
        ) : (
          <BriefConfigGrid>
            {sortedFollowedTrackers.map((tracker) => (
              <BriefConfigCardV3
                key={tracker.id}
                tracker={tracker}
                variant="curated"
                availableCredits={data.tier_limits.flex_credits}
                onUnfollow={handleUnfollow}
                onDigestView={handleDigestView}
                onGenerateComplete={refreshTrackers}
              />
            ))}
          </BriefConfigGrid>
        )}
      </BriefConfigSection>

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => {
          if (!open) setConfirmDialog((prev) => ({ ...prev, open: false }));
        }}
        title={
          confirmDialog.type === "delete" ? "Delete Brief" : "Unfollow Brief"
        }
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
