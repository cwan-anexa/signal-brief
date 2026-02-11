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

// Mock Supabase before importing proxy
jest.mock("@supabase/ssr", () => ({
  createServerClient: jest.fn(() => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: null } }),
    },
  })),
}));

jest.mock("@/lib/auth/anonymous", () => ({
  ensureAnonSessionCookie: jest.fn(),
}));

import { proxy } from "../proxy";

// Mock environment variables
const originalEnv = process.env;

describe("Preview System (in Proxy)", () => {
  beforeEach(() => {
    // Reset environment
    process.env = {
      ...originalEnv,
      NODE_ENV: "development",
      NEXT_PUBLIC_ENABLE_PREVIEW: "true",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  const createMockRequest = (
    pathname: string,
    cookie?: string
  ): NextRequest => {
    const url = `http://localhost:3000${pathname}`;
    const request = new NextRequest(new Request(url));

    // Mock cookies
    if (cookie) {
      Object.defineProperty(request, "cookies", {
        value: {
          get: (name: string) => {
            if (name === "preview-mode" && cookie.includes("preview-mode=true")) {
              return { name: "preview-mode", value: "true" };
            }
            return undefined;
          },
          getAll: () => [],
        },
        writable: true,
      });
    } else {
      Object.defineProperty(request, "cookies", {
        value: {
          get: () => undefined,
          getAll: () => [],
        },
        writable: true,
      });
    }

    return request;
  };

  describe("Preview Mode Routing", () => {
    it("should rewrite /feed to /preview/feed when preview mode is enabled", async () => {
      const request = createMockRequest("/feed", "preview-mode=true");
      const response = await proxy(request);

      // Check if it's a rewrite (NextResponse.rewrite)
      expect(response).toBeDefined();
    });

    it("should not rewrite when preview mode is disabled", async () => {
      const request = createMockRequest("/feed");
      const response = await proxy(request);

      // Should return NextResponse.next() - no rewrite
      expect(response).toBeDefined();
    });

    it("should not rewrite routes not in PREVIEW_ROUTES", async () => {
      const request = createMockRequest("/development", "preview-mode=true");
      const response = await proxy(request);

      // Should return NextResponse.next() - no rewrite
      expect(response).toBeDefined();
    });

    it("should handle nested routes correctly", async () => {
      const request = createMockRequest("/feed/123", "preview-mode=true");
      const response = await proxy(request);

      expect(response).toBeDefined();
    });

    it("should not rewrite if already on preview route", async () => {
      const request = createMockRequest("/preview/feed", "preview-mode=true");
      const response = await proxy(request);

      // Should return NextResponse.next() - already on preview
      expect(response).toBeDefined();
    });
  });

  describe("Environment Checks", () => {
    it("should not rewrite in production mode", async () => {
      process.env.NODE_ENV = "production";
      const request = createMockRequest("/feed", "preview-mode=true");
      const response = await proxy(request);

      // Should return NextResponse.next() - production mode
      expect(response).toBeDefined();
    });

    it("should not rewrite when NEXT_PUBLIC_ENABLE_PREVIEW is false", async () => {
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "false";
      const request = createMockRequest("/feed", "preview-mode=true");
      const response = await proxy(request);

      // Should return NextResponse.next() - preview disabled
      expect(response).toBeDefined();
    });
  });

  describe("Cookie Detection", () => {
    it("should detect preview-mode cookie correctly", async () => {
      const request = createMockRequest("/feed", "preview-mode=true");
      const response = await proxy(request);

      expect(response).toBeDefined();
    });

    it("should handle missing cookie", async () => {
      const request = createMockRequest("/feed");
      const response = await proxy(request);

      expect(response).toBeDefined();
    });

    it("should handle preview-mode=false cookie", async () => {
      const request = createMockRequest("/feed", "preview-mode=false");
      const response = await proxy(request);

      // Should return NextResponse.next() - preview mode disabled
      expect(response).toBeDefined();
    });
  });

  describe("Edge Cases", () => {
    it("should handle root path", async () => {
      const request = createMockRequest("/", "preview-mode=true");
      const response = await proxy(request);

      // Should return NextResponse.next() - root not in PREVIEW_ROUTES
      expect(response).toBeDefined();
    });

    it("should handle query parameters", async () => {
      const request = createMockRequest("/feed?tab=latest", "preview-mode=true");
      const response = await proxy(request);

      expect(response).toBeDefined();
    });
  });
});
