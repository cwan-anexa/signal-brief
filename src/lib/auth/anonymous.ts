/**
 * Anonymous Session Management
 *
 * Provides stable anonymous identifiers for unauthenticated users.
 * Used for rate limiting and usage tracking before login.
 *
 * Key Concepts:
 * - httpOnly cookie: Not accessible via JavaScript (reduces XSS risk)
 * - 7-day lifetime: Balances stability with privacy
 * - Edge-compatible: Works in Next.js middleware (Edge runtime)
 * - Clean identity: Cookie deleted on login to prevent dual-identity issues
 *
 * Usage:
 * - Call ensureAnonSessionCookie() in middleware for unauthenticated users only
 * - Call deleteAnonSessionCookie() after successful OAuth login
 * - Use getAnonSessionId() to read session ID from cookies
 *
 * Rate Limiting Pattern:
 * - If user is logged in, use user.id
 * - Otherwise, use anonymous session ID
 *
 * @see src/middleware.ts for middleware integration
 * @see src/app/auth/callback/route.ts for cookie deletion on login
 */

import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

/**
 * Cookie name for anonymous session tracking
 */
export const ANON_COOKIE_NAME = "anon_session";

/**
 * Cookie configuration
 */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days in seconds

/**
 * Generate a new anonymous session ID using cryptographically secure random UUID
 */
function generateAnonSessionId(): string {
  return crypto.randomUUID();
}

/**
 * Get anonymous session ID from Next.js request cookies
 * Compatible with Edge runtime (middleware)
 *
 * @param request - Next.js request object
 * @returns Anonymous session ID if present, undefined otherwise
 */
export function getAnonSessionIdFromRequest(
  request: NextRequest
): string | undefined {
  return request.cookies.get(ANON_COOKIE_NAME)?.value;
}

/**
 * Get anonymous session ID from Next.js cookies() (Server Components/Route Handlers)
 * NOT compatible with Edge runtime - use getAnonSessionIdFromRequest() in middleware
 *
 * @returns Promise resolving to anonymous session ID if present, undefined otherwise
 */
export async function getAnonSessionId(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(ANON_COOKIE_NAME)?.value;
}

/**
 * Ensure anonymous session cookie exists on the response
 * If missing, generates a new session ID and sets the cookie
 *
 * This function is middleware-friendly and works in Edge runtime.
 *
 * @param request - Next.js request object
 * @param response - Next.js response object to set cookie on
 * @returns The session ID (existing or newly created)
 *
 * @example
 * ```typescript
 * export async function middleware(request: NextRequest) {
 *   const response = NextResponse.next();
 *   ensureAnonSessionCookie(request, response);
 *   return response;
 * }
 * ```
 */
export function ensureAnonSessionCookie(
  request: NextRequest,
  response: NextResponse
): string {
  // Check if cookie already exists
  const existingId = getAnonSessionIdFromRequest(request);

  if (existingId) {
    // Cookie exists, no action needed
    return existingId;
  }

  // Generate new session ID
  const newSessionId = generateAnonSessionId();

  // Set cookie on response with security options
  response.cookies.set(ANON_COOKIE_NAME, newSessionId, {
    httpOnly: true, // Not accessible via JavaScript (XSS protection)
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax", // CSRF protection while allowing normal navigation
    path: "/", // Available across entire site
    maxAge: COOKIE_MAX_AGE, // 7 days
  });

  return newSessionId;
}

/**
 * Delete anonymous session cookie from response
 * Called after successful OAuth login to prevent dual identity
 *
 * This prevents the scenario where both authentication cookie and anonymous
 * cookie coexist, which can cause confusion in rate limiting and orphan
 * anonymous activity data.
 *
 * @param response - Next.js response object to delete cookie from
 *
 * @example
 * ```typescript
 * // In OAuth callback route after successful login
 * const response = NextResponse.redirect(`${origin}/trackers`);
 * deleteAnonSessionCookie(response);
 * return response;
 * ```
 */
export function deleteAnonSessionCookie(response: NextResponse): void {
  response.cookies.delete(ANON_COOKIE_NAME);
}
