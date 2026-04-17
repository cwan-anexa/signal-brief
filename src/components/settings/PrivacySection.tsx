"use client";

import { useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { getAnalyticsConsent, setAnalyticsConsent } from "@/lib/analytics";

// Listeners for consent state changes (useSyncExternalStore pattern)
let consentListeners: Array<() => void> = [];
function subscribeConsent(listener: () => void) {
  consentListeners = [...consentListeners, listener];
  return () => {
    consentListeners = consentListeners.filter((l) => l !== listener);
  };
}
function getConsentSnapshot() {
  return getAnalyticsConsent() === "accepted";
}
function getServerConsentSnapshot() {
  return false;
}

export function PrivacySection() {
  const enabled = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );

  const handleToggle = useCallback((checked: boolean) => {
    setAnalyticsConsent(checked ? "accepted" : "declined");
    consentListeners.forEach((l) => l());
  }, []);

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
            Help improve SignalBrief by sharing anonymous usage data. No
            personal information is collected.{" "}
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
