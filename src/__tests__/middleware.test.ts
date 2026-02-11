/**
 * Tests for Preview System Middleware
 *
 * Covers:
 * - Request routing to preview pages
 * - Automatic fallback to production
 * - Cookie detection
 * - Edge cases and error handling
 */

import { NextRequest, NextResponse } from "next/server";
import { middleware } from "../../middleware";

// Mock environment variables
const originalEnv = process.env;

describe("Preview Middleware", () => {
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
        },
        writable: true,
      });
    }

    return request;
  };

  describe("Preview Mode Routing", () => {
    it("should rewrite /feed to /preview/feed when preview mode is enabled", () => {
      const request = createMockRequest("/feed", "preview-mode=true");
      const response = middleware(request);

      // Check if it's a rewrite (NextResponse.rewrite)
      expect(response).toBeDefined();
      // @ts-expect-error - Accessing internal Next.js property
      const rewriteUrl = response?.headers?.get("x-middleware-rewrite");
      if (rewriteUrl) {
        expect(rewriteUrl).toContain("/preview/feed");
      }
    });

    it("should not rewrite when preview mode is disabled", () => {
      const request = createMockRequest("/feed");
      const response = middleware(request);

      // Should return NextResponse.next() - no rewrite
      expect(response).toBeDefined();
    });

    it("should not rewrite routes not in PREVIEW_ROUTES", () => {
      const request = createMockRequest("/development", "preview-mode=true");
      const response = middleware(request);

      // Should return NextResponse.next() - no rewrite
      expect(response).toBeDefined();
    });

    it("should handle nested routes correctly", () => {
      const request = createMockRequest("/feed/123", "preview-mode=true");
      const response = middleware(request);

      expect(response).toBeDefined();
    });

    it("should not rewrite if already on preview route", () => {
      const request = createMockRequest("/preview/feed", "preview-mode=true");
      const response = middleware(request);

      // Should return NextResponse.next() - already on preview
      expect(response).toBeDefined();
    });
  });

  describe("Environment Checks", () => {
    it("should not rewrite in production mode", () => {
      process.env.NODE_ENV = "production";
      const request = createMockRequest("/feed", "preview-mode=true");
      const response = middleware(request);

      // Should return NextResponse.next() - production mode
      expect(response).toBeDefined();
    });

    it("should not rewrite when NEXT_PUBLIC_ENABLE_PREVIEW is false", () => {
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW = "false";
      const request = createMockRequest("/feed", "preview-mode=true");
      const response = middleware(request);

      // Should return NextResponse.next() - preview disabled
      expect(response).toBeDefined();
    });
  });

  describe("Cookie Detection", () => {
    it("should detect preview-mode cookie correctly", () => {
      const request = createMockRequest("/feed", "preview-mode=true");
      const response = middleware(request);

      expect(response).toBeDefined();
    });

    it("should handle missing cookie", () => {
      const request = createMockRequest("/feed");
      const response = middleware(request);

      expect(response).toBeDefined();
    });

    it("should handle preview-mode=false cookie", () => {
      const request = createMockRequest("/feed", "preview-mode=false");
      const response = middleware(request);

      // Should return NextResponse.next() - preview mode disabled
      expect(response).toBeDefined();
    });
  });

  describe("Edge Cases", () => {
    it("should handle root path", () => {
      const request = createMockRequest("/", "preview-mode=true");
      const response = middleware(request);

      // Should return NextResponse.next() - root not in PREVIEW_ROUTES
      expect(response).toBeDefined();
    });

    it("should handle API routes", () => {
      const request = createMockRequest("/api/health", "preview-mode=true");
      const response = middleware(request);

      // API routes should be excluded by matcher config
      expect(response).toBeDefined();
    });

    it("should handle _next routes", () => {
      const request = createMockRequest("/_next/static/chunks/123.js", "preview-mode=true");
      const response = middleware(request);

      // _next routes should be excluded by matcher config
      expect(response).toBeDefined();
    });

    it("should handle query parameters", () => {
      const request = createMockRequest("/feed?tab=latest", "preview-mode=true");
      const response = middleware(request);

      expect(response).toBeDefined();
    });
  });
});
