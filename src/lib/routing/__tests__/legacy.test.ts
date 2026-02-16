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
    it("should redirect /story/123 to /development/123", () => {
      expect(getLegacyRedirect("/story/123")).toBe("/development/123");
    });

    it("should redirect /story/abc-def to /development/abc-def", () => {
      expect(getLegacyRedirect("/story/abc-def")).toBe("/development/abc-def");
    });

    it("should redirect /story/uuid to /development/uuid", () => {
      expect(getLegacyRedirect("/story/550e8400-e29b-41d4-a716-446655440000")).toBe(
        "/development/550e8400-e29b-41d4-a716-446655440000"
      );
    });

    it("should redirect /story to /development (exact match)", () => {
      expect(getLegacyRedirect("/story")).toBe("/development");
    });

    it("should redirect /story/abc/def to /development/abc/def (nested paths)", () => {
      expect(getLegacyRedirect("/story/abc/def")).toBe("/development/abc/def");
    });

    it("should redirect /story/123/chat to /development/123/chat", () => {
      expect(getLegacyRedirect("/story/123/chat")).toBe("/development/123/chat");
    });
  });

  describe("Non-legacy routes", () => {
    it("should return null for /trackers (not a legacy route)", () => {
      expect(getLegacyRedirect("/trackers")).toBe(null);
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

    it("should return null for /development/123 (already new route)", () => {
      expect(getLegacyRedirect("/development/123")).toBe(null);
    });

    it("should return null for /explore", () => {
      expect(getLegacyRedirect("/explore")).toBe(null);
    });

    it("should return null for /settings", () => {
      expect(getLegacyRedirect("/settings")).toBe(null);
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
      expect(getLegacyRedirect("/story/")).toBe("/development/");
    });
  });

  describe("Edge cases", () => {
    it("should handle empty ID segment", () => {
      expect(getLegacyRedirect("/story/")).toBe("/development/");
    });

    it("should handle numeric IDs", () => {
      expect(getLegacyRedirect("/story/12345")).toBe("/development/12345");
    });

    it("should handle alphanumeric IDs", () => {
      expect(getLegacyRedirect("/story/abc123def456")).toBe("/development/abc123def456");
    });

    it("should handle IDs with hyphens", () => {
      expect(getLegacyRedirect("/story/test-story-123")).toBe("/development/test-story-123");
    });

    it("should handle IDs with underscores", () => {
      expect(getLegacyRedirect("/story/test_story_123")).toBe("/development/test_story_123");
    });

    it("should preserve query parameters", () => {
      expect(getLegacyRedirect("/story/123?digestId=abc")).toBe("/development/123?digestId=abc");
    });

    it("should preserve hash fragments", () => {
      expect(getLegacyRedirect("/story/123#section")).toBe("/development/123#section");
    });

    it("should handle very long IDs", () => {
      const longId = "a".repeat(100);
      expect(getLegacyRedirect(`/story/${longId}`)).toBe(`/development/${longId}`);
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
      const result = getLegacyRedirect("/trackers");
      expect(result).toBe(null);
    });

    it("should not return undefined", () => {
      const result = getLegacyRedirect("/trackers");
      expect(result).not.toBe(undefined);
    });
  });
});
