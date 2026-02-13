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
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  StatusTrackerCard,
  OverviewStats,
  TrackerSection,
  TrackerGrid,
} from "@/components/tracker";
import { SlotAssignmentDialog } from "@/components/tracker/SlotAssignmentDialog";
import { ConfirmDialog } from "@/components/tracker/ConfirmDialog";
import {
  trackTrackersPageViewed,
  trackDigestOpenedFromTrackers,
  trackTrackerScheduleChanged,
  trackTrackerDeleted,
  trackTrackerUnfollowedFromTrackers,
} from "@/lib/analytics";
import type { TrackersPageData, TrackerStatus } from "./types";
import type { SubscriptionTier } from "@/lib/tier/limits";
import type { Database } from "@/lib/db/types";

type Tracker = Database["public"]["Tables"]["trackers"]["Row"];
type AutomationSlot = Database["public"]["Tables"]["automation_slots"]["Row"];

export function TrackersContent() {
  const router = useRouter();
  const [data, setData] = React.useState<TrackersPageData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Slot assignment dialog state
  const [slotDialogOpen, setSlotDialogOpen] = React.useState(false);
  const [selectedTrackerForSchedule, setSelectedTrackerForSchedule] =
    React.useState<{
      id: string;
      title: string;
      description: string | null;
      cadence: "daily" | "weekly" | "manual";
      owner_user_id: string | null;
    } | null>(null);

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
          router.push("/login");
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
    fetchTrackers();
  }, [fetchTrackers]);

  // Handle schedule change
  const handleChangeSchedule = (tracker: TrackerStatus) => {
    // Only allow schedule changes for user's own trackers
    if (!tracker.owner_user_id) {
      return;
    }

    setSelectedTrackerForSchedule({
      id: tracker.id,
      title: tracker.title,
      description: tracker.description,
      cadence: tracker.cadence as "daily" | "weekly" | "manual",
      owner_user_id: tracker.owner_user_id,
    });
    setSlotDialogOpen(true);
  };

  // Handle slot assignment
  const handleSlotAssignment = async (
    slotType: "daily" | "weekly" | "manual"
  ) => {
    if (!selectedTrackerForSchedule) return;

    try {
      const response = await fetch(
        `/api/trackers/${selectedTrackerForSchedule.id}/schedule`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ slotType }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to assign slot");
      }

      // Track schedule change
      trackTrackerScheduleChanged({
        tracker_id: selectedTrackerForSchedule.id,
        previous_cadence: selectedTrackerForSchedule.cadence,
        new_cadence: slotType,
        source: "trackers_page",
      });

      // Refresh trackers
      await fetchTrackers();
      setSlotDialogOpen(false);
    } catch (err) {
      console.error("Slot assignment error:", err);
      alert(err instanceof Error ? err.message : "Failed to assign slot");
    }
  };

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
          <p className="text-muted-foreground">Loading trackers...</p>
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
        <Button onClick={() => fetchTrackers()}>Retry</Button>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  // Convert tracker cadence string to slot type for dialog
  const currentSlot: AutomationSlot | null = selectedTrackerForSchedule
    ? ({
        id: "temp",
        slot_type:
          selectedTrackerForSchedule.cadence === "manual"
            ? null
            : selectedTrackerForSchedule.cadence,
        tracker_id: selectedTrackerForSchedule.id,
        user_id: selectedTrackerForSchedule.owner_user_id || "",
        created_at: new Date().toISOString(),
      } as AutomationSlot)
    : null;

  // Convert selected tracker to Tracker type for dialog
  const selectedTrackerAsTracker: Tracker | null = selectedTrackerForSchedule
    ? ({
        id: selectedTrackerForSchedule.id,
        title: selectedTrackerForSchedule.title,
        description: selectedTrackerForSchedule.description,
        owner_user_id: selectedTrackerForSchedule.owner_user_id,
        is_active: true,
        is_curated: false,
        settings: {},
        template_type: "custom", // Default value for user trackers
        template_category: null,
        template_outcome: null,
        is_featured: false,
        generation_cadence: selectedTrackerForSchedule.cadence,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as Tracker)
    : null;

  return (
    <div className="space-y-8" data-testid="trackers-loaded">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">My Trackers</h1>
        <p className="text-muted-foreground mt-2">
          Manage your custom trackers and followed curated trackers
        </p>
      </div>

      {/* Overview Stats */}
      <OverviewStats data={data} />

      {/* My Custom Trackers Section */}
      <TrackerSection
        title="My Custom Trackers"
        count={data.user_trackers.length}
        action={
          <Button asChild>
            <Link href="/tracker/create">Create Tracker</Link>
          </Button>
        }
      >
        {data.user_trackers.length === 0 ? (
          <EmptyState
            icon="📊"
            title="No custom trackers yet"
            description="Create a custom tracker to stay updated on topics that matter to you"
            action={
              <Button asChild>
                <Link href="/tracker/create">Create Tracker</Link>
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
                onChangeSchedule={handleChangeSchedule}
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
        title="Following Curated Trackers"
        count={data.followed_trackers.length}
        action={
          <Button asChild variant="outline">
            <Link href="/explore">Browse Curated Trackers</Link>
          </Button>
        }
      >
        {data.followed_trackers.length === 0 ? (
          <EmptyState
            icon="🌐"
            title="Not following any curated trackers"
            description="Browse expert-curated trackers to stay informed on key topics"
            action={
              <Button asChild>
                <Link href="/explore">Browse Curated Trackers</Link>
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
                onGenerateComplete={refreshTrackers}
              />
            ))}
          </TrackerGrid>
        )}
      </TrackerSection>

      {/* Slot Assignment Dialog */}
      {selectedTrackerAsTracker && (
        <SlotAssignmentDialog
          open={slotDialogOpen}
          onOpenChange={setSlotDialogOpen}
          tracker={selectedTrackerAsTracker}
          currentSlot={currentSlot}
          userTier={
            (data.tier_limits.max_trackers === 3
              ? "free"
              : data.tier_limits.max_trackers === 10
                ? "starter"
                : data.tier_limits.max_trackers === 50
                  ? "pro"
                  : "business") as SubscriptionTier
          }
          usedSlots={{
            daily: data.daily_slots_used,
            weekly: data.weekly_slots_used,
          }}
          onAssign={handleSlotAssignment}
        />
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => {
          if (!open) setConfirmDialog(prev => ({ ...prev, open: false }));
        }}
        title={confirmDialog.type === "delete" ? "Delete Tracker" : "Unfollow Tracker"}
        description={
          confirmDialog.type === "delete"
            ? `Are you sure you want to delete "${confirmDialog.tracker?.title}"? This action cannot be undone and all digest history will be lost.`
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
