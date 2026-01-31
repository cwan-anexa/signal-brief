/**
 * Rate Limit Identifier
 *
 * Gets a unique identifier for rate limiting, with fallback strategies
 * when cookies are disabled.
 */

import type { NextRequest } from "next/server";
import type { Actor } from "@/lib/auth/get-user";

/**
 * Get client IP address from request headers
 *
 * Checks multiple headers in order of reliability:
 * 1. x-real-ip (direct connection)
 * 2. x-forwarded-for (behind proxy/CDN)
 * 3. connection.remoteAddress (fallback)
 *
 * @param request - Next.js request object
 * @returns Client IP address or "unknown"
 */
export function getClientIp(request: NextRequest): string {
  // Try x-real-ip first (most reliable)
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;

  // Try x-forwarded-for (may have multiple IPs)
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    // Take first IP (original client)
    return forwardedFor.split(",")[0].trim();
  }

  // Fallback to unknown
  return "unknown";
}

/**
 * Get rate limit identifier with fallback strategy
 *
 * Strategy:
 * 1. If authenticated user → use user ID (most reliable)
 * 2. If anonymous with session → use session ID (reliable)
 * 3. If no session (cookies disabled) → use IP address (less reliable)
 *
 * @param actor - The actor making the request
 * @param request - Next.js request object (for IP fallback)
 * @param sessionWasCreated - Whether a fallback session was just created (indicates cookies disabled)
 * @returns Unique identifier for rate limiting
 *
 * @example
 * ```typescript
 * const actor = await getActor();
 * const identifier = getRateLimitIdentifier(actor, request, false);
 * // "user:abc-123" or "anon:def-456" or "ip:192.168.1.1"
 * ```
 */
export function getRateLimitIdentifier(
  actor: Actor,
  request: NextRequest,
  sessionWasCreated: boolean = false
): string {
  // 1. Authenticated user (most reliable)
  if (actor.actorType === "user") {
    return `user:${actor.userId}`;
  }

  // 2. Anonymous with session cookie
  // If session was just created this request, it means cookies are likely disabled
  // Fall back to IP-based limiting
  if (!sessionWasCreated) {
    return `anon:${actor.anonId}`;
  }

  // 3. Fallback to IP address (cookies disabled)
  const clientIp = getClientIp(request);
  return `ip:${clientIp}`;
}

/**
 * Get rate limit configuration based on identifier type
 *
 * Different limits for different identifier types:
 * - User: Highest limit (authenticated, most reliable)
 * - Session: Medium limit (anonymous, reliable)
 * - IP: Lowest limit (fallback, less reliable, shared IPs)
 *
 * @param identifier - Rate limit identifier
 * @returns Rate limit configuration
 *
 * @example
 * ```typescript
 * const config = getRateLimitConfig("user:abc-123");
 * // { limit: 100, window: 3600 }
 *
 * const config = getRateLimitConfig("ip:192.168.1.1");
 * // { limit: 10, window: 3600 } (stricter for IP-based)
 * ```
 */
export function getRateLimitConfig(identifier: string): {
  limit: number;
  window: number; // seconds
} {
  if (identifier.startsWith("user:")) {
    // Authenticated users: generous limit
    return {
      limit: 100, // 100 requests
      window: 3600, // per hour
    };
  }

  if (identifier.startsWith("anon:")) {
    // Anonymous with session: moderate limit
    return {
      limit: 20, // 20 requests
      window: 3600, // per hour
    };
  }

  // IP-based (cookies disabled): strict limit
  // Lower limit because:
  // - Multiple users might share same IP (corporate networks, VPNs)
  // - Less reliable identifier
  // - Potential for abuse
  return {
    limit: 10, // 10 requests
    window: 3600, // per hour
  };
}
