"use client";

import { useState } from "react";
import Link from "next/link";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { getAnalyticsConsent, setAnalyticsConsent } from "@/lib/analytics";

export function PrivacySection() {
  const [enabled, setEnabled] = useState(
    () => getAnalyticsConsent() === "accepted"
  );

  function handleToggle(checked: boolean) {
    setEnabled(checked);
    setAnalyticsConsent(checked ? "accepted" : "declined");
  }

  return (
    <div data-testid="privacy-section-loaded">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Label
            htmlFor="analytics-toggle"
            className="text-sm font-medium text-foreground"
          >
            Usage analytics
          </Label>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Help improve SignalBrief by sharing anonymous usage data. No personal
            information is collected.{" "}
            <Link
              href="/privacy#cookies"
              className="underline underline-offset-4 hover:text-foreground transition-colors"
            >
              Learn more
            </Link>
          </p>
        </div>

        <Switch
          id="analytics-toggle"
          data-testid="analytics-toggle"
          checked={enabled}
          onCheckedChange={handleToggle}
          aria-label="Toggle usage analytics"
        />
      </div>
    </div>
  );
}
