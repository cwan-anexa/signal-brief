"use client";

import { clientEnv } from "@/lib/env";
import { useEffect, useState } from "react";

/**
 * Feature flag keys for preview components
 *
 * Add new flags here when creating preview components from v0.dev
 */
export const PreviewFlags = {
  FEED_PAGE: "preview_feed_page",
  FEED_CONTENT: "preview_feed_content",
  DEVELOPMENT_CARD: "preview_development_card",
  TRACKER_CREATE_PAGE: "preview_tracker_create_page",
} as const;

export type PreviewFlagKey = (typeof PreviewFlags)[keyof typeof PreviewFlags];

const STORAGE_PREFIX = "preview_flag_";
const PREVIEW_MODE_COOKIE = "preview-mode";

/**
 * Check if preview mode is enabled globally
 *
 * Controlled by NEXT_PUBLIC_ENABLE_PREVIEW environment variable
 * @returns true if preview features are enabled
 */
export function isPreviewEnabled(): boolean {
  return clientEnv.NEXT_PUBLIC_ENABLE_PREVIEW === true;
}

/**
 * Check if page-level preview mode is enabled (via cookie)
 *
 * When enabled, middleware routes requests to /preview/* pages
 * @returns true if preview mode cookie is set
 */
export function isPreviewModeEnabled(): boolean {
  if (typeof document === "undefined") return false;
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${PREVIEW_MODE_COOKIE}=`))
      ?.split("=")[1] === "true"
  );
}

/**
 * Enable page-level preview mode
 *
 * Sets cookie to route all requests to /preview/* pages via middleware
 */
export function enablePreviewMode(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${PREVIEW_MODE_COOKIE}=true; path=/; max-age=86400`; // 24 hours
}

/**
 * Disable page-level preview mode
 *
 * Removes cookie to serve production pages
 */
export function disablePreviewMode(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${PREVIEW_MODE_COOKIE}=; path=/; max-age=0`; // Delete cookie
}

/**
 * Get flag value from localStorage or URL params
 *
 * Priority: URL params > localStorage
 * @param flagKey - The flag key to check
 * @returns true if flag is enabled
 */
function getPreviewFlag(flagKey: PreviewFlagKey): boolean {
  if (typeof window === "undefined") return false;
  if (!isPreviewEnabled()) return false;

  // Check URL params first (for quick testing)
  const params = new URLSearchParams(window.location.search);
  const urlPreview = params.get("preview");
  if (urlPreview === flagKey) {
    // Auto-enable in localStorage for persistence
    localStorage.setItem(STORAGE_PREFIX + flagKey, "true");
    return true;
  }

  // Check localStorage
  return localStorage.getItem(STORAGE_PREFIX + flagKey) === "true";
}

/**
 * Set flag value in localStorage
 *
 * @param flagKey - The flag key to set
 * @param enabled - Whether to enable the flag
 */
export function setPreviewFlag(
  flagKey: PreviewFlagKey,
  enabled: boolean,
): void {
  if (typeof window === "undefined") return;

  if (enabled) {
    localStorage.setItem(STORAGE_PREFIX + flagKey, "true");
  } else {
    localStorage.removeItem(STORAGE_PREFIX + flagKey);
  }
}

/**
 * React hook for reactive flag checks
 *
 * Automatically updates when flags change in localStorage or URL params
 * @param flagKey - The flag key to monitor
 * @returns true if flag is enabled
 */
export function usePreviewFlag(flagKey: PreviewFlagKey): boolean {
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    if (!isPreviewEnabled()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsEnabled(false);
      return;
    }

    // Initial check

    setIsEnabled(getPreviewFlag(flagKey));

    // Listen for storage changes (from other tabs or toolbar)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_PREFIX + flagKey) {
        setIsEnabled(e.newValue === "true");
      }
    };

    window.addEventListener("storage", handleStorage);

    // Custom event for same-tab changes
    const handleCustom = () => {
      setIsEnabled(getPreviewFlag(flagKey));
    };

    window.addEventListener("preview-flag-change", handleCustom);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("preview-flag-change", handleCustom);
    };
  }, [flagKey]);

  return isEnabled;
}

/**
 * Get all flag states (for toolbar)
 *
 * @returns Record of all flag keys and their current states
 */
export function getAllPreviewFlags(): Record<PreviewFlagKey, boolean> {
  if (typeof window === "undefined") return {} as any;

  const flags: Record<string, boolean> = {};
  Object.values(PreviewFlags).forEach((key) => {
    flags[key] = getPreviewFlag(key);
  });
  return flags as Record<PreviewFlagKey, boolean>;
}
