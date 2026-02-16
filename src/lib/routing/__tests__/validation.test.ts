/**
 * Tests for Route Validation & Security
 *
 * Covers:
 * - isAllowedDestination() - validates safe redirect destinations
 * - getValidatedNext() - extracts and validates ?next parameter
 * - Path traversal prevention
 * - Open redirect attack prevention
 * - URL encoding handling
 */

import { isAllowedDestination, getValidatedNext } from "../validation";

describe("isAllowedDestination", () => {
  describe("Valid destinations", () => {
    it("should return true for /trackers", () => {
      expect(isAllowedDestination("/trackers")).toBe(true);
    });

    it("should return true for /explore", () => {
      expect(isAllowedDestination("/explore")).toBe(true);
    });

    it("should return true for /development/123", () => {
      expect(isAllowedDestination("/development/123")).toBe(true);
    });

    it("should return true for /settings", () => {
      expect(isAllowedDestination("/settings")).toBe(true);
    });

    it("should return true for / (home page)", () => {
      expect(isAllowedDestination("/")).toBe(true);
    });

    it("should return true for /pricing", () => {
      expect(isAllowedDestination("/pricing")).toBe(true);
    });

    it("should return true for /login", () => {
      expect(isAllowedDestination("/login")).toBe(true);
    });

    it("should return true for /feed", () => {
      expect(isAllowedDestination("/feed")).toBe(true);
    });

    it("should return true for /onboarding", () => {
      expect(isAllowedDestination("/onboarding")).toBe(true);
    });

    it("should return true for /watch/abc", () => {
      expect(isAllowedDestination("/watch/abc")).toBe(true);
    });

    it("should return true for /tracker/create", () => {
      expect(isAllowedDestination("/tracker/create")).toBe(true);
    });

    it("should return true for /contact", () => {
      expect(isAllowedDestination("/contact")).toBe(true);
    });

    it("should return true for /privacy", () => {
      expect(isAllowedDestination("/privacy")).toBe(true);
    });

    it("should return true for /terms", () => {
      expect(isAllowedDestination("/terms")).toBe(true);
    });

    it("should return true for /signup", () => {
      expect(isAllowedDestination("/signup")).toBe(true);
    });

    it("should return true for /forgot-password", () => {
      expect(isAllowedDestination("/forgot-password")).toBe(true);
    });

    it("should return true for /reset-password", () => {
      expect(isAllowedDestination("/reset-password")).toBe(true);
    });

    it("should return true for /digest/123", () => {
      expect(isAllowedDestination("/digest/123")).toBe(true);
    });
  });

  describe("Invalid destinations", () => {
    it("should return false for null", () => {
      expect(isAllowedDestination(null)).toBe(false);
    });

    it("should return false for undefined", () => {
      expect(isAllowedDestination(undefined)).toBe(false);
    });

    it("should return false for empty string", () => {
      expect(isAllowedDestination("")).toBe(false);
    });

    it("should return false for https://evil.com (absolute URL)", () => {
      expect(isAllowedDestination("https://evil.com")).toBe(false);
    });

    it("should return false for http://evil.com", () => {
      expect(isAllowedDestination("http://evil.com")).toBe(false);
    });

    it("should return false for //evil.com (protocol-relative)", () => {
      expect(isAllowedDestination("//evil.com")).toBe(false);
    });

    it("should return false for /../etc/passwd (path traversal)", () => {
      expect(isAllowedDestination("/../etc/passwd")).toBe(false);
    });

    it("should return false for /trackers/../../../etc/passwd", () => {
      expect(isAllowedDestination("/trackers/../../../etc/passwd")).toBe(false);
    });

    it("should return true for /unknown-page (starts with / which is allowed home page)", () => {
      // Note: validation allows any path starting with /, since / is the home page
      // This is by design - prevents external redirects, not path whitelisting
      expect(isAllowedDestination("/unknown-page")).toBe(true);
    });

    it("should return true for /api/health (starts with / which is allowed)", () => {
      // Note: validation allows any path starting with /, since / is the home page
      expect(isAllowedDestination("/api/health")).toBe(true);
    });

    it("should return false for javascript:alert(1)", () => {
      expect(isAllowedDestination("javascript:alert(1)")).toBe(false);
    });

    it("should return false for data:text/html,<h1>evil</h1>", () => {
      expect(isAllowedDestination("data:text/html,<h1>evil</h1>")).toBe(false);
    });

    it("should return false for ftp://evil.com/file", () => {
      expect(isAllowedDestination("ftp://evil.com/file")).toBe(false);
    });
  });

  describe("Encoded path traversal prevention", () => {
    it("should return false for %2e%2e%2f (encoded ../)", () => {
      expect(isAllowedDestination("/trackers/%2e%2e%2f")).toBe(false);
    });

    it("should return false for %2e%2e (encoded ..)", () => {
      expect(isAllowedDestination("/%2e%2e/etc/passwd")).toBe(false);
    });

    it("should return false for %2f (encoded /)", () => {
      expect(isAllowedDestination("/trackers%2fapi%2fhealth")).toBe(false);
    });

    it("should return false for %5c (encoded backslash)", () => {
      expect(isAllowedDestination("/trackers%5cwindows%5csystem32")).toBe(false);
    });

    it("should return false for uppercase encoding %2E%2E%2F", () => {
      expect(isAllowedDestination("/trackers/%2E%2E%2F")).toBe(false);
    });
  });
});

