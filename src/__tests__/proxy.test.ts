/**
 * Auth Proxy Tests
 * Tests the proxy for route protection, session refresh, and auth redirects
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";

// Mock dependencies before importing proxy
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

// Import proxy after mocks are set up
const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

// We'll dynamically import proxy in tests to ensure mocks are set up first
let proxy: any;

// Helper to create a mock Supabase client with consistent shape
function createMockClient(user: any, error: any = null) {
  const mockSignOut = jest.fn<() => Promise<any>>().mockResolvedValue({});
  const mockGetUser = jest.fn<() => Promise<any>>().mockResolvedValue({
    data: { user },
    error,
  });

  const client = {
    auth: {
      getUser: mockGetUser,
      signOut: mockSignOut,
    },
  };

  mockCreateServerClient.mockReturnValue(client as any);
  return { client, mockGetUser, mockSignOut };
}

describe("Auth Proxy", () => {
  beforeEach(async () => {
    jest.clearAllMocks();

    // Import proxy module fresh for each test
    const proxyModule = await import("../proxy");
    proxy = proxyModule.proxy;
  });

  // ============================================================================
  // Flow 1: Stale cookie → signOut + redirect to /login
  // ============================================================================
  describe("Flow 1: Stale cookie handling", () => {
    it("should sign out and redirect to /login when refresh token is not found", async () => {
      const { mockSignOut } = createMockClient(null, {
        message: "Invalid Refresh Token: Refresh Token Not Found",
        code: "refresh_token_not_found",
        status: 400,
      });

      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      const response = await proxy(request);

      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(response.status).toBe(307);
      const location = response.headers.get("location");
      expect(location).toContain("/login");
      expect(location).not.toContain("next=");
    });

    it("should clear stale cookies even on public routes", async () => {
      const { mockSignOut } = createMockClient(null, {
        message: "Invalid Refresh Token",
        code: "refresh_token_not_found",
        status: 400,
      });

      const request = new NextRequest(new URL("http://localhost:3000/"));
      const response = await proxy(request);

      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/login");
    });
  });

  // ============================================================================
  // Flow 2: Valid cookie → auto-redirect to /trackers
  // ============================================================================
  describe("Flow 2: Authenticated user auto-redirect", () => {
    const mockUser = { id: "user-123", email: "test@example.com" };

    it("should redirect authenticated user from / to /trackers", async () => {
      createMockClient(mockUser);
      const request = new NextRequest(new URL("http://localhost:3000/"));
      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/trackers");
    });

    it("should redirect authenticated user from /login to /trackers", async () => {
      createMockClient(mockUser);
      const request = new NextRequest(new URL("http://localhost:3000/login"));
      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/trackers");
    });

    it("should redirect authenticated user from /signup to /trackers", async () => {
      createMockClient(mockUser);
      const request = new NextRequest(new URL("http://localhost:3000/signup"));
      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/trackers");
    });

    it("should allow authenticated user to access protected routes normally", async () => {
      createMockClient(mockUser);
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      const response = await proxy(request);

      expect(response.status).not.toBe(307);
    });

    it("should allow authenticated user to access other public routes normally", async () => {
      createMockClient(mockUser);
      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      const response = await proxy(request);

      expect(response.status).not.toBe(307);
    });
  });

  // ============================================================================
  // Flow 3: No cookie / unauthenticated
  // ============================================================================
  describe("Flow 3: Unauthenticated users", () => {
    it("should redirect unauthenticated users to /login with next param on protected routes", async () => {
      createMockClient(null);
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      const response = await proxy(request);

      expect(response.status).toBe(307);
      const location = response.headers.get("location");
      expect(location).toContain("/login");
      expect(location).toContain("next=%2Ffeed");
    });

    it("should protect subpaths of protected routes", async () => {
      createMockClient(null);
      const request = new NextRequest(
        new URL("http://localhost:3000/tracker/create")
      );
      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/login");
    });

    it("should allow unauthenticated users to access public routes", async () => {
      createMockClient(null);
      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      const response = await proxy(request);

      expect(response.status).not.toBe(307);
    });

    it("should allow unauthenticated users to access /login", async () => {
      createMockClient(null);
      const request = new NextRequest(new URL("http://localhost:3000/login"));
      const response = await proxy(request);

      expect(response.status).not.toBe(307);
    });

    it("should allow unauthenticated users to access /", async () => {
      createMockClient(null);
      const request = new NextRequest(new URL("http://localhost:3000/"));
      const response = await proxy(request);

      expect(response.status).not.toBe(307);
    });

    it("should preserve original path in next parameter for all protected paths", async () => {
      const testPaths = [
        "/feed",
        "/feed/story-123",
        "/tracker",
        "/settings/profile",
      ];

      for (const path of testPaths) {
        jest.clearAllMocks();
        createMockClient(null);

        const request = new NextRequest(
          new URL(`http://localhost:3000${path}`)
        );
        const response = await proxy(request);

        const location = response.headers.get("location");
        const expectedNext = encodeURIComponent(path);
        expect(location).toContain(`next=${expectedNext}`);
      }
    });
  });

  // ============================================================================
  // Session refresh
  // ============================================================================
  describe("Session Refresh", () => {
    it("should call getUser() on every request to refresh session", async () => {
      const { mockGetUser } = createMockClient({ id: "user-123" });
      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      await proxy(request);

      expect(mockGetUser).toHaveBeenCalledTimes(1);
    });
  });

  // ============================================================================
  // Cookie handling
  // ============================================================================
  describe("Cookie Handling", () => {
    it("should create Supabase client with cookie handlers", async () => {
      createMockClient(null);
      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      await proxy(request);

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
      let capturedCookieHandlers: any;
      const mockClient = {
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: null },
            error: null,
          }),
          signOut: jest.fn<() => Promise<any>>().mockResolvedValue({}),
        },
      };

      mockCreateServerClient.mockImplementation((_url, _key, options) => {
        capturedCookieHandlers = options.cookies;
        return mockClient as any;
      });

      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      request.cookies.set("session", "test-session-token");

      await proxy(request);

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
      let capturedCookieHandlers: any;
      const mockClient = {
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: null },
            error: null,
          }),
          signOut: jest.fn<() => Promise<any>>().mockResolvedValue({}),
        },
      };

      mockCreateServerClient.mockImplementation((_url, _key, options) => {
        capturedCookieHandlers = options.cookies;
        return mockClient as any;
      });

      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      const response = await proxy(request);

      capturedCookieHandlers.setAll([
        {
          name: "session",
          value: "new-session-token",
          options: { httpOnly: true, secure: true },
        },
      ]);

      expect(response.cookies.get("session")).toEqual(
        expect.objectContaining({
          name: "session",
          value: "new-session-token",
        })
      );
    });
  });

  // ============================================================================
  // Error handling
  // ============================================================================
  describe("Error Handling", () => {
    it("should treat generic auth errors as unauthenticated (not trigger signOut)", async () => {
      const { mockSignOut } = createMockClient(null, {
        message: "Invalid token",
        code: "bad_jwt",
      });

      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      const response = await proxy(request);

      expect(mockSignOut).not.toHaveBeenCalled();
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/login");
    });
  });

  // ============================================================================
  // Anonymous session tracking
  // ============================================================================
  describe("Anonymous Session Tracking", () => {
    it("should create anonymous session cookie on first visit", async () => {
      createMockClient(null);
      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      const response = await proxy(request);

      const anonCookie = response.cookies.get("anon_session");
      expect(anonCookie).toBeDefined();
      expect(anonCookie?.value).toBe(mockUUID);

      const setCookieHeader = response.headers.get("set-cookie");
      expect(setCookieHeader).toContain("anon_session=");
      expect(setCookieHeader).toContain("HttpOnly");
      expect(setCookieHeader?.toLowerCase()).toContain("samesite=lax");
      expect(setCookieHeader).toContain("Path=/");
      expect(setCookieHeader).toContain("Max-Age=604800");
    });

    it("should preserve existing anonymous session cookie", async () => {
      createMockClient(null);
      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      request.cookies.set("anon_session", "existing-anon-session-123");

      const response = await proxy(request);

      const anonCookie = response.cookies.get("anon_session");
      expect(anonCookie).toBeUndefined();
      expect(crypto.randomUUID).not.toHaveBeenCalled();
    });

    it("should NOT create anonymous session cookie for authenticated users", async () => {
      createMockClient({ id: "user-123", email: "test@example.com" });
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      const response = await proxy(request);

      const anonCookie = response.cookies.get("anon_session");
      expect(anonCookie).toBeUndefined();
      expect(global.crypto.randomUUID).not.toHaveBeenCalled();
    });

    it("should include anonymous session cookie in redirect for protected routes", async () => {
      createMockClient(null);
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      const response = await proxy(request);

      expect(response.status).toBe(307);
      const setCookieHeader = response.headers.get("set-cookie");
      expect(setCookieHeader).toContain("anon_session=");
    });

    it("should support rate limiting use case - anonymous users", async () => {
      createMockClient(null);
      const request = new NextRequest(
        new URL("http://localhost:3000/api/digest")
      );
      const response = await proxy(request);

      const anonCookie = response.cookies.get("anon_session");
      expect(anonCookie).toBeDefined();
      expect(anonCookie?.value).toBe(mockUUID);
    });
  });
});
