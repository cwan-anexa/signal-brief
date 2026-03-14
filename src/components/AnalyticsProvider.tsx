"use client";

import { useEffect } from "react";
import { initPostHogIfConsented } from "@/lib/analytics";

/**
 * Analytics Provider
 *
 * Initializes PostHog on the client-side only if user has consented.
 * If no consent recorded, PostHog never loads — zero cookies/network requests.
 *
 * Usage: Add to root layout or app layout
 */
export function AnalyticsProvider() {
  useEffect(() => {
    initPostHogIfConsented();
  }, []);

  return null;
}