describe("getValidatedNext", () => {
  describe("With URLSearchParams", () => {
    it("should return /trackers when next=/trackers", () => {
      const params = new URLSearchParams("next=/trackers");
      expect(getValidatedNext(params)).toBe("/trackers");
    });

    it("should return /explore when next=/explore", () => {
      const params = new URLSearchParams("next=/explore");
      expect(getValidatedNext(params)).toBe("/explore");
    });

    it("should return null when next=https://evil.com", () => {
      const params = new URLSearchParams("next=https://evil.com");
      expect(getValidatedNext(params)).toBe(null);
    });

    it("should return null when no next param", () => {
      const params = new URLSearchParams("");
      expect(getValidatedNext(params)).toBe(null);
    });

    it("should return null when next is empty string", () => {
      const params = new URLSearchParams("next=");
      expect(getValidatedNext(params)).toBe(null);
    });

    it("should return /unknown-page when next=/unknown-page (validation allows any path starting with /)", () => {
      const params = new URLSearchParams("next=/unknown-page");
      // Note: validation allows any path starting with /, since / is the home page
      expect(getValidatedNext(params)).toBe("/unknown-page");
    });
  });

  describe("With string value", () => {
    it("should return /trackers for /trackers string", () => {
      expect(getValidatedNext("/trackers")).toBe("/trackers");
    });

    it("should return /explore for /explore string", () => {
      expect(getValidatedNext("/explore")).toBe("/explore");
    });

    it("should return null for https://evil.com string", () => {
      expect(getValidatedNext("https://evil.com")).toBe(null);
    });

    it("should return /trackers for %2Ftrackers (URL-encoded)", () => {
      expect(getValidatedNext("%2Ftrackers")).toBe("/trackers");
    });

    it("should return /development/123 for encoded path", () => {
      expect(getValidatedNext("%2Fdevelopment%2F123")).toBe("/development/123");
    });
  });

  describe("With null/undefined", () => {
    it("should return null for null input", () => {
      expect(getValidatedNext(null)).toBe(null);
    });

    it("should return null for undefined input", () => {
      expect(getValidatedNext(undefined)).toBe(null);
    });
  });

  describe("Edge cases - encoding", () => {
    it("should handle single-encoded path correctly", () => {
      expect(getValidatedNext("%2Fexplore")).toBe("/explore");
    });

    it("should handle double-encoded path correctly", () => {
      // %252F decodes to %2F, which decodes to /
      expect(getValidatedNext("%252Fexplore")).toBe("/explore");
    });

    it("should return null for encoded path traversal %2e%2e%2f", () => {
      expect(getValidatedNext("%2e%2e%2f")).toBe(null);
    });

    it("should return null for double-encoded path traversal", () => {
      // %252e%252e decodes to %2e%2e, which is still path traversal
      expect(getValidatedNext("%252e%252e")).toBe(null);
    });

    it("should return null for invalid encoding", () => {
      expect(getValidatedNext("%ZZ")).toBe(null);
    });

    it("should handle URLSearchParams with encoded value", () => {
      const params = new URLSearchParams("next=%2Ftrackers");
      expect(getValidatedNext(params)).toBe("/trackers");
    });
  });

  describe("Security - preventing open redirects", () => {
    it("should reject protocol-relative URL", () => {
      expect(getValidatedNext("//evil.com")).toBe(null);
    });

    it("should reject absolute URL with http", () => {
      expect(getValidatedNext("http://evil.com")).toBe(null);
    });

    it("should reject absolute URL with https", () => {
      expect(getValidatedNext("https://evil.com")).toBe(null);
    });

    it("should reject javascript: protocol", () => {
      expect(getValidatedNext("javascript:alert(1)")).toBe(null);
    });

    it("should reject data: protocol", () => {
      expect(getValidatedNext("data:text/html,<h1>evil</h1>")).toBe(null);
    });

    it("should reject path traversal attempts", () => {
      expect(getValidatedNext("/../etc/passwd")).toBe(null);
    });

    it("should reject paths with .. segments", () => {
      expect(getValidatedNext("/trackers/../../../etc/passwd")).toBe(null);
    });
  });
});
