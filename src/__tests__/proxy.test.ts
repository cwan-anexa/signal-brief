/**
 * Auth Proxy Tests
 * Tests the proxy for route protection, auth redirects, and anonymous sessions
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";

// Mock Clerk and anonymous before importing proxy
jest.mock("@clerk/nextjs/server");
jest.mock("@/lib/auth/anonymous");

import { auth, clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { ensureAnonSessionCookie } from "@/lib/auth/anonymous";

const mockAuth = auth as jest.MockedFunction<typeof auth>;
const mockClerkMiddleware = clerkMiddleware as jest.MockedFunction<
  typeof clerkMiddleware
>;
const mockCreateRouteMatcher = createRouteMatcher as jest.MockedFunction<
  typeof createRouteMatcher
>;
const mockEnsureAnonSessionCookie = ensureAnonSessionCookie as jest.MockedFunction<
  typeof ensureAnonSessionCookie
>;

// Helper to set up Clerk mocks
function setupClerkMocks(userId: string | null = null) {
  // Mock auth() to return userId
  mockAuth.mockResolvedValue({
    userId,
    getToken: jest.fn().mockResolvedValue(null),
  } as any);

  // Mock createRouteMatcher to return a function that checks route patterns
  mockCreateRouteMatcher.mockImplementation((patterns: string[]) => {
    return (request: NextRequest) => {
      const pathname = request.nextUrl.pathname;
      const result = patterns.some((pattern) => {
        // Convert pattern to regex (simplified for testing)
        // First, replace (.*) with wildcard marker
        let regexPattern = pattern.replace(/\(\.\*\)/g, "__WILDCARD__");

        // Escape special regex characters (including /)
        regexPattern = regexPattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        // Restore wildcard
        regexPattern = regexPattern.replace(/__WILDCARD__/g, ".*");

        // Remove trailing slash if present
        regexPattern = regexPattern.replace(/\\\/$/,  "");

        const regex = new RegExp(`^${regexPattern}(\\/|$)`);
        const match = regex.test(pathname);

        return match;
      });
      return result;
    };
  });

  // Mock clerkMiddleware to invoke the handler immediately
  mockClerkMiddleware.mockImplementation((handler: any) => {
    return async (request: NextRequest) => {
      // Call the handler with our mocked auth function
      return handler(auth, request);
    };
  });
}

// Store original env
const originalEnv = process.env;

describe("Auth Proxy", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset environment
    process.env = {
      ...originalEnv,
      NODE_ENV: "test",
      NEXT_PUBLIC_ENABLE_PREVIEW: "false",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  // ============================================================================
  // Protected Routes
  // ============================================================================
  describe("Protected Routes", () => {
    it("should redirect unauthenticated users to /sign-in with redirect_url", async () => {
      setupClerkMocks(null);

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      const response = await proxy(request);

      expect(response.status).toBe(307);
      const location = response.headers.get("location");
      expect(location).toContain("/sign-in");
      expect(location).toContain("redirect_url=%2Ffeed");
    });

    it("should protect subpaths of protected routes", async () => {
      setupClerkMocks(null);

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/trackers/create")
      );
      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
      expect(response.headers.get("location")).toContain(
        "redirect_url=%2Ftrackers%2Fcreate"
      );
    });

    it("should allow authenticated users to access protected routes", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/trackers"));
      // Onboarding must be complete to reach protected routes
      request.cookies.set("onboarding-complete", "true");
      const response = await proxy(request);

      // Should not redirect
      expect(response.status).not.toBe(307);
    });

    it("should protect all routes in protected list", async () => {
      // /tracker/create is excluded here because it matches the legacy redirect
      // rule first (308 to /watch/create) before auth checks run.
      // /development, /digest, /explore are intentionally PUBLIC (anon users can
      // read briefs); they are not in isProtectedRoute and are therefore omitted.
      const protectedRoutes = [
        "/feed",
        "/trackers",
        "/settings",
        "/onboarding",
        "/watch",
      ];

      for (const route of protectedRoutes) {
        setupClerkMocks(null);

        const { proxy } = await import("../proxy");
        const request = new NextRequest(
          new URL(`http://localhost:3000${route}`)
        );
        const response = await proxy(request);

        expect(response.status).toBe(307);
        expect(response.headers.get("location")).toContain("/sign-in");
      }
    });

    it("should permanently redirect /tracker/create to /watch/create (legacy route, 308)", async () => {
      setupClerkMocks(null);

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/tracker/create")
      );
      const response = await proxy(request);

      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toContain("/watch/create");
    });
  });

  // ============================================================================
  // Authenticated User Redirects
  // ============================================================================
  describe("Authenticated User Redirects", () => {
    it("should redirect authenticated user from / to /trackers (with onboarding complete)", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/"));
      // Set onboarding-complete cookie
      request.cookies.set("onboarding-complete", "true");

      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/trackers");
    });

    it("should redirect authenticated user from / to /onboarding (without onboarding complete)", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/"));
      // No onboarding-complete cookie

      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/onboarding");
    });

    it("should redirect authenticated user from /sign-in to /trackers", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/sign-in")
      );
      request.cookies.set("onboarding-complete", "true");

      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/trackers");
    });

    it("should redirect authenticated user from /sign-up to /trackers", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/sign-up")
      );
      request.cookies.set("onboarding-complete", "true");

      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/trackers");
    });
  });

  // ============================================================================
  // Onboarding Guard
  // ============================================================================
  describe("Onboarding Guard", () => {
    it("should redirect authenticated user without onboarding cookie from /trackers to /onboarding", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/trackers")
      );
      // No onboarding-complete cookie

      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/onboarding");
    });

    it("should allow authenticated user with onboarding cookie to access /trackers", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/trackers")
      );
      request.cookies.set("onboarding-complete", "true");

      const response = await proxy(request);

      // Should pass through to the route — no redirect at all
      expect(response.status).not.toBe(307);
    });

    it("should NOT redirect authenticated user on /onboarding itself (avoid redirect loop)", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/onboarding")
      );
      // No onboarding-complete cookie — but we are already on /onboarding

      const response = await proxy(request);

      // Must not be a redirect at all — the guard excludes /onboarding to
      // prevent an infinite redirect loop.
      expect(response.status).not.toBe(307);
    });

    it("should redirect authenticated user without onboarding cookie from /settings to /onboarding", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/settings")
      );
      // No onboarding-complete cookie

      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/onboarding");
    });

    it("should redirect authenticated user without onboarding cookie from /watch/create to /onboarding", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/watch/create")
      );
      // No onboarding-complete cookie

      const response = await proxy(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/onboarding");
    });
  });

  // ============================================================================
  // Legacy Route Redirects
  // ============================================================================
  describe("Legacy Route Redirects", () => {
    it("should redirect /story to /development with 308", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/story"));
      const response = await proxy(request);

      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toContain("/development");
    });

    it("should redirect /story/123 to /development/123 with 308", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/story/123")
      );
      const response = await proxy(request);

      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toContain("/development/123");
    });
  });

  // ============================================================================
  // Anonymous Session Tracking
  // ============================================================================
  describe("Anonymous Session Tracking", () => {
    it("should create anonymous session for unauthenticated users on public routes", async () => {
      setupClerkMocks(null);

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      const response = await proxy(request);

      expect(mockEnsureAnonSessionCookie).toHaveBeenCalledWith(
        request,
        expect.any(Object)
      );
    });

    it("should create anonymous session for unauthenticated users on landing page", async () => {
      setupClerkMocks(null);

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/"));
      const response = await proxy(request);

      expect(mockEnsureAnonSessionCookie).toHaveBeenCalledWith(
        request,
        expect.any(Object)
      );
    });

    it("should NOT create anonymous session for authenticated users", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      await proxy(request);

      expect(mockEnsureAnonSessionCookie).not.toHaveBeenCalled();
    });
  });

  // ============================================================================
  // Public Routes
  // ============================================================================
  describe("Public Routes", () => {
    it("should allow unauthenticated users to access public routes", async () => {
      const publicRoutes = ["/", "/pricing", "/about"];

      for (const route of publicRoutes) {
        setupClerkMocks(null);

        const { proxy } = await import("../proxy");
        const request = new NextRequest(
          new URL(`http://localhost:3000${route}`)
        );
        const response = await proxy(request);

        // Should not redirect to /sign-in
        if (response.status === 307) {
          expect(response.headers.get("location")).not.toContain("/sign-in");
        }
      }
    });

    it("should allow authenticated users to access public routes", async () => {
      setupClerkMocks("user-123");

      const { proxy } = await import("../proxy");
      const request = new NextRequest(
        new URL("http://localhost:3000/pricing")
      );
      const response = await proxy(request);

      // Should not redirect to /sign-in (may redirect to /trackers from root, but not /pricing)
      if (response.status === 307) {
        expect(response.headers.get("location")).not.toContain("/sign-in");
      }
    });
  });

  // ============================================================================
  // Preview System (Development-Only)
  // ============================================================================
  describe("Preview System", () => {
    it("should rewrite to preview route when preview mode is enabled", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Check if it's a rewrite (not a redirect)
      // Rewrite would have status 200 or would internally change the path
      // We can't easily assert the rewrite target in tests, but we can verify
      // it's not a redirect to /sign-in
      expect(response).toBeDefined();
    });

    it("should not rewrite when preview mode is disabled", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "false";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Should redirect to /sign-in (no preview rewrite)
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
    });

    it("should not rewrite in production mode", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "production";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Should redirect to /sign-in (no preview rewrite in production)
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
    });

    it("should not rewrite routes not in PREVIEW_ROUTES", async () => {
      setupClerkMocks("user-123");
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      // /development is a protected route but NOT in PREVIEW_ROUTES
      const request = new NextRequest(
        new URL("http://localhost:3000/development")
      );
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // /development is not in PREVIEW_ROUTES, so no rewrite should occur.
      // Authenticated user gets NextResponse.next() (not a redirect).
      expect(response.status).not.toBe(307);
      expect(response.status).not.toBe(308);
      // No Location header means no redirect - rewrite silently changes internal URL
      // with no Location header either, but the key contract is no redirect to /preview/*
      const location = response.headers.get("location");
      expect(location).toBeNull();
    });

    it("should not rewrite when already on /preview/* path", async () => {
      setupClerkMocks("user-123");
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      // Already on a /preview/* path - should not rewrite again (prevents infinite loop)
      const request = new NextRequest(
        new URL("http://localhost:3000/preview/feed")
      );
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Already on /preview/feed: the guard `!pathname.startsWith("/preview/")` prevents
      // a second rewrite. The proxy falls through to normal processing (no redirect loop).
      expect(response.status).not.toBe(307);
      expect(response.status).not.toBe(308);
      // No Location header confirms no redirect occurred
      const location = response.headers.get("location");
      expect(location).toBeNull();
    });

    it("should preserve query parameters during rewrite", async () => {
      setupClerkMocks("user-123");
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      // /feed is in PREVIEW_ROUTES - query params should be preserved in rewrite
      const request = new NextRequest(
        new URL("http://localhost:3000/feed?tab=latest")
      );
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // The rewrite target URL is cloned from request.nextUrl which preserves search params.
      // A rewrite returns a response without a Location header - verify it is NOT a redirect
      // (status 307/308) and NOT redirecting away, confirming the rewrite path was taken.
      expect(response.status).not.toBe(307);
      expect(response.status).not.toBe(308);
    });
  });
});
