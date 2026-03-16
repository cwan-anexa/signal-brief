"use client";

/**
 * Cookie Warning Banner
 *
 * Displays a warning when cookies are disabled.
 * Explains what functionality is limited and how to enable cookies.
 */

import { useEffect, useState } from "react";
import { areCookiesEnabled } from "@/lib/auth/detect-cookies";

export function CookieWarning() {
  const [cookiesEnabled, setCookiesEnabled] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if cookies are enabled (client-side only)
    const enabled = areCookiesEnabled();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCookiesEnabled(enabled);

    // Check if user previously dismissed the warning (use localStorage)
    try {
      const wasDismissed = localStorage.getItem("cookie-warning-dismissed");
      if (wasDismissed === "true") {
        setDismissed(true);
      }
    } catch {
      // localStorage might also be disabled
    }
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem("cookie-warning-dismissed", "true");
    } catch {
      // Ignore if localStorage is disabled
    }
  };

  // Don't show if cookies are enabled or user dismissed
  if (cookiesEnabled || dismissed) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-status-warning/5 border-t-2 border-status-warning/30 p-4 shadow-lg">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex-1">
          <h3 className="font-semibold text-foreground mb-1">
            🍪 Cookies are disabled
          </h3>
          <p className="text-sm text-muted-foreground">
            Some features may not work correctly. Please enable cookies in your
            browser settings for the best experience.
          </p>
          <details className="mt-2">
            <summary className="text-xs text-muted-foreground cursor-pointer hover:underline">
              What&apos;s affected?
            </summary>
            <ul className="text-xs text-muted-foreground mt-2 ml-4 list-disc space-y-1">
              <li>
                Your briefs and preferences won&apos;t be saved between visits
              </li>
              <li>You&apos;ll need to log in on every page (if using auth)</li>
              <li>Rate limits may be stricter</li>
            </ul>
          </details>
        </div>

        <button
          onClick={handleDismiss}
          className="px-4 py-2 text-sm font-medium text-foreground bg-status-warning/20 hover:bg-status-warning/30 rounded-md transition-colors whitespace-nowrap"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
