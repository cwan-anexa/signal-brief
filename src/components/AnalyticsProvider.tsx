"use client";

import { useEffect } from "react";
import { initPostHog } from "@/lib/analytics";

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
  }, []);

  // This component doesn't render anything
  return null;
}
