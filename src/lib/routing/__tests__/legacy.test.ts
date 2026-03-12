/**
 * Tests for Legacy Route Redirects
 *
 * Covers:
 * - getLegacyRedirect() - maps old route patterns to new routes
 * - Pattern matching for legacy routes
 * - Exact path vs prefix matching
 * - Non-legacy route handling
 */

import { getLegacyRedirect } from "../legacy";

describe("getLegacyRedirect", () => {
  describe("Legacy /story routes", () => {
    it("should redirect /story/123 to /signal/123", () => {
      expect(getLegacyRedirect("/story/123")).toBe("/signal/123");
    });

    it("should redirect /story/abc-def to /signal/abc-def", () => {
      expect(getLegacyRedirect("/story/abc-def")).toBe("/signal/abc-def");
    });

    it("should redirect /story/uuid to /signal/uuid", () => {
      expect(getLegacyRedirect("/story/550e8400-e29b-41d4-a716-446655440000")).toBe(
        "/signal/550e8400-e29b-41d4-a716-446655440000"
      );
    });

    it("should redirect /story to /signal (exact match)", () => {
      expect(getLegacyRedirect("/story")).toBe("/signal");
    });

    it("should redirect /story/abc/def to /signal/abc/def (nested paths)", () => {
      expect(getLegacyRedirect("/story/abc/def")).toBe("/signal/abc/def");
    });

    it("should redirect /story/123/chat to /signal/123/chat", () => {
      expect(getLegacyRedirect("/story/123/chat")).toBe("/signal/123/chat");
    });
  });

  describe("Non-legacy routes", () => {
    it("should return null for /settings (not a legacy route)", () => {
      expect(getLegacyRedirect("/settings")).toBe(null);
    });

    it("should return null for /feed", () => {
      expect(getLegacyRedirect("/feed")).toBe(null);
    });

    it("should return null for / (home)", () => {
      expect(getLegacyRedirect("/")).toBe(null);
    });

    it("should return null for /story-other (doesn't start with /story/)", () => {
      expect(getLegacyRedirect("/story-other")).toBe(null);
    });

    it("should return null for /signal/123 (already new route)", () => {
      expect(getLegacyRedirect("/signal/123")).toBe(null);
    });

    it("should return null for /explore", () => {
      expect(getLegacyRedirect("/explore")).toBe(null);
    });

    it("should return null for /onboarding", () => {
      expect(getLegacyRedirect("/onboarding")).toBe(null);
    });
  });

  describe("Pattern matching specifics", () => {
    it("should NOT match /story-detail (no trailing slash)", () => {
      expect(getLegacyRedirect("/story-detail")).toBe(null);
    });

    it("should NOT match /stories/123 (different prefix)", () => {
      expect(getLegacyRedirect("/stories/123")).toBe(null);
    });

    it("should NOT match /mystory/123 (prefix not at start)", () => {
      expect(getLegacyRedirect("/mystory/123")).toBe(null);
    });

    it("should match /story/ (trailing slash)", () => {
      expect(getLegacyRedirect("/story/")).toBe("/signal/");
    });
  });

  describe("Edge cases", () => {
    it("should handle empty ID segment", () => {
      expect(getLegacyRedirect("/story/")).toBe("/signal/");
    });

    it("should handle numeric IDs", () => {
      expect(getLegacyRedirect("/story/12345")).toBe("/signal/12345");
    });

    it("should handle alphanumeric IDs", () => {
      expect(getLegacyRedirect("/story/abc123def456")).toBe("/signal/abc123def456");
    });

    it("should handle IDs with hyphens", () => {
      expect(getLegacyRedirect("/story/test-story-123")).toBe("/signal/test-story-123");
    });

    it("should handle IDs with underscores", () => {
      expect(getLegacyRedirect("/story/test_story_123")).toBe("/signal/test_story_123");
    });

    it("should preserve query parameters", () => {
      expect(getLegacyRedirect("/story/123?digestId=abc")).toBe("/signal/123?digestId=abc");
    });

    it("should preserve hash fragments", () => {
      expect(getLegacyRedirect("/story/123#section")).toBe("/signal/123#section");
    });

    it("should handle very long IDs", () => {
      const longId = "a".repeat(100);
      expect(getLegacyRedirect(`/story/${longId}`)).toBe(`/signal/${longId}`);
    });
  });

  describe("Multiple legacy patterns (future-proofing)", () => {
    // Currently only /story is legacy, but this tests the loop logic
    it("should only match defined legacy patterns", () => {
      expect(getLegacyRedirect("/article/123")).toBe(null);
    });

    it("should only match defined legacy patterns for /post", () => {
      expect(getLegacyRedirect("/post/123")).toBe(null);
    });
  });

  describe("Return value types", () => {
    it("should return string for legacy routes", () => {
      const result = getLegacyRedirect("/story/123");
      expect(typeof result).toBe("string");
    });

    it("should return null for non-legacy routes", () => {
      const result = getLegacyRedirect("/settings");
      expect(result).toBe(null);
    });

    it("should not return undefined", () => {
      const result = getLegacyRedirect("/settings");
      expect(result).not.toBe(undefined);
    });
  });
});
