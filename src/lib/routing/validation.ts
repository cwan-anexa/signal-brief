/**
 * Route Validation & Security
 *
 * Prevents open redirect vulnerabilities by validating destination paths.
 * Uses allow-list approach — only known internal paths are accepted.
 */
import { ROUTE_GROUPS } from "./constants";

/**
 * All paths that are valid redirect destinations.
 * Combined from all route groups (marketing + auth + protected).
 */
const ALLOWED_PATH_PREFIXES: readonly string[] = [
  ...ROUTE_GROUPS.marketing,
  ...ROUTE_GROUPS.auth,
  ...ROUTE_GROUPS.protected,
];

/**
 * Validate that a destination path is safe for redirect.
 *
 * Prevents open redirect attacks by:
 * 1. Rejecting absolute URLs (https://evil.com)
 * 2. Rejecting protocol-relative URLs (//evil.com)
 * 3. Rejecting path traversal (/../etc/passwd)
 * 4. Rejecting encoded path traversal (%2e%2e, %2f, %5c)
 * 5. Only allowing paths starting with known route prefixes
 *
 * @param path - The destination path to validate
 * @returns true if the path is a safe internal redirect target
 *
 * @example
 * isAllowedDestination("/trackers")          // true
 * isAllowedDestination("/explore")           // true
 * isAllowedDestination("/development/123")   // true
 * isAllowedDestination("https://evil.com")   // false
 * isAllowedDestination("//evil.com")         // false
 * isAllowedDestination("/../etc/passwd")     // false
 * isAllowedDestination("/%2e%2e/etc")        // false (encoded path traversal)
 * isAllowedDestination("/unknown-page")      // false
 */
export function isAllowedDestination(path: string | null | undefined): boolean {
  if (!path) return false;

  // Must start with /
  if (!path.startsWith("/")) return false;

  // Reject protocol-relative URLs (//evil.com)
  if (path.startsWith("//")) return false;

  // Reject path traversal
  if (path.includes("..")) return false;

  // Reject encoded path traversal characters that could bypass checks after browser decode
  // %2e = '.', %2f = '/', %5c = '\'
  if (/%2e|%2f|%5c/i.test(path)) return false;

  // Check against allowed path prefixes
  return ALLOWED_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/**
 * Validate and extract a safe ?next parameter value.
 * Returns null if the value is missing or fails validation.
 *
 * @param searchParams - URL search params or raw value
 * @returns Validated path or null
 */
export function getValidatedNext(
  searchParams: URLSearchParams | string | null | undefined
): string | null {
  let next: string | null = null;

  if (searchParams instanceof URLSearchParams) {
    next = searchParams.get("next");
  } else if (typeof searchParams === "string") {
    next = searchParams;
  }

  if (!next) return null;

  // Decode if needed (handles double-encoding)
  try {
    next = decodeURIComponent(next);
  } catch {
    return null; // Invalid encoding
  }

  // Protect against double-encoding: decode again and re-validate
  try {
    const doubleDecoded = decodeURIComponent(next);
    if (doubleDecoded !== next) {
      // Path was double-encoded — use the fully decoded version
      next = doubleDecoded;
    }
  } catch {
    // Already fully decoded, which is fine
  }

  return isAllowedDestination(next) ? next : null;
}
