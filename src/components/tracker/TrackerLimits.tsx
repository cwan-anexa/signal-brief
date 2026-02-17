"use client";

/**
 * TrackerLimits Component
 *
 * Displays current tracker usage and limits.
 * Shows upgrade prompt when at limit.
 */

import * as React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { SubscriptionTier } from "@/lib/tier/limits";

export interface TrackerLimitsProps {
  tier: SubscriptionTier;
  currentCount: number;
  maxCount: number;
}

export function TrackerLimits({
  tier,
  currentCount,
  maxCount,
}: TrackerLimitsProps) {
  const isAtLimit = currentCount >= maxCount;
  const percentageUsed = Math.round((currentCount / maxCount) * 100);

  return (
    <Card data-testid="tracker-limits-loaded">
      <CardHeader>
        <CardTitle>Trackers</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="text-3xl font-bold">
            {currentCount} / {maxCount}
          </div>
          <div className="text-sm text-muted-foreground capitalize">
            {tier} tier
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${
              isAtLimit ? "bg-destructive" : "bg-primary"
            }`}
            style={{ width: `${Math.min(percentageUsed, 100)}%` }}
          />
        </div>

        {/* Warning when at limit */}
        {isAtLimit && (
          <Alert variant="destructive" data-testid="tracker-limits-reached">
            <AlertTitle>Limit Reached</AlertTitle>
            <AlertDescription>
              You have reached your tracker limit.{" "}
              <Link
                href="/pricing?returnUrl=/trackers"
                className="underline font-medium hover:no-underline"
              >
                Upgrade your plan
              </Link>{" "}
              to create more trackers.
            </AlertDescription>
          </Alert>
        )}

        {/* Near limit warning */}
        {!isAtLimit && percentageUsed >= 80 && (
          <Alert>
            <AlertTitle>Nearly at Limit</AlertTitle>
            <AlertDescription>
              You are using {percentageUsed}% of your tracker limit.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
