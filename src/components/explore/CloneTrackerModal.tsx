"use client";

/**
 * CloneTrackerModal Component
 *
 * Modal for cloning a curated tracker with customization options.
 * Handles tier limit enforcement and tracker replacement.
 */

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TIER_LIMITS, type SubscriptionTier } from "@/lib/tier/limits";
import type { Database } from "@/lib/db/types";
import Link from "next/link";

type Tracker = Database["public"]["Tables"]["trackers"]["Row"];

interface CloneTrackerModalProps {
  tracker: Tracker;
  userTier: SubscriptionTier;
  currentTrackerCount: number;
  userTrackers: Tracker[];
  onClone: (data: {
    title?: string;
    topics?: string[];
    replaceTrackerId?: string;
  }) => Promise<void>;
}

export function CloneTrackerModal({
  tracker,
  userTier,
  currentTrackerCount,
  userTrackers,
  onClone,
}: CloneTrackerModalProps) {
  const limits = TIER_LIMITS[userTier];
  const isAtLimit = currentTrackerCount >= limits.trackers_max;

  const settings = tracker.settings as { topics?: string[] };
  const defaultTopics = settings.topics ?? [];

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState(tracker.title);
  const [topics, setTopics] = useState<string[]>(defaultTopics);
  const [replaceTrackerId, setReplaceTrackerId] = useState<string | undefined>();

  // Reset form when modal opens/closes
  useEffect(() => {
    if (open) {
      setTitle(tracker.title);
      setTopics(defaultTopics);
      setReplaceTrackerId(undefined);
    }
  }, [open, tracker.title, defaultTopics]);

  const handleClone = async () => {
    setLoading(true);
    try {
      await onClone({
        title: title !== tracker.title ? title : undefined,
        topics:
          JSON.stringify(topics) !== JSON.stringify(defaultTopics)
            ? topics
            : undefined,
        replaceTrackerId,
      });
      setOpen(false);
    } catch (error) {
      console.error("Failed to clone tracker:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Clone Tracker</Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Clone: {tracker.title}</DialogTitle>
          <DialogDescription>
            {tracker.template_outcome ?? tracker.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Customization options */}
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter tracker title"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="topics">Topics (comma-separated)</Label>
            <Input
              id="topics"
              value={topics.join(", ")}
              onChange={(e) =>
                setTopics(
                  e.target.value
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean)
                )
              }
              placeholder="AI, Machine Learning, Tech"
            />
          </div>

          {/* At limit - require replacement */}
          {isAtLimit && (
            <Alert variant="destructive">
              <AlertTitle>Tracker Limit Reached</AlertTitle>
              <AlertDescription className="space-y-3">
                <p>
                  You have {currentTrackerCount}/{limits.trackers_max} trackers.
                  To clone this tracker, select one to replace:
                </p>

                <Select onValueChange={setReplaceTrackerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select tracker to replace" />
                  </SelectTrigger>
                  <SelectContent>
                    {userTrackers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <p className="text-xs">
                  Or{" "}
                  <Link href="/pricing" className="underline">
                    upgrade your plan
                  </Link>{" "}
                  to create more.
                </p>
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleClone}
            disabled={(isAtLimit && !replaceTrackerId) || loading}
          >
            {loading ? "Cloning..." : "Clone"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
