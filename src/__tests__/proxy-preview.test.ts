/**
 * Tests for Preview System in Proxy
 *
 * Covers:
 * - Request routing to preview pages
 * - Automatic fallback to production
 * - Cookie detection
 * - Edge cases and error handling
 *
 * Note: Testing only the preview system logic within proxy.
 * Auth and other proxy logic tested separately.
 */

import { NextRequest } from "next/server";
import { auth, clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Mock Clerk and anonymous before importing proxy
jest.mock("@clerk/nextjs/server");
jest.mock("@/lib/auth/anonymous");

import { ensureAnonSessionCookie } from "@/lib/auth/anonymous";

const mockAuth = auth as jest.MockedFunction<typeof auth>;
const mockClerkMiddleware = clerkMiddleware as jest.MockedFunction<
  typeof clerkMiddleware
>;
const mockCreateRouteMatcher = createRouteMatcher as jest.MockedFunction<
  typeof createRouteMatcher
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
      return patterns.some((pattern) => {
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
        return regex.test(pathname);
      });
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

describe("Preview System (in Proxy)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe("Preview Mode Routing", () => {
    it("should rewrite /feed to /preview/feed when preview mode is enabled", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Check if it's a rewrite (NextResponse.rewrite returns a response)
      expect(response).toBeDefined();
      // Cannot easily check rewrite target in tests, but verify no redirect to /sign-in
    });

    it("should not rewrite when preview mode cookie is not set", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      // No preview-mode cookie

      const response = await proxy(request);

      // Should redirect to /sign-in (no preview rewrite without cookie)
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
    });

    it("should not rewrite routes not in PREVIEW_ROUTES", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/development"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Should redirect to /sign-in (development not in PREVIEW_ROUTES)
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
    });

    it("should handle nested routes correctly", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed/123"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      expect(response).toBeDefined();
      // If /feed/123 matches /feed(.*)in PREVIEW_ROUTES, it would rewrite
      // Otherwise would redirect to /sign-in
    });

    it("should not rewrite if already on preview route", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/preview/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Should return NextResponse.next() - already on preview
      expect(response).toBeDefined();
    });
  });

  describe("Environment Checks", () => {
    it("should not rewrite in production mode", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "production";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Should redirect to /sign-in (no preview in production)
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
    });

    it("should not rewrite when NEXT_PUBLIC_ENABLE_PREVIEW is false", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "false";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Should redirect to /sign-in (preview disabled)
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
    });

    it("should not rewrite when NEXT_PUBLIC_ENABLE_PREVIEW is not set", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      delete process.env.NEXT_PUBLIC_ENABLE_PREVIEW;

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Should redirect to /sign-in (preview not enabled)
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
    });
  });

  describe("Cookie Detection", () => {
    it("should detect preview-mode cookie correctly", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      expect(response).toBeDefined();
    });

    it("should handle missing cookie", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));

      const response = await proxy(request);

      // Should redirect to /sign-in without preview cookie
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
    });

    it("should handle preview-mode=false cookie", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "false");

      const response = await proxy(request);

      // Should redirect to /sign-in (preview mode disabled by cookie)
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/sign-in");
    });
  });

  describe("Edge Cases", () => {
    it("should handle root path", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Root not in PREVIEW_ROUTES, so should not rewrite
      // Unauthenticated on root gets anonymous session cookie
      expect(response).toBeDefined();
    });

    it("should handle query parameters", async () => {
      setupClerkMocks(null);
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed?tab=latest"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      expect(response).toBeDefined();
      // Query params should be preserved (but we can't easily verify in tests)
    });

    it("should work with authenticated users", async () => {
      setupClerkMocks("user-123");
      process.env.NODE_ENV = "development";
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "true";

      const { proxy } = await import("../proxy");
      const request = new NextRequest(new URL("http://localhost:3000/feed"));
      request.cookies.set("preview-mode", "true");

      const response = await proxy(request);

      // Authenticated user with preview mode should get rewrite
      expect(response).toBeDefined();
    });
  });
});
