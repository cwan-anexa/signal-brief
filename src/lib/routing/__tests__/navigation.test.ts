/**
 * Tests for Navigation Decision Logic
 *
 * Covers:
 * - isProtectedPath() - path classification for auth requirements
 * - shouldRedirectAuthenticated() - auth redirect logic
 * - getPostAuthDestination() - post-login navigation
 * - getPostOnboardingDestination() - post-onboarding navigation
 *
 * Note: Cookie helpers (setOnboardingCookie, clearOnboardingCookie, hasOnboardingCookie)
 * require NextRequest/NextResponse mocking and are tested in middleware tests.
 */

import {
  isProtectedPath,
  shouldRedirectAuthenticated,
  getPostAuthDestination,
  getPostOnboardingDestination,
} from "../navigation";

describe("isProtectedPath", () => {
  describe("Protected paths (require authentication)", () => {
    it("should return true for /feed", () => {
      expect(isProtectedPath("/feed")).toBe(true);
    });

    it("should return true for /settings", () => {
      expect(isProtectedPath("/settings")).toBe(true);
    });

    it("should return true for /trackers", () => {
      expect(isProtectedPath("/trackers")).toBe(true);
    });

    it("should return true for /development/123", () => {
      expect(isProtectedPath("/development/123")).toBe(true);
    });

    it("should return true for /onboarding", () => {
      expect(isProtectedPath("/onboarding")).toBe(true);
    });

    it("should return true for /explore", () => {
      expect(isProtectedPath("/explore")).toBe(true);
    });

    it("should return true for /watch/abc", () => {
      expect(isProtectedPath("/watch/abc")).toBe(true);
    });

    it("should return true for /watch/abc/edit", () => {
      expect(isProtectedPath("/watch/abc/edit")).toBe(true);
    });

    it("should return true for /digest/123", () => {
      expect(isProtectedPath("/digest/123")).toBe(true);
    });

    it("should return true for /development/abc/chat", () => {
      expect(isProtectedPath("/development/abc/chat")).toBe(true);
    });
  });

  describe("Public paths (no authentication required)", () => {
    it("should return false for / (home/marketing)", () => {
      expect(isProtectedPath("/")).toBe(false);
    });

    it("should return false for /sign-in (auth)", () => {
      expect(isProtectedPath("/sign-in")).toBe(false);
    });

    it("should return false for /pricing (marketing)", () => {
      expect(isProtectedPath("/pricing")).toBe(false);
    });

    it("should return false for /api/health", () => {
      expect(isProtectedPath("/api/health")).toBe(false);
    });

    it("should return false for /contact", () => {
      expect(isProtectedPath("/contact")).toBe(false);
    });

    it("should return false for /privacy", () => {
      expect(isProtectedPath("/privacy")).toBe(false);
    });

    it("should return false for /terms", () => {
      expect(isProtectedPath("/terms")).toBe(false);
    });

    it("should return false for /sign-up", () => {
      expect(isProtectedPath("/sign-up")).toBe(false);
    });

    it("should return false for /forgot-password", () => {
      expect(isProtectedPath("/forgot-password")).toBe(false);
    });

    it("should return false for /reset-password", () => {
      expect(isProtectedPath("/reset-password")).toBe(false);
    });

    it("should return false for /tracker/create (legacy redirect, not directly protected)", () => {
      expect(isProtectedPath("/tracker/create")).toBe(false);
    });
  });
});

describe("shouldRedirectAuthenticated", () => {
  describe("Pages where authenticated users should be redirected away", () => {
    it("should return true for / (landing page)", () => {
      expect(shouldRedirectAuthenticated("/")).toBe(true);
    });

    it("should return true for /sign-in", () => {
      expect(shouldRedirectAuthenticated("/sign-in")).toBe(true);
    });

    it("should return true for /sign-up", () => {
      expect(shouldRedirectAuthenticated("/sign-up")).toBe(true);
    });
  });

  describe("Pages where authenticated users can stay", () => {
    it("should return false for /trackers", () => {
      expect(shouldRedirectAuthenticated("/trackers")).toBe(false);
    });

    it("should return false for /settings", () => {
      expect(shouldRedirectAuthenticated("/settings")).toBe(false);
    });

    it("should return false for /explore", () => {
      expect(shouldRedirectAuthenticated("/explore")).toBe(false);
    });

    it("should return false for /development/123", () => {
      expect(shouldRedirectAuthenticated("/development/123")).toBe(false);
    });

    it("should return false for /pricing", () => {
      expect(shouldRedirectAuthenticated("/pricing")).toBe(false);
    });

    it("should return false for /contact", () => {
      expect(shouldRedirectAuthenticated("/contact")).toBe(false);
    });

    it("should return false for /privacy", () => {
      expect(shouldRedirectAuthenticated("/privacy")).toBe(false);
    });

    it("should return false for /terms", () => {
      expect(shouldRedirectAuthenticated("/terms")).toBe(false);
    });
  });

  describe("Exact match behavior", () => {
    it("should NOT redirect for /sign-in/callback (not exact match)", () => {
      expect(shouldRedirectAuthenticated("/sign-in/callback")).toBe(false);
    });

    it("should NOT redirect for /sign-up/verify (not exact match)", () => {
      expect(shouldRedirectAuthenticated("/sign-up/verify")).toBe(false);
    });
  });
});

