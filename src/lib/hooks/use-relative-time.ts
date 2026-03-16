"use client";

import { useEffect, useState } from "react";

/**
 * Format a timestamp as relative time
 * Examples:
 * - "Just now"
 * - "2 minutes ago"
 * - "3 hours ago"
 * - "2 days ago"
 * - "Jan 15" (for dates > 7 days ago)
 */
export function formatRelativeTime(isoTimestamp: string | null): string {
  if (!isoTimestamp) {
    return "Never";
  }

  const date = new Date(isoTimestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  // Less than 1 minute
  if (diffSeconds < 60) {
    return "Just now";
  }

  // Less than 1 hour
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  // Less than 24 hours
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  // Less than 7 days
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }

  // More than 7 days - show abbreviated date
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/**
 * Hook that returns relative time and updates every minute
 * Optional auto-update can be disabled for static rendering
 */
export function useRelativeTime(
  isoTimestamp: string | null,
  autoUpdate = false,
): string {
  const [relativeTime, setRelativeTime] = useState(() =>
    formatRelativeTime(isoTimestamp),
  );

  useEffect(() => {
    if (!autoUpdate || !isoTimestamp) {
      return;
    }

    // Update immediately
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRelativeTime(formatRelativeTime(isoTimestamp));

    // Update every minute
    const interval = setInterval(() => {
      setRelativeTime(formatRelativeTime(isoTimestamp));
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, [isoTimestamp, autoUpdate]);

  return relativeTime;
}
