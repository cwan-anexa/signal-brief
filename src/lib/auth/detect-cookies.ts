/**
 * Cookie Detection Utility
 *
 * Detects if cookies are disabled in the user's browser.
 * Used to show warnings and adjust functionality accordingly.
 */

/**
 * Detect if cookies are likely disabled based on session behavior
 *
 * Strategy:
 * - If we're creating fallback sessions frequently, cookies are likely disabled
 * - Track this in memory (per-session) to avoid redundant checks
 *
 * @param isCreatingFallbackSession - Whether this request created a fallback session
 * @returns true if cookies appear to be disabled
 */
export function detectCookiesDisabled(
  isCreatingFallbackSession: boolean
): boolean {
  // If we just created a fallback session, cookies are likely disabled
  // This is a heuristic - we can't be 100% sure without client-side JS
  return isCreatingFallbackSession;
}

/**
 * Client-side cookie detection (for use in React components)
 *
 * @returns true if cookies are enabled, false otherwise
 *
 * @example
 * ```tsx
 * "use client";
 * import { areCookiesEnabled } from "@/lib/auth/detect-cookies";
 *
 * export function CookieWarning() {
 *   const [cookiesEnabled, setCookiesEnabled] = useState(true);
 *
 *   useEffect(() => {
 *     setCookiesEnabled(areCookiesEnabled());
 *   }, []);
 *
 *   if (cookiesEnabled) return null;
 *
 *   return <div>Please enable cookies for full functionality</div>;
 * }
 * ```
 */
export function areCookiesEnabled(): boolean {
  if (typeof window === "undefined") return true; // SSR

  try {
    // Try to set a test cookie
    document.cookie = "cookietest=1; SameSite=Lax";
    const enabled = document.cookie.indexOf("cookietest=") !== -1;

    // Clean up
    document.cookie =
      "cookietest=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";

    return enabled;
  } catch {
    return false;
  }
}
