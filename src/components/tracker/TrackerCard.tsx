"use client";

/**
 * TrackerCard Component
 *
 * Displays a tracker with its automation slot assignment.
 * Shows tracker title, description, topics, and schedule badge.
 */

import * as React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Database } from "@/lib/db/types";

type Tracker = Database["public"]["Tables"]["trackers"]["Row"];
type AutomationSlot = Database["public"]["Tables"]["automation_slots"]["Row"];

export interface TrackerCardProps {
  tracker: Tracker;
  slot: AutomationSlot | null;
  onSchedule: (trackerId: string) => void;
  onDelete: (trackerId: string) => void;
}

export function TrackerCard({
  tracker,
  slot,
  onSchedule,
  onDelete,
}: TrackerCardProps) {
  // Parse settings to get topics
  const settings = tracker.settings as { topics?: string[] } | null;
  const topics = settings?.topics ?? [];

  // Determine slot badge variant and label
  const getSlotBadge = () => {
    if (!slot) {
      return { variant: "outline" as const, label: "Manual" };
    }

    if (slot.slot_type === "daily") {
      return { variant: "default" as const, label: "Daily" };
    }

    return { variant: "secondary" as const, label: "Weekly" };
  };

  const slotBadge = getSlotBadge();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <CardTitle className="truncate">{tracker.title}</CardTitle>
            {tracker.description && (
              <CardDescription className="mt-1">
                {tracker.description}
              </CardDescription>
            )}
          </div>
          <Badge variant={slotBadge.variant}>{slotBadge.label}</Badge>
        </div>
      </CardHeader>

      <CardContent>
        {/* Topics */}
        {topics.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {topics.map((topic) => (
              <Badge key={topic} variant="outline">
                {topic}
              </Badge>
            ))}
          </div>
        )}

        {/* Status */}
        <div className="mt-4 text-sm text-muted-foreground">
          Status: {tracker.is_active ? "Active" : "Inactive"}
        </div>
      </CardContent>

      <CardFooter className="gap-2">
        <Button onClick={() => onSchedule(tracker.id)} variant="outline">
          Change Schedule
        </Button>
        <Button onClick={() => onDelete(tracker.id)} variant="destructive">
          Delete
        </Button>
      </CardFooter>
    </Card>
  );
}
