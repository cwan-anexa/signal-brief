/**
 * Tests for Type-Safe Route Builders
 *
 * Covers:
 * - Static route builders (home, login, signup, etc.)
 * - Route builders with parameters (loginWithNext, development, etc.)
 * - Query parameter encoding
 * - Dynamic route construction
 * - Namespace object exports
 */

import { routes } from "../routes";

describe("Route Builders", () => {
  describe("Marketing Routes", () => {
    it("routes.home() should return /", () => {
      expect(routes.home()).toBe("/");
    });

    it("routes.pricing() should return /pricing", () => {
      expect(routes.pricing()).toBe("/pricing");
    });

    it("routes.contact() should return /contact", () => {
      expect(routes.contact()).toBe("/contact");
    });

    it("routes.privacy() should return /privacy", () => {
      expect(routes.privacy()).toBe("/privacy");
    });

    it("routes.terms() should return /terms", () => {
      expect(routes.terms()).toBe("/terms");
    });
  });

  describe("Auth Routes", () => {
    it("routes.login() should return /login", () => {
      expect(routes.login()).toBe("/login");
    });

    it("routes.signup() should return /signup", () => {
      expect(routes.signup()).toBe("/signup");
    });

    it("routes.forgotPassword() should return /forgot-password", () => {
      expect(routes.forgotPassword()).toBe("/forgot-password");
    });

    it("routes.resetPassword() should return /reset-password", () => {
      expect(routes.resetPassword()).toBe("/reset-password");
    });

    it("routes.authCallback() should return /auth/callback", () => {
      expect(routes.authCallback()).toBe("/auth/callback");
    });
  });

  describe("Auth Routes with Parameters", () => {
    it("routes.loginWithNext() should encode next parameter", () => {
      expect(routes.loginWithNext("/explore")).toBe("/login?next=%2Fexplore");
    });

    it("routes.loginWithNext() should handle complex paths", () => {
      expect(routes.loginWithNext("/development/123")).toBe("/login?next=%2Fdevelopment%2F123");
    });

    it("routes.signupWithNext() should encode next parameter", () => {
      expect(routes.signupWithNext("/trackers")).toBe("/signup?next=%2Ftrackers");
    });

    it("routes.signupWithNext() should handle paths with query params", () => {
      expect(routes.signupWithNext("/explore?tab=trending")).toBe(
        "/signup?next=%2Fexplore%3Ftab%3Dtrending"
      );
    });

    it("routes.signupWithDescription() should encode description parameter", () => {
      expect(routes.signupWithDescription("AI news")).toBe("/signup?description=AI%20news");
    });

    it("routes.signupWithDescription() should handle special characters", () => {
      expect(routes.signupWithDescription("Tech & AI")).toBe("/signup?description=Tech%20%26%20AI");
    });

    it("routes.signupWithDescription() should handle unicode characters", () => {
      expect(routes.signupWithDescription("AI 人工智能")).toBe(
        "/signup?description=AI%20%E4%BA%BA%E5%B7%A5%E6%99%BA%E8%83%BD"
      );
    });
  });

  describe("Protected App Routes", () => {
    it("routes.trackers() should return /trackers", () => {
      expect(routes.trackers()).toBe("/trackers");
    });

    it("routes.onboarding() should return /onboarding", () => {
      expect(routes.onboarding()).toBe("/onboarding");
    });

    it("routes.settings() should return /settings", () => {
      expect(routes.settings()).toBe("/settings");
    });

    it("routes.explore() should return /explore", () => {
      expect(routes.explore()).toBe("/explore");
    });

    it("routes.feed() should return /feed", () => {
      expect(routes.feed()).toBe("/feed");
    });

    it("routes.trackerCreate() should return /tracker/create", () => {
      expect(routes.trackerCreate()).toBe("/tracker/create");
    });
  });

  describe("Protected Routes with Parameters", () => {
    it("routes.trackerDetail() should build tracker detail path", () => {
      expect(routes.trackerDetail("xyz")).toBe("/trackers/xyz");
    });

    it("routes.trackerDetail() should handle UUID", () => {
      expect(routes.trackerDetail("550e8400-e29b-41d4-a716-446655440000")).toBe(
        "/trackers/550e8400-e29b-41d4-a716-446655440000"
      );
    });

    it("routes.exploreDetail() should build explore detail path", () => {
      expect(routes.exploreDetail("abc")).toBe("/explore/abc");
    });
  });

  describe("Dynamic Routes - Development", () => {
    it("routes.development() should build development path", () => {
      expect(routes.development("abc")).toBe("/development/abc");
    });

    it("routes.development() should handle numeric IDs", () => {
      expect(routes.development("123")).toBe("/development/123");
    });

    it("routes.developmentWithDigest() should include digestId query param", () => {
      expect(routes.developmentWithDigest("abc", "def")).toBe(
        "/development/abc?digestId=def"
      );
    });

    it("routes.developmentWithDigest() should encode digestId with special chars", () => {
      expect(routes.developmentWithDigest("abc", "def-123_xyz")).toBe(
        "/development/abc?digestId=def-123_xyz"
      );
    });

    it("routes.developmentChat() should build chat path", () => {
      expect(routes.developmentChat("abc")).toBe("/development/abc/chat");
    });
  });

  describe("Dynamic Routes - Watch", () => {
    it("routes.watch() should build watch path", () => {
      expect(routes.watch("123")).toBe("/watch/123");
    });

    it("routes.watchEdit() should build watch edit path", () => {
      expect(routes.watchEdit("123")).toBe("/watch/123/edit");
    });

    it("routes.watchEdit() should handle UUID", () => {
      expect(routes.watchEdit("550e8400-e29b-41d4-a716-446655440000")).toBe(
        "/watch/550e8400-e29b-41d4-a716-446655440000/edit"
      );
    });
  });

  describe("Dynamic Routes - Digest", () => {
    it("routes.digest() should build digest path", () => {
      expect(routes.digest("123")).toBe("/digest/123");
    });

    it("routes.digest() should handle UUID", () => {
      expect(routes.digest("550e8400-e29b-41d4-a716-446655440000")).toBe(
        "/digest/550e8400-e29b-41d4-a716-446655440000"
      );
    });
  });

  describe("Query Parameter Encoding", () => {
    it("should encode forward slashes in query params", () => {
      expect(routes.loginWithNext("/trackers")).toContain("%2F");
    });

    it("should encode spaces in description", () => {
      expect(routes.signupWithDescription("AI news")).toContain("%20");
    });

    it("should encode ampersands in description", () => {
      expect(routes.signupWithDescription("Tech & AI")).toContain("%26");
    });

    it("should encode question marks in query params", () => {
      expect(routes.signupWithNext("/explore?tab=trending")).toContain("%3F");
    });

    it("should encode equals signs in query params", () => {
      expect(routes.signupWithNext("/explore?tab=trending")).toContain("%3D");
    });
  });

  describe("Edge Cases", () => {
    it("should handle empty string IDs", () => {
      expect(routes.development("")).toBe("/development/");
    });

    it("should handle IDs with slashes (though not recommended)", () => {
      expect(routes.development("abc/def")).toBe("/development/abc/def");
    });

    it("should handle IDs with special characters", () => {
      expect(routes.development("abc-123_xyz")).toBe("/development/abc-123_xyz");
    });

    it("should handle very long IDs", () => {
      const longId = "a".repeat(100);
      expect(routes.development(longId)).toBe(`/development/${longId}`);
    });

    it("should handle digestId with special characters", () => {
      const result = routes.developmentWithDigest("abc", "def/ghi");
      expect(result).toBe("/development/abc?digestId=def%2Fghi");
    });
  });

  describe("Type-safety and exports", () => {
    it("routes object should have all exported functions", () => {
      expect(routes).toHaveProperty("home");
      expect(routes).toHaveProperty("pricing");
      expect(routes).toHaveProperty("contact");
      expect(routes).toHaveProperty("privacy");
      expect(routes).toHaveProperty("terms");
      expect(routes).toHaveProperty("login");
      expect(routes).toHaveProperty("loginWithNext");
      expect(routes).toHaveProperty("signup");
      expect(routes).toHaveProperty("signupWithNext");
      expect(routes).toHaveProperty("signupWithDescription");
      expect(routes).toHaveProperty("forgotPassword");
      expect(routes).toHaveProperty("resetPassword");
      expect(routes).toHaveProperty("authCallback");
      expect(routes).toHaveProperty("trackers");
      expect(routes).toHaveProperty("trackerDetail");
      expect(routes).toHaveProperty("trackerCreate");
      expect(routes).toHaveProperty("onboarding");
      expect(routes).toHaveProperty("settings");
      expect(routes).toHaveProperty("explore");
      expect(routes).toHaveProperty("exploreDetail");
      expect(routes).toHaveProperty("feed");
      expect(routes).toHaveProperty("development");
      expect(routes).toHaveProperty("developmentWithDigest");
      expect(routes).toHaveProperty("developmentChat");
      expect(routes).toHaveProperty("watch");
      expect(routes).toHaveProperty("watchEdit");
      expect(routes).toHaveProperty("digest");
    });

    it("all route functions should be functions", () => {
      expect(typeof routes.home).toBe("function");
      expect(typeof routes.loginWithNext).toBe("function");
      expect(typeof routes.development).toBe("function");
    });
  });
});
