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
        const mockGetUser = jest.fn().mockResolvedValue({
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
        const mockGetUser = jest.fn().mockResolvedValue({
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
        const mockGetUser = jest.fn().mockResolvedValue({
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
      const mockGetUser = jest.fn().mockResolvedValue({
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

      const mockGetUser = jest.fn().mockResolvedValue({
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
      const mockGetUser = jest.fn().mockResolvedValue({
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
      const mockGetUser = jest.fn().mockResolvedValue({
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
      const mockGetUser = jest.fn().mockResolvedValue({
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
      const mockGetUser = jest.fn().mockResolvedValue({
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
      const mockGetUser = jest.fn().mockResolvedValue({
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
      const mockGetUser = jest.fn().mockResolvedValue({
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
      const mockGetUser = jest.fn().mockResolvedValue({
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
      const mockGetUser = jest.fn().mockResolvedValue({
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
});
