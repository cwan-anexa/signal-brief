"use client";

/**
 * CadencePicker Component
 *
 * Tier-aware cadence selection for watches (daily/weekly/manual).
 * Handles 5 scenarios:
 * 1. Free user - only manual available
 * 2. Paid with slots - all options available
 * 3. Daily full, weekly available - weekly + manual only
 * 4. All slots full - manual only
 * 5. Business tier at max - manual only, no upgrade prompt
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
  const { tier, dailySlotsUsed, dailySlotsMax, weeklySlotsUsed, weeklySlotsMax } =
    tierContext;

  // Determine availability
  const isFreeUser = tier === "free";
  const isBusinessTier = tier === "business";
  const isDailyAvailable = dailySlotsUsed < dailySlotsMax;
  const isWeeklyAvailable = weeklySlotsUsed < weeklySlotsMax;
  const isDailyFull = dailySlotsUsed >= dailySlotsMax && dailySlotsMax > 0;
  const isWeeklyFull = weeklySlotsUsed >= weeklySlotsMax && weeklySlotsMax > 0;
  const allSlotsFull = isDailyFull && isWeeklyFull;

  // Banner logic
  const showUpgradeBanner = isFreeUser;
  const showDailyFullBanner = !isFreeUser && isDailyFull && !allSlotsFull;
  const showAllSlotsFullBanner = !isFreeUser && allSlotsFull;

  return (
    <div className="space-y-4" data-testid="cadence-picker-loaded">
      {/* Section Label */}
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
        BRIEF SCHEDULE
      </div>

      <div className="space-y-3">
        {/* Daily Option */}
        <button
          type="button"
          onClick={() => {
            if (isDailyAvailable && !isFreeUser) {
              onChange("daily");
            }
          }}
          disabled={!isDailyAvailable || isFreeUser}
          className={`w-full rounded-lg border p-4 text-left transition-colors ${
            value === "daily"
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50"
          } ${
            !isDailyAvailable || isFreeUser
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer"
          }`}
          data-testid="cadence-daily"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 font-medium">
                Daily
                {isFreeUser && <Lock className="h-4 w-4 text-muted-foreground" />}
              </div>
              <div
                className={`text-sm ${
                  isDailyFull && !isFreeUser
                    ? "text-destructive font-medium"
                    : "text-muted-foreground"
                }`}
              >
                {isFreeUser ? (
                  "Requires a paid plan"
                ) : (
                  <>
                    {dailySlotsUsed} of {dailySlotsMax} used
                  </>
                )}
              </div>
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
            if (isWeeklyAvailable && !isFreeUser) {
              onChange("weekly");
            }
          }}
          disabled={!isWeeklyAvailable || isFreeUser}
          className={`w-full rounded-lg border p-4 text-left transition-colors ${
            value === "weekly"
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50"
          } ${
            !isWeeklyAvailable || isFreeUser
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer"
          }`}
          data-testid="cadence-weekly"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 font-medium">
                Weekly
                {isFreeUser && <Lock className="h-4 w-4 text-muted-foreground" />}
              </div>
              <div
                className={`text-sm ${
                  isWeeklyFull && !isFreeUser
                    ? "text-destructive font-medium"
                    : "text-muted-foreground"
                }`}
              >
                {isFreeUser ? (
                  "Requires a paid plan"
                ) : (
                  <>
                    {weeklySlotsUsed} of {weeklySlotsMax} used
                  </>
                )}
              </div>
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
          className={`w-full cursor-pointer rounded-lg border p-4 text-left transition-colors ${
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
                No automation, generate on demand
              </div>
            </div>
            {value === "manual" && (
              <div className="h-4 w-4 rounded-full bg-primary" />
            )}
          </div>
        </button>
      </div>

      {/* Upgrade Banner - Free User */}
      {showUpgradeBanner && (
        <div
          className="rounded-lg border border-accent/20 bg-accent/5 p-3"
          data-testid="cadence-upgrade-banner"
        >
          <p className="text-sm text-foreground">
            Upgrade to Starter for 1 daily + 4 weekly automatic briefings.{" "}
            <Link
              href="/pricing"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              See Plans →
            </Link>
          </p>
        </div>
      )}

      {/* Daily Full Banner */}
      {showDailyFullBanner && (
        <div
          className="rounded-lg border border-border bg-muted p-3"
          data-testid="cadence-upgrade-banner"
        >
          <p className="text-sm text-foreground">
            All daily slots in use. Choose weekly or free up a slot.{" "}
            <Link
              href="/trackers"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Manage Watches
            </Link>
          </p>
        </div>
      )}

      {/* All Slots Full Banner */}
      {showAllSlotsFullBanner && (
        <div
          className="rounded-lg border border-border bg-muted p-3"
          data-testid="cadence-upgrade-banner"
        >
          <p className="text-sm text-foreground">
            All slots in use.{" "}
            <Link
              href="/trackers"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Manage Watches
            </Link>
            {!isBusinessTier && (
              <>
                {" "}or{" "}
                <Link
                  href="/pricing"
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
