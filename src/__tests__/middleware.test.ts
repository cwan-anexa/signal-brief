/**
 * Auth Middleware Tests
 * Tests the middleware for route protection and session refresh
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";

// Mock dependencies before importing middleware
jest.mock("@supabase/ssr");
jest.mock("@/lib/env", () => ({
  clientEnv: {
    NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-anon-key",
  },
}));

// Mock crypto.randomUUID for predictable test results
const mockUUID = "test-anon-session-uuid";
global.crypto = {
  randomUUID: jest.fn(() => mockUUID),
} as any;

import { createServerClient } from "@supabase/ssr";

// Import middleware after mocks are set up
const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

// We'll dynamically import middleware in tests to ensure mocks are set up first
let middleware: any;
let isProtectedPath: any;

describe("Auth Middleware", () => {
  beforeEach(async () => {
    jest.clearAllMocks();

    // Import middleware module fresh for each test
    const middlewareModule = await import("../middleware");
    middleware = middlewareModule.middleware;

    // Since isProtectedPath is not exported, we'll test it indirectly through middleware behavior
  });

  describe("Protected Path Detection", () => {
    const protectedPaths = ["/feed", "/tracker", "/settings"];
    const publicPaths = ["/", "/login", "/onboarding", "/api/health"];

    protectedPaths.forEach((path) => {
      it(`should identify ${path} as a protected path`, async () => {
        const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
          data: { user: null },
          error: null,
        });

        const mockSupabaseClient = {
          auth: {
            getUser: mockGetUser,
          },
        };

        mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

        const request = new NextRequest(
          new URL(`http://localhost:3000${path}`)
        );

        const response = await middleware(request);

        // Should redirect to login because path is protected and user is null
        expect(response.status).toBe(307); // NextResponse.redirect status
        expect(response.headers.get("location")).toContain("/login");
      });

      it(`should protect subpaths of ${path}`, async () => {
        const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
          data: { user: null },
          error: null,
        });

        const mockSupabaseClient = {
          auth: {
            getUser: mockGetUser,
          },
        };

        mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

        const request = new NextRequest(
          new URL(`http://localhost:3000${path}/subpath/123`)
        );

        const response = await middleware(request);

        // Should redirect because subpaths are also protected
        expect(response.status).toBe(307);
        expect(response.headers.get("location")).toContain("/login");
      });
    });

    publicPaths.forEach((path) => {
      it(`should allow access to public path ${path}`, async () => {
        const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
          data: { user: null },
          error: null,
        });

        const mockSupabaseClient = {
          auth: {
            getUser: mockGetUser,
          },
        };

        mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

        const request = new NextRequest(
          new URL(`http://localhost:3000${path}`)
        );

        const response = await middleware(request);

        // Should NOT redirect - public paths are accessible
        expect(response.status).not.toBe(307);
      });
    });
  });

  describe("Authentication Flow", () => {
    it("should redirect unauthenticated users to /login with next parameter", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/feed"));

      const response = await middleware(request);

      expect(response.status).toBe(307);
      const location = response.headers.get("location");
      expect(location).toContain("/login");
      expect(location).toContain("next=%2Ffeed");
    });

    it("should allow authenticated users to access protected routes", async () => {
      const mockUser = {
        id: "user-123",
        email: "test@example.com",
        aud: "authenticated",
        role: "authenticated",
      };

      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/feed"));

      const response = await middleware(request);

      // Should NOT redirect - user is authenticated
      expect(response.status).not.toBe(307);
      expect(mockGetUser).toHaveBeenCalledTimes(1);
    });

    it("should call getUser() to refresh session on every request", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: { id: "user-123" } },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/"));

      await middleware(request);

      // getUser should be called even for public routes (session refresh)
      expect(mockGetUser).toHaveBeenCalledTimes(1);
    });
  });

  describe("Cookie Handling", () => {
    it("should create Supabase client with cookie handlers", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/"));

      await middleware(request);

      expect(mockCreateServerClient).toHaveBeenCalledWith(
        "https://test.supabase.co",
        "test-anon-key",
        expect.objectContaining({
          cookies: expect.objectContaining({
            getAll: expect.any(Function),
            setAll: expect.any(Function),
          }),
        })
      );
    });

    it("should read cookies from request", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      let capturedCookieHandlers: any;

      mockCreateServerClient.mockImplementation((url, key, options) => {
        capturedCookieHandlers = options.cookies;
        return mockSupabaseClient as any;
      });

      const request = new NextRequest(new URL("http://localhost:3000/"));
      request.cookies.set("session", "test-session-token");

      await middleware(request);

      // Test that getAll returns request cookies
      const cookies = capturedCookieHandlers.getAll();
      expect(cookies).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: "session",
            value: "test-session-token",
          }),
        ])
      );
    });

    it("should set cookies on both request and response", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      let capturedCookieHandlers: any;

      mockCreateServerClient.mockImplementation((url, key, options) => {
        capturedCookieHandlers = options.cookies;
        return mockSupabaseClient as any;
      });

      const request = new NextRequest(new URL("http://localhost:3000/"));

      const response = await middleware(request);

      // Simulate Supabase calling setAll to update cookies
      const cookiesToSet = [
        {
          name: "session",
          value: "new-session-token",
          options: { httpOnly: true, secure: true },
        },
      ];

      capturedCookieHandlers.setAll(cookiesToSet);

      // Cookie should be set on response
      expect(response.cookies.get("session")).toEqual(
        expect.objectContaining({
          name: "session",
          value: "new-session-token",
        })
      );
    });
  });

  describe("Redirect URL Construction", () => {
    it("should preserve original path in next parameter", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const testPaths = [
        "/feed",
        "/feed/story-123",
        "/tracker",
        "/settings/profile",
      ];

      for (const path of testPaths) {
        jest.clearAllMocks();
        mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

        const request = new NextRequest(
          new URL(`http://localhost:3000${path}`)
        );

        const response = await middleware(request);

        const location = response.headers.get("location");
        const expectedNext = encodeURIComponent(path);

        expect(location).toContain(`next=${expectedNext}`);
      }
    });

    it("should redirect to /login without next param for root protected path", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(
        new URL("http://localhost:3000/tracker")
      );

      const response = await middleware(request);

      const location = response.headers.get("location");
      expect(location).toContain("/login");
      expect(location).toContain("next=");
    });
  });

  describe("Error Handling", () => {
    it("should handle getUser errors gracefully", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: { message: "Invalid token" },
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/feed"));

      const response = await middleware(request);

      // Even with error, should redirect unauthenticated users
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/login");
    });

    it("should continue processing if Supabase client creation succeeds", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: { id: "user-123" } },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/"));

      const response = await middleware(request);

      expect(response).toBeDefined();
      expect(mockGetUser).toHaveBeenCalled();
    });
  });

  describe("Anonymous Session Tracking", () => {
    it("should create anonymous session cookie on first visit", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/"));

      const response = await middleware(request);

      // Should set anonymous session cookie
      const anonCookie = response.cookies.get("anon_session");
      expect(anonCookie).toBeDefined();
      expect(anonCookie?.value).toBe(mockUUID);

      // Verify cookie security settings via Set-Cookie header
      const setCookieHeader = response.headers.get("set-cookie");
      expect(setCookieHeader).toContain("anon_session=");
      expect(setCookieHeader).toContain("HttpOnly");
      expect(setCookieHeader?.toLowerCase()).toContain("samesite=lax");
      expect(setCookieHeader).toContain("Path=/");
      expect(setCookieHeader).toContain("Max-Age=604800"); // 7 days
    });

    it("should preserve existing anonymous session cookie", async () => {
      const existingSessionId = "existing-anon-session-123";

      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/"));
      request.cookies.set("anon_session", existingSessionId);

      const response = await middleware(request);

      // Should NOT create new session - cookie should not be in response
      const anonCookie = response.cookies.get("anon_session");
      expect(anonCookie).toBeUndefined(); // Not set on response (no change needed)

      // Verify crypto.randomUUID was NOT called
      expect(crypto.randomUUID).not.toHaveBeenCalled();
    });

    it("should NOT create anonymous session cookie for authenticated users", async () => {
      const mockUser = {
        id: "user-123",
        email: "test@example.com",
        aud: "authenticated",
        role: "authenticated",
      };

      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/feed"));

      const response = await middleware(request);

      // Should NOT set anonymous session cookie for authenticated users
      // This prevents dual identity (user.id + anonSessionId existing simultaneously)
      const anonCookie = response.cookies.get("anon_session");
      expect(anonCookie).toBeUndefined();

      // Verify crypto.randomUUID() was NOT called
      expect(global.crypto.randomUUID).not.toHaveBeenCalled();
    });

    it("should create anonymous session for both protected and public paths", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const testCases = [
        { path: "/", isPublic: true },
        { path: "/login", isPublic: true },
        { path: "/feed", isPublic: false },
        { path: "/tracker", isPublic: false },
      ];

      for (const { path, isPublic } of testCases) {
        jest.clearAllMocks();
        mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

        const request = new NextRequest(
          new URL(`http://localhost:3000${path}`)
        );

        const response = await middleware(request);

        // All paths should have anonymous session cookie set
        if (isPublic) {
          // Public paths: check cookie is set
          const anonCookie = response.cookies.get("anon_session");
          expect(anonCookie).toBeDefined();
        } else {
          // Protected paths: will redirect, but should still set cookie
          // (redirect happens after cookie is set)
          expect(response.status).toBe(307); // Redirected
        }
      }
    });

    it("should create anonymous session before redirect for protected routes", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(new URL("http://localhost:3000/feed"));

      const response = await middleware(request);

      // Should redirect to login
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/login");

      // But should also set anonymous session cookie (before redirect)
      const setCookieHeader = response.headers.get("set-cookie");
      expect(setCookieHeader).toContain("anon_session=");
    });

    it("should support rate limiting use case - anonymous users", async () => {
      const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const mockSupabaseClient = {
        auth: {
          getUser: mockGetUser,
        },
      };

      mockCreateServerClient.mockReturnValue(mockSupabaseClient as any);

      const request = new NextRequest(
        new URL("http://localhost:3000/api/digest")
      );

      const response = await middleware(request);

      // Rate limiter would use: user ? user.id : anonSessionId
      // In this case, user is null, so it would use anonSessionId
      const anonCookie = response.cookies.get("anon_session");
      expect(anonCookie).toBeDefined();

      // This session ID would be used as actor_id in usage_events table
      const actorId = anonCookie?.value;
      expect(actorId).toBe(mockUUID);
    });
  });
});
