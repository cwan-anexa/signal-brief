"use client";

import { useEffect } from "react";
import { initPostHog, getAnalyticsConsent } from "@/lib/analytics";
import posthog from "posthog-js";

/**
 * Analytics Provider
 *
 * Initializes PostHog on the client-side.
 * Must be a client component and rendered once in the app tree.
 *
 * Note: User identification is currently done manually in components
 * that have access to user context (e.g., after successful authentication).
 * Once we have client-side session management, we can add automatic
 * user identification here.
 *
 * Usage: Add to root layout or app layout
 */
export function AnalyticsProvider() {
  useEffect(() => {
    // Initialize PostHog once on mount
    initPostHog();

    // Check if user has previously consented to analytics
    const consent = getAnalyticsConsent();
    if (consent === "accepted") {
      // Opt in returning users with prior consent
      posthog.opt_in_capturing();
    }
    // If null (first-time) or "declined", PostHog stays opted out by default
  }, []);

  // This component doesn't render anything
  return null;
}