describe("getPostAuthDestination", () => {
  describe("User has completed onboarding", () => {
    it("should return /trackers when onboarded with no next param", () => {
      expect(getPostAuthDestination(true, null)).toBe("/trackers");
    });

    it("should return /explore when onboarded with next=/explore", () => {
      expect(getPostAuthDestination(true, "/explore")).toBe("/explore");
    });

    it("should return /development/123 when onboarded with next=/development/123", () => {
      expect(getPostAuthDestination(true, "/development/123")).toBe("/development/123");
    });

    it("should return /trackers when onboarded with undefined next", () => {
      expect(getPostAuthDestination(true, undefined)).toBe("/trackers");
    });

    it("should return /settings when onboarded with next=/settings", () => {
      expect(getPostAuthDestination(true, "/settings")).toBe("/settings");
    });
  });

  describe("User has NOT completed onboarding", () => {
    it("should return /onboarding when not onboarded with no next param", () => {
      expect(getPostAuthDestination(false, null)).toBe("/onboarding");
    });

    it("should return /onboarding?next=%2Fexplore when not onboarded with next=/explore", () => {
      expect(getPostAuthDestination(false, "/explore")).toBe("/onboarding?next=%2Fexplore");
    });

    it("should return /onboarding?next=%2Fdevelopment%2F123 when not onboarded with next=/development/123", () => {
      expect(getPostAuthDestination(false, "/development/123")).toBe(
        "/onboarding?next=%2Fdevelopment%2F123"
      );
    });

    it("should return /onboarding when not onboarded with undefined next", () => {
      expect(getPostAuthDestination(false, undefined)).toBe("/onboarding");
    });

    it("should preserve next param with special characters", () => {
      const result = getPostAuthDestination(false, "/explore?tab=trending");
      expect(result).toBe("/onboarding?next=%2Fexplore%3Ftab%3Dtrending");
    });
  });

  describe("Edge cases", () => {
    it("should handle empty string next param (treated as falsy)", () => {
      expect(getPostAuthDestination(true, "")).toBe("/trackers");
    });

    it("should encode special characters in next param", () => {
      const result = getPostAuthDestination(false, "/trackers?filter=active&sort=date");
      expect(result).toContain("next=%2Ftrackers%3Ffilter%3Dactive%26sort%3Ddate");
    });
  });
});

describe("getPostOnboardingDestination", () => {
  it("should return /trackers when no next param", () => {
    expect(getPostOnboardingDestination(null)).toBe("/trackers");
  });

  it("should return /explore when next=/explore", () => {
    expect(getPostOnboardingDestination("/explore")).toBe("/explore");
  });

  it("should return /development/123 when next=/development/123", () => {
    expect(getPostOnboardingDestination("/development/123")).toBe("/development/123");
  });

  it("should return /trackers when next is undefined", () => {
    expect(getPostOnboardingDestination(undefined)).toBe("/trackers");
  });

  it("should return /settings when next=/settings", () => {
    expect(getPostOnboardingDestination("/settings")).toBe("/settings");
  });

  it("should return /feed when next=/feed", () => {
    expect(getPostOnboardingDestination("/feed")).toBe("/feed");
  });

  describe("Edge cases", () => {
    it("should handle empty string next param (treated as falsy)", () => {
      expect(getPostOnboardingDestination("")).toBe("/trackers");
    });

    it("should preserve query parameters in next", () => {
      expect(getPostOnboardingDestination("/explore?tab=trending")).toBe(
        "/explore?tab=trending"
      );
    });

    it("should preserve hash fragments in next", () => {
      expect(getPostOnboardingDestination("/trackers#section")).toBe("/trackers#section");
    });
  });
});
