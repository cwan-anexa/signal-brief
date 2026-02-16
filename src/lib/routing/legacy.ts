/**
 * Legacy Route Redirects
 *
 * Maps old route patterns to new routes.
 * Used by proxy for permanent redirects (308).
 */
import { LEGACY_REDIRECTS } from "./constants";

/**
 * Check if a path matches a legacy route pattern and return the new path.
 *
 * @param pathname - The request pathname to check
 * @returns New pathname if legacy match found, null otherwise
 *
 * @example
 * getLegacyRedirect("/story/123")  // → "/development/123"
 * getLegacyRedirect("/story/abc")  // → "/development/abc"
 * getLegacyRedirect("/trackers")   // → null (not a legacy route)
 */
export function getLegacyRedirect(pathname: string): string | null {
  for (const [oldPrefix, newPrefix] of Object.entries(LEGACY_REDIRECTS)) {
    // Match exact prefix with trailing slash (e.g., /story/ → /development/)
    const oldPrefixWithSlash = `${oldPrefix}/`;
    if (pathname.startsWith(oldPrefixWithSlash)) {
      return pathname.replace(oldPrefixWithSlash, `${newPrefix}/`);
    }
    // Also match exact path without trailing content
    if (pathname === oldPrefix) {
      return newPrefix;
    }
  }
  return null;
}
