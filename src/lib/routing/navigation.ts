/**
 * Navigation Decision Logic
 *
 * All "where should the user go?" decisions centralized here.
 * Pure functions — no side effects, Edge-compatible.
 */
import { ROUTES, ROUTE_GROUPS, ONBOARDING_COOKIE_NAME } from "./constants";
import type { NextRequest, NextResponse } from "next/server";

// ── Path Classification ──

/**
 * Check if a path requires authentication.
 * Uses startsWith to match dynamic sub-routes (e.g., /development/123).
 */
export function isProtectedPath(pathname: string): boolean {
  return ROUTE_GROUPS.protected.some((path) => pathname.startsWith(path));
}

/**
 * Check if authenticated users should be redirected away from this path.
 * Exact match only (landing, login, signup pages).
 */
export function shouldRedirectAuthenticated(pathname: string): boolean {
  return ROUTE_GROUPS.authRedirect.includes(pathname);
}

// ── Post-Auth Destination Logic ──

/**
 * Determine where to redirect after authentication.
 *
 * @param hasCompletedOnboarding - Whether user has completed onboarding
 * @param next - Optional destination from ?next parameter (already validated)
 * @returns Destination path
 */
export function getPostAuthDestination(
  hasCompletedOnboarding: boolean,
  next?: string | null
): string {
  if (!hasCompletedOnboarding) {
    // Always go to onboarding first if not completed
    // Preserve next for after onboarding
    return next
      ? `${ROUTES.ONBOARDING}?next=${encodeURIComponent(next)}`
      : ROUTES.ONBOARDING;
  }

  // Use validated next destination, or default to trackers
  return next || ROUTES.TRACKERS;
}

/**
 * Determine where to redirect after completing onboarding.
 *
 * @param next - Optional destination from ?next parameter (already validated)
 * @returns Destination path
 */
export function getPostOnboardingDestination(next?: string | null): string {
  return next || ROUTES.TRACKERS;
}

// ── Cookie Helpers (Edge-compatible) ──

/**
 * Set the onboarding completion cookie on a response.
 * Session-scoped (no maxAge) — auto-clears on browser close.
 */
export function setOnboardingCookie(response: NextResponse): void {
  response.cookies.set(ONBOARDING_COOKIE_NAME, "true", {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    // No maxAge = session cookie (auto-clears on browser close)
  });
}

/**
 * Clear the onboarding completion cookie.
 * CRITICAL: Must be called on sign-out to prevent cross-account pollution.
 *
 * Bug fixed: Without this, User A signs out → User B signs up →
 * User A's onboarding cookie makes User B skip onboarding.
 */
export function clearOnboardingCookie(response: NextResponse): void {
  response.cookies.delete(ONBOARDING_COOKIE_NAME);
}

/**
 * Check if the onboarding completion cookie exists on a request.
 * Edge-compatible — reads from request cookies.
 */
export function hasOnboardingCookie(request: NextRequest): boolean {
  return request.cookies.has(ONBOARDING_COOKIE_NAME);
}
