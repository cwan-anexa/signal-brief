/**
 * Anonymous Session Tests
 * Tests anonymous session cookie creation and retrieval
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import {
  ANON_COOKIE_NAME,
  getAnonSessionIdFromRequest,
  ensureAnonSessionCookie,
  deleteAnonSessionCookie,
} from "../anonymous";

describe("Anonymous Session Management", () => {
  describe("Constants", () => {
    it("should export correct cookie name", () => {
      expect(ANON_COOKIE_NAME).toBe("anon_session");
    });
  });

  describe("getAnonSessionIdFromRequest", () => {
    it("should return undefined when cookie does not exist", () => {
      const request = new NextRequest(new URL("http://localhost:3000/"));
      const sessionId = getAnonSessionIdFromRequest(request);
      expect(sessionId).toBeUndefined();
    });

    it("should return session ID when cookie exists", () => {
      const request = new NextRequest(new URL("http://localhost:3000/"));
      const testSessionId = "test-session-id-123";

      request.cookies.set(ANON_COOKIE_NAME, testSessionId);

      const sessionId = getAnonSessionIdFromRequest(request);
      expect(sessionId).toBe(testSessionId);
    });

    it("should handle multiple cookies and return only anon_session", () => {
      const request = new NextRequest(new URL("http://localhost:3000/"));
      const testSessionId = "anon-id-456";

      request.cookies.set("other_cookie", "other-value");
      request.cookies.set(ANON_COOKIE_NAME, testSessionId);
      request.cookies.set("another_cookie", "another-value");

      const sessionId = getAnonSessionIdFromRequest(request);
      expect(sessionId).toBe(testSessionId);
    });
  });

  describe("ensureAnonSessionCookie", () => {
    // Mock crypto.randomUUID for predictable testing
    const mockUUID = "550e8400-e29b-41d4-a716-446655440000";

    beforeEach(() => {
      // Reset crypto mock before each test
      global.crypto = {
        randomUUID: jest.fn(() => mockUUID),
      } as any;
    });

    it("should create new session ID when cookie does not exist", () => {
      const request = new NextRequest(new URL("http://localhost:3000/"));
      const response = NextResponse.next();

      const sessionId = ensureAnonSessionCookie(request, response);

      // Should return the generated UUID
      expect(sessionId).toBe(mockUUID);
      expect(crypto.randomUUID).toHaveBeenCalledTimes(1);

      // Should set cookie on response
      const cookie = response.cookies.get(ANON_COOKIE_NAME);
      expect(cookie).toBeDefined();
      expect(cookie?.value).toBe(mockUUID);
    });

    it("should NOT create new session when cookie already exists", () => {
      const existingSessionId = "existing-session-id";
      const request = new NextRequest(new URL("http://localhost:3000/"));
      request.cookies.set(ANON_COOKIE_NAME, existingSessionId);

      const response = NextResponse.next();

      const sessionId = ensureAnonSessionCookie(request, response);

      // Should return existing session ID
      expect(sessionId).toBe(existingSessionId);

      // Should NOT call randomUUID
      expect(crypto.randomUUID).not.toHaveBeenCalled();

      // Cookie should NOT be set on response (no change needed)
      const cookie = response.cookies.get(ANON_COOKIE_NAME);
      expect(cookie).toBeUndefined();
    });

    it("should set cookie with correct security options in production", () => {
      const originalEnv = process.env.NODE_ENV;
      Object.defineProperty(process.env, "NODE_ENV", {
        value: "production",
        configurable: true,
      });

      const request = new NextRequest(new URL("http://localhost:3000/"));
      const response = NextResponse.next();

      ensureAnonSessionCookie(request, response);

      const cookie = response.cookies.get(ANON_COOKIE_NAME);
      expect(cookie).toBeDefined();

      // Check cookie options
      // Note: NextResponse.cookies.get() returns limited info
      // We'll verify by checking the Set-Cookie header
      const setCookieHeader = response.headers.get("set-cookie");
      expect(setCookieHeader).toContain("anon_session=");
      expect(setCookieHeader).toContain("HttpOnly");
      expect(setCookieHeader).toContain("Secure"); // Should be Secure in production
      expect(setCookieHeader?.toLowerCase()).toContain("samesite=lax");
      expect(setCookieHeader).toContain("Path=/");
      expect(setCookieHeader).toContain("Max-Age=604800"); // 7 days = 604800 seconds

      // Restore environment
      Object.defineProperty(process.env, "NODE_ENV", {
        value: originalEnv,
        configurable: true,
      });
    });

    it("should set cookie without Secure flag in development", () => {
      const originalEnv = process.env.NODE_ENV;
      Object.defineProperty(process.env, "NODE_ENV", {
        value: "development",
        configurable: true,
      });

      const request = new NextRequest(new URL("http://localhost:3000/"));
      const response = NextResponse.next();

      ensureAnonSessionCookie(request, response);

      const setCookieHeader = response.headers.get("set-cookie");
      expect(setCookieHeader).toContain("anon_session=");
      expect(setCookieHeader).toContain("HttpOnly");
      expect(setCookieHeader).not.toContain("Secure"); // Should NOT be Secure in dev
      expect(setCookieHeader?.toLowerCase()).toContain("samesite=lax");

      // Restore environment
      Object.defineProperty(process.env, "NODE_ENV", {
        value: originalEnv,
        configurable: true,
      });
    });

    it("should generate valid UUID format", () => {
      // Generate a real UUID for this test
      const realUUID = "a1b2c3d4-e5f6-4789-a012-3456789abcde";
      global.crypto = {
        randomUUID: jest.fn(() => realUUID),
      } as any;

      const request = new NextRequest(new URL("http://localhost:3000/"));
      const response = NextResponse.next();

      const sessionId = ensureAnonSessionCookie(request, response);

      // Validate UUID v4 format
      // Format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
      // where x is any hex digit, 4 is the version, y is one of [89ab]
      const uuidV4Regex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(sessionId).toMatch(uuidV4Regex);
      expect(sessionId).toBe(realUUID);
    });

    it("should handle multiple requests with same session", () => {
      const request1 = new NextRequest(new URL("http://localhost:3000/"));
      const response1 = NextResponse.next();

      // First request creates session
      const sessionId1 = ensureAnonSessionCookie(request1, response1);
      expect(sessionId1).toBe(mockUUID);

      // Simulate second request with the cookie from first response
      const request2 = new NextRequest(new URL("http://localhost:3000/page"));
      request2.cookies.set(
        ANON_COOKIE_NAME,
        response1.cookies.get(ANON_COOKIE_NAME)!.value
      );
      const response2 = NextResponse.next();

      // Second request should reuse session
      const sessionId2 = ensureAnonSessionCookie(request2, response2);
      expect(sessionId2).toBe(sessionId1);

      // crypto.randomUUID should only be called once (for first request)
      expect(crypto.randomUUID).toHaveBeenCalledTimes(1);
    });

    it("should set cookie with 7-day expiration", () => {
      const request = new NextRequest(new URL("http://localhost:3000/"));
      const response = NextResponse.next();

      ensureAnonSessionCookie(request, response);

      const setCookieHeader = response.headers.get("set-cookie");
      const sevenDaysInSeconds = 60 * 60 * 24 * 7; // 604800
      expect(setCookieHeader).toContain(`Max-Age=${sevenDaysInSeconds}`);
    });
  });

  describe("deleteAnonSessionCookie", () => {
    it("should delete anonymous session cookie from response", () => {
      const response = NextResponse.next();

      // Set a cookie first to simulate existing state
      response.cookies.set(ANON_COOKIE_NAME, "session-to-delete");

      // Delete the cookie
      deleteAnonSessionCookie(response);

      // Verify cookie is deleted (empty value and expired)
      const cookie = response.cookies.get(ANON_COOKIE_NAME);
      expect(cookie?.value).toBe("");
      expect(cookie?.expires).toEqual(new Date(0)); // Epoch = expired
    });

    it("should safely handle deleting non-existent cookie", () => {
      const response = NextResponse.next();

      // Delete a cookie that was never set
      expect(() => {
        deleteAnonSessionCookie(response);
      }).not.toThrow();

      // Cookie should be marked as deleted (empty value)
      const cookie = response.cookies.get(ANON_COOKIE_NAME);
      expect(cookie?.value).toBe("");
    });

    it("should work with NextResponse.redirect", () => {
      const redirectUrl = "http://localhost:3000/feed";
      const response = NextResponse.redirect(redirectUrl);

      // Set cookie first to simulate dual-identity scenario
      response.cookies.set(ANON_COOKIE_NAME, "anon-session-id");

      // Delete the cookie (simulating OAuth callback success)
      deleteAnonSessionCookie(response);

      // Verify redirect is preserved
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(redirectUrl);

      // Verify cookie is deleted (empty value)
      const cookie = response.cookies.get(ANON_COOKIE_NAME);
      expect(cookie?.value).toBe("");
      expect(cookie?.expires).toEqual(new Date(0));
    });

    it("should not affect other cookies when deleting", () => {
      const response = NextResponse.next();

      // Set multiple cookies
      response.cookies.set("other_cookie", "keep-this");
      response.cookies.set(ANON_COOKIE_NAME, "delete-this");
      response.cookies.set("another_cookie", "keep-this-too");

      // Delete only the anonymous session cookie
      deleteAnonSessionCookie(response);

      // Verify anonymous cookie is deleted (empty value)
      const anonCookie = response.cookies.get(ANON_COOKIE_NAME);
      expect(anonCookie?.value).toBe("");

      // Verify other cookies are preserved
      const otherCookie = response.cookies.get("other_cookie");
      expect(otherCookie?.value).toBe("keep-this");

      const anotherCookie = response.cookies.get("another_cookie");
      expect(anotherCookie?.value).toBe("keep-this-too");
    });

    it("should set proper deletion headers", () => {
      const response = NextResponse.next();

      // Set a cookie first
      response.cookies.set(ANON_COOKIE_NAME, "session-id");

      // Delete it
      deleteAnonSessionCookie(response);

      // Verify cookie is marked as deleted
      const cookie = response.cookies.get(ANON_COOKIE_NAME);
      expect(cookie?.value).toBe("");
      expect(cookie?.expires).toEqual(new Date(0));

      // Check Set-Cookie header indicates deletion
      const setCookieHeader = response.headers.get("set-cookie");
      expect(setCookieHeader).toContain(ANON_COOKIE_NAME);
      expect(setCookieHeader).toContain("Expires=Thu, 01 Jan 1970");
    });
  });

  describe("Integration Scenarios", () => {
    it("should support rate limiting flow - no existing cookie", () => {
      const mockUUID = "rate-limit-session-id";
      global.crypto = {
        randomUUID: jest.fn(() => mockUUID),
      } as any;

      const request = new NextRequest(new URL("http://localhost:3000/api/foo"));
      const response = NextResponse.next();

      // Simulate middleware ensuring anonymous session
      const actorId = ensureAnonSessionCookie(request, response);

      // Rate limiter would use this actorId
      expect(actorId).toBe(mockUUID);
      expect(actorId).toBeDefined();
    });

    it("should support rate limiting flow - existing cookie", () => {
      const existingSessionId = "existing-rate-limit-id";

      const request = new NextRequest(new URL("http://localhost:3000/api/foo"));
      request.cookies.set(ANON_COOKIE_NAME, existingSessionId);

      const response = NextResponse.next();

      // Simulate middleware ensuring anonymous session
      const actorId = ensureAnonSessionCookie(request, response);

      // Rate limiter would use the existing actorId
      expect(actorId).toBe(existingSessionId);
    });

    it("should work across different paths", () => {
      const mockUUID = "cross-path-session-id";
      global.crypto = {
        randomUUID: jest.fn(() => mockUUID),
      } as any;

      const paths = ["/", "/feed", "/api/digest", "/login"];

      for (const path of paths) {
        const request = new NextRequest(
          new URL(`http://localhost:3000${path}`)
        );
        const response = NextResponse.next();

        ensureAnonSessionCookie(request, response);

        const cookie = response.cookies.get(ANON_COOKIE_NAME);
        expect(cookie).toBeDefined();

        // Verify Path=/ makes it available across all routes
        const setCookieHeader = response.headers.get("set-cookie");
        expect(setCookieHeader).toContain("Path=/");
      }
    });

    it("should support OAuth login flow - delete after successful login", () => {
      const mockUUID = "anon-before-login";
      global.crypto = {
        randomUUID: jest.fn(() => mockUUID),
      } as any;

      // 1. Anonymous user visits site
      const request1 = new NextRequest(new URL("http://localhost:3000/"));
      const response1 = NextResponse.next();
      ensureAnonSessionCookie(request1, response1);

      const anonSessionId = response1.cookies.get(ANON_COOKIE_NAME)?.value;
      expect(anonSessionId).toBe(mockUUID);

      // 2. User logs in via OAuth callback
      const response2 = NextResponse.redirect("http://localhost:3000/feed");
      response2.cookies.set(ANON_COOKIE_NAME, anonSessionId!);

      // Delete anonymous cookie after successful login
      deleteAnonSessionCookie(response2);

      // 3. Verify cookie is deleted (empty value, expired)
      const deletedCookie = response2.cookies.get(ANON_COOKIE_NAME);
      expect(deletedCookie?.value).toBe("");
      expect(deletedCookie?.expires).toEqual(new Date(0));

      // 4. User navigates to protected route (authenticated)
      // Middleware should NOT recreate anonymous cookie
      const request3 = new NextRequest(new URL("http://localhost:3000/feed"));
      // User is authenticated, so ensureAnonSessionCookie won't be called
      // (verified in middleware tests)
    });
  });
});
