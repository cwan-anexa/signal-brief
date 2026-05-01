"use client";

// TODO Phase 1: redesign per UX plan — daily cadence removed in v3.1; this component shows daily UI as legacy dead code
/**
 * CadencePicker Component
 *
 * Tier-aware cadence selection for watches (weekly/manual).
 * Daily cadence removed in v3.1.
 */

import * as React from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import type { CadenceType } from "@/contracts/watch";
import type { SubscriptionTier } from "@/lib/tier/limits";

export interface CadencePickerProps {
  value: CadenceType;
  onChange: (cadence: CadenceType) => void;
  tierContext: {
    tier: SubscriptionTier;
    dailySlotsUsed: number;
    dailySlotsMax: number;
    weeklySlotsUsed: number;
    weeklySlotsMax: number;
  };
}

export function CadencePicker({
  value,
  onChange,
  tierContext,
}: CadencePickerProps) {
  const {
    tier,
    dailySlotsUsed,
    dailySlotsMax,
    weeklySlotsUsed,
    weeklySlotsMax,
  } = tierContext;

  // Determine availability
  const isFreeUser = tier === "free";
  const isBusinessTier = tier === "business";
  const isDailyAvailable = dailySlotsUsed < dailySlotsMax;
  const isWeeklyAvailable = weeklySlotsUsed < weeklySlotsMax;
  const isDailyFull = dailySlotsUsed >= dailySlotsMax && dailySlotsMax > 0;
  const isWeeklyFull = weeklySlotsUsed >= weeklySlotsMax && weeklySlotsMax > 0;
  const allSlotsFull = isDailyFull && isWeeklyFull;

  // Banner logic (paid users only)
  const showDailyFullBanner = !isFreeUser && isDailyFull && !allSlotsFull;
  const showAllSlotsFullBanner = !isFreeUser && allSlotsFull;

  return (
    <div className="space-y-4" data-testid="cadence-picker-loaded">
      {/* Section Label */}
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
        BRIEF SCHEDULE
      </div>

      <div className="space-y-3">
        {/* === FREE USER: Manual + Automation Value Block === */}
        {isFreeUser ? (
          <>
            {/* Manual Option (active for free) */}
            <button
              type="button"
              onClick={() => onChange("manual")}
              className={`w-full cursor-pointer rounded-md border p-4 text-left transition-colors ${
                value === "manual"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
              data-testid="cadence-manual"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 font-medium">
                    Manual
                    {value === "manual" && (
                      <span className="text-xs font-semibold text-primary">
                        [Active]
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Generate on demand
                  </div>
                </div>
                {value === "manual" && (
                  <div className="h-4 w-4 rounded-full bg-primary" />
                )}
              </div>
            </button>

            {/* Automation Value Block */}
            <div
              className="bg-muted/30 border border-border/50 rounded-md p-4 mt-3"
              data-testid="cadence-upgrade-banner"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                AUTOMATED BRIEFINGS
              </div>
              <p className="text-sm text-muted-foreground mb-3">
                Your brief, delivered before your morning meeting.
              </p>
              <div
                className="flex items-center gap-3 py-2 opacity-60"
                data-testid="cadence-daily"
              >
                <Lock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <span className="text-sm font-medium">Daily</span>
                  <span className="text-sm text-muted-foreground ml-2">
                    Brief in your inbox at 6 AM, every day
                  </span>
                </div>
              </div>
              <div
                className="flex items-center gap-3 py-2 opacity-60"
                data-testid="cadence-weekly"
              >
                <Lock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <span className="text-sm font-medium">Weekly</span>
                  <span className="text-sm text-muted-foreground ml-2">
                    Monday roundup of the week&#39;s signals
                  </span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                Starter: 1 daily + 4 weekly automated briefs.
              </p>
              <Link
                href="/pricing?returnUrl=/brief/create"
                className="text-sm font-medium text-primary underline-offset-4 hover:underline mt-1 inline-block"
              >
                See Plans →
              </Link>
            </div>
          </>
        ) : (
          <>
            {/* === PAID USER: Daily / Weekly / Manual === */}

            {/* Daily Option */}
            <button
              type="button"
              onClick={() => {
                if (isDailyAvailable) {
                  onChange("daily");
                }
              }}
              disabled={!isDailyAvailable}
              className={`w-full rounded-md border p-4 text-left transition-colors ${
                value === "daily"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              } ${
                !isDailyAvailable
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer"
              }`}
              data-testid="cadence-daily"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Daily</div>
                  {isDailyFull ? (
                    <div className="text-sm text-destructive font-medium">
                      {dailySlotsUsed} of {dailySlotsMax} used
                    </div>
                  ) : (
                    <>
                      <div className="text-sm text-muted-foreground">
                        Brief in your inbox at 6 AM — clarity before your
                        morning meeting
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {dailySlotsUsed} of {dailySlotsMax} used
                      </div>
                    </>
                  )}
                </div>
                {value === "daily" && (
                  <div className="h-4 w-4 rounded-full bg-primary" />
                )}
              </div>
            </button>

            {/* Weekly Option */}
            <button
              type="button"
              onClick={() => {
                if (isWeeklyAvailable) {
                  onChange("weekly");
                }
              }}
              disabled={!isWeeklyAvailable}
              className={`w-full rounded-md border p-4 text-left transition-colors ${
                value === "weekly"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              } ${
                !isWeeklyAvailable
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer"
              }`}
              data-testid="cadence-weekly"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Weekly</div>
                  {isWeeklyFull ? (
                    <div className="text-sm text-destructive font-medium">
                      {weeklySlotsUsed} of {weeklySlotsMax} used
                    </div>
                  ) : (
                    <>
                      <div className="text-sm text-muted-foreground">
                        Monday roundup — catch weekly trends
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {weeklySlotsUsed} of {weeklySlotsMax} used
                      </div>
                    </>
                  )}
                </div>
                {value === "weekly" && (
                  <div className="h-4 w-4 rounded-full bg-primary" />
                )}
              </div>
            </button>

            {/* Manual Option */}
            <button
              type="button"
              onClick={() => onChange("manual")}
              className={`w-full cursor-pointer rounded-md border p-4 text-left transition-colors ${
                value === "manual"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
              data-testid="cadence-manual"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Manual</div>
                  <div className="text-sm text-muted-foreground">
                    Generate on demand
                  </div>
                </div>
                {value === "manual" && (
                  <div className="h-4 w-4 rounded-full bg-primary" />
                )}
              </div>
            </button>
          </>
        )}
      </div>

      {/* Daily Full Banner (paid users) */}
      {showDailyFullBanner && (
        <div
          className="rounded-md border border-border bg-muted p-3"
          data-testid="cadence-upgrade-banner"
        >
          <p className="text-sm text-foreground">
            All daily slots in use. Choose weekly or free up a slot.{" "}
            <Link
              href="/briefs"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Manage Briefs
            </Link>
          </p>
        </div>
      )}

      {/* All Slots Full Banner (paid users) */}
      {showAllSlotsFullBanner && (
        <div
          className="rounded-md border border-border bg-muted p-3"
          data-testid="cadence-upgrade-banner"
        >
          <p className="text-sm text-foreground">
            All slots in use.{" "}
            <Link
              href="/briefs"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Manage Briefs
            </Link>
            {!isBusinessTier && (
              <>
                {" "}
                or{" "}
                <Link
                  href="/pricing?returnUrl=/brief/create"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  See Plans →
                </Link>
              </>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
