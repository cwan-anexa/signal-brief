"use client";

/**
 * TrackersContent Component
 *
 * Client component that fetches and displays user's trackers.
 * Handles tracker CRUD operations and slot assignments.
 */

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TrackerCard } from "@/components/tracker/TrackerCard";
import { TrackerLimits } from "@/components/tracker/TrackerLimits";
import { SlotAssignmentDialog } from "@/components/tracker/SlotAssignmentDialog";
import type { SubscriptionTier } from "@/lib/tier/limits";
import type { Database } from "@/lib/db/types";

type Tracker = Database["public"]["Tables"]["trackers"]["Row"];
type AutomationSlot = Database["public"]["Tables"]["automation_slots"]["Row"];

type TrackerWithSlot = Tracker & {
  slot: AutomationSlot | null;
};

interface TrackersData {
  trackers: TrackerWithSlot[];
  limits: {
    used: number;
    max: number;
    tier: SubscriptionTier;
  };
}

export function TrackersContent() {
  const [data, setData] = React.useState<TrackersData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedTracker, setSelectedTracker] =
    React.useState<TrackerWithSlot | null>(null);
  const [slotDialogOpen, setSlotDialogOpen] = React.useState(false);

  // Fetch trackers
  const fetchTrackers = React.useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/trackers");

      if (!response.ok) {
        throw new Error("Failed to fetch trackers");
      }

      const result = await response.json();

      if (result.success) {
        setData(result.data);
      } else {
        throw new Error(result.error || "Failed to fetch trackers");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchTrackers();
  }, [fetchTrackers]);

  // Handle schedule change
  const handleSchedule = (trackerId: string) => {
    const tracker = data?.trackers.find((t) => t.id === trackerId);
    if (tracker) {
      setSelectedTracker(tracker);
      setSlotDialogOpen(true);
    }
  };

  // Handle slot assignment
  const handleSlotAssignment = async (
    slotType: "daily" | "weekly" | "manual"
  ) => {
    if (!selectedTracker) return;

    try {
      const response = await fetch(
        `/api/trackers/${selectedTracker.id}/schedule`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ slotType }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to assign slot");
      }

      // Refresh trackers
      await fetchTrackers();
      setSlotDialogOpen(false);
    } catch (err) {
      console.error("Slot assignment error:", err);
      alert(err instanceof Error ? err.message : "Failed to assign slot");
    }
  };

  // Handle tracker deletion
  const handleDelete = async (trackerId: string) => {
    if (!confirm("Are you sure you want to delete this tracker?")) {
      return;
    }

    try {
      const response = await fetch(`/api/trackers/${trackerId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete tracker");
      }

      // Refresh trackers
      await fetchTrackers();
    } catch (err) {
      console.error("Delete error:", err);
      alert(err instanceof Error ? err.message : "Failed to delete tracker");
    }
  };

  // Count used slots
  const usedSlots = React.useMemo(() => {
    if (!data) return { daily: 0, weekly: 0 };

    return data.trackers.reduce(
      (acc, tracker) => {
        if (tracker.slot?.slot_type === "daily") {
          acc.daily++;
        } else if (tracker.slot?.slot_type === "weekly") {
          acc.weekly++;
        }
        return acc;
      },
      { daily: 0, weekly: 0 }
    );
  }, [data]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading trackers...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive mb-4">Error: {error}</p>
        <Button onClick={fetchTrackers}>Retry</Button>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">My Trackers</h1>
        <Button asChild>
          <Link href="/tracker/create">Create Tracker</Link>
        </Button>
      </div>

      {/* Trackers grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Tracker limits card */}
        <TrackerLimits
          tier={data.limits.tier}
          currentCount={data.limits.used}
          maxCount={data.limits.max}
        />

        {/* Tracker cards */}
        {data.trackers.map((tracker) => (
          <TrackerCard
            key={tracker.id}
            tracker={tracker}
            slot={tracker.slot}
            onSchedule={handleSchedule}
            onDelete={handleDelete}
          />
        ))}
      </div>

      {/* Empty state */}
      {data.trackers.length === 0 && (
        <div className="text-center py-12 col-span-full">
          <p className="text-muted-foreground mb-4">
            You have not created any trackers yet.
          </p>
          <Button asChild>
            <Link href="/tracker/create">Create Your First Tracker</Link>
          </Button>
        </div>
      )}

      {/* Slot assignment dialog */}
      {selectedTracker && (
        <SlotAssignmentDialog
          open={slotDialogOpen}
          onOpenChange={setSlotDialogOpen}
          tracker={selectedTracker}
          currentSlot={selectedTracker.slot}
          userTier={data.limits.tier}
          usedSlots={usedSlots}
          onAssign={handleSlotAssignment}
        />
      )}
    </div>
  );
}
