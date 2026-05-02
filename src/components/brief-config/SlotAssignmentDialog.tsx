"use client";

// TODO Phase 1: redesign per UX plan — daily slots removed in v3.1
/**
 * SlotAssignmentDialog Component
 *
 * Modal for assigning briefs to automation slots (weekly/manual).
 * Enforces tier-based slot limits and shows upgrade prompts.
 */

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import type { SubscriptionTier } from "@/lib/tier/limits";
import { TIER_LIMITS } from "@/lib/tier/limits";
import type { Database } from "@/lib/db/types";

type BriefConfig = Database["public"]["Tables"]["briefs"]["Row"];
type AutomationSlot = Database["public"]["Tables"]["automation_slots"]["Row"];

export interface SlotAssignmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tracker: BriefConfig;
  currentSlot: AutomationSlot | null;
  userTier: SubscriptionTier;
  usedSlots: { daily: number; weekly: number };
  onAssign: (slotType: "daily" | "weekly" | "manual") => Promise<void>;
}

export function SlotAssignmentDialog({
  open,
  onOpenChange,
  tracker,
  currentSlot,
  userTier,
  usedSlots,
  onAssign,
}: SlotAssignmentDialogProps) {
  const [selectedSlotType, setSelectedSlotType] = React.useState<
    "daily" | "weekly" | "manual"
  >(
    currentSlot?.slot_type === "daily" || currentSlot?.slot_type === "weekly"
      ? currentSlot.slot_type
      : "manual",
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const limits = TIER_LIMITS[userTier];

  // Daily slots removed in v3.1 — always unavailable
  const isDailyAvailable = false;

  // Check if weekly slot is available
  const isWeeklyAvailable =
    currentSlot?.slot_type === "weekly" ||
    usedSlots.weekly < limits.weekly_slots;

  const handleAssign = async () => {
    setIsSubmitting(true);
    try {
      await onAssign(selectedSlotType);
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to assign slot:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" data-testid="schedule-dialog">
        <DialogHeader>
          <DialogTitle>Schedule: {tracker.title}</DialogTitle>
          <DialogDescription>
            Choose when this brief should generate automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4" data-testid="automation-slots-loaded">
          {/* Daily option */}
          <button
            type="button"
            onClick={() => isDailyAvailable && setSelectedSlotType("daily")}
            disabled={!isDailyAvailable}
            className={`w-full rounded-lg border p-4 text-left transition-colors ${
              selectedSlotType === "daily"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            } ${!isDailyAvailable ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
            data-testid="daily-slots-display"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Daily</div>
                <div className="text-sm text-muted-foreground">
                  Not available (daily automation removed in v3.1)
                </div>
              </div>
              {selectedSlotType === "daily" && (
                <div className="h-4 w-4 rounded-full bg-primary" />
              )}
            </div>
            {!isDailyAvailable && (
              <Alert variant="destructive" className="mt-2">
                Daily slot limit reached. Upgrade to get more slots.
              </Alert>
            )}
          </button>

          {/* Weekly option */}
          <button
            type="button"
            onClick={() => isWeeklyAvailable && setSelectedSlotType("weekly")}
            disabled={!isWeeklyAvailable}
            className={`w-full rounded-lg border p-4 text-left transition-colors ${
              selectedSlotType === "weekly"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            } ${!isWeeklyAvailable ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
            data-testid="weekly-slots-display"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Weekly</div>
                <div className="text-sm text-muted-foreground">
                  {usedSlots.weekly}/{limits.weekly_slots} slots used
                </div>
              </div>
              {selectedSlotType === "weekly" && (
                <div className="h-4 w-4 rounded-full bg-primary" />
              )}
            </div>
            {!isWeeklyAvailable && (
              <Alert variant="destructive" className="mt-2">
                Weekly slot limit reached. Upgrade to get more slots.
              </Alert>
            )}
          </button>

          {/* Manual option */}
          <button
            type="button"
            onClick={() => setSelectedSlotType("manual")}
            className={`w-full rounded-lg border p-4 text-left transition-colors ${
              selectedSlotType === "manual"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            } cursor-pointer`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Manual</div>
                <div className="text-sm text-muted-foreground">
                  No automation, generate on demand
                </div>
              </div>
              {selectedSlotType === "manual" && (
                <div className="h-4 w-4 rounded-full bg-primary" />
              )}
            </div>
          </button>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button onClick={handleAssign} disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
