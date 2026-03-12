/**
 * Tests for typed analytics event helpers
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import {
  trackBriefGenerated,
  trackShareCreated,
  trackExplorePageViewed,
  trackCuratedBriefViewed,
  trackBriefFollowed,
  trackBriefUnfollowed,
  trackBriefCloned,
  AnalyticsEvent,
} from "../events";
import * as posthogModule from "../posthog";

// Mock the posthog module
jest.mock("../posthog", () => ({
  trackEvent: jest.fn(),
}));

describe("Analytics event helpers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("AnalyticsEvent constants", () => {
    it("should have correct event names", () => {
      expect(AnalyticsEvent.BRIEF_GENERATED).toBe("brief_generated");
      expect(AnalyticsEvent.SHARE_CREATED).toBe("share_created");
      expect(AnalyticsEvent.EXPLORE_PAGE_VIEWED).toBe("explore_page_viewed");
      expect(AnalyticsEvent.CURATED_BRIEF_VIEWED).toBe(
        "curated_brief_viewed"
      );
      expect(AnalyticsEvent.BRIEF_FOLLOWED).toBe("brief_followed");
      expect(AnalyticsEvent.BRIEF_UNFOLLOWED).toBe("brief_unfollowed");
      expect(AnalyticsEvent.BRIEF_CLONED).toBe("brief_cloned");
    });
  });

  describe("trackBriefGenerated", () => {
    it("should track brief generation with all properties", () => {
      const properties = {
        brief_id: "tracker-123",
        brief_delivery_id: "digest-456",
        story_count: 5,
        locale: "en-US",
        timeframe: "24h",
        source_count: 10,
      };

      trackBriefGenerated(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_generated",
        properties
      );
    });

    it("should work with different locales", () => {
      const properties = {
        brief_id: "tracker-789",
        brief_delivery_id: "digest-012",
        story_count: 3,
        locale: "zh-TW",
        timeframe: "7d",
        source_count: 8,
      };

      trackBriefGenerated(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_generated",
        properties
      );
    });

    it("should work with different timeframes", () => {
      const properties = {
        brief_id: "tracker-345",
        brief_delivery_id: "digest-678",
        story_count: 10,
        locale: "en-GB",
        timeframe: "today",
        source_count: 15,
      };

      trackBriefGenerated(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_generated",
        properties
      );
    });
  });

  describe("trackShareCreated", () => {
    it("should track share creation with all properties", () => {
      const properties = {
        brief_delivery_id: "digest-123",
        share_token: "token-456",
        story_count: 5,
      };

      trackShareCreated(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "share_created",
        properties
      );
    });

    it("should work with different story counts", () => {
      const properties = {
        brief_delivery_id: "digest-789",
        share_token: "token-012",
        story_count: 1,
      };

      trackShareCreated(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "share_created",
        properties
      );
    });

    it("should work with long share tokens", () => {
      const properties = {
        brief_delivery_id: "digest-345",
        share_token: "very-long-token-with-many-characters-12345",
        story_count: 8,
      };

      trackShareCreated(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "share_created",
        properties
      );
    });
  });

  describe("trackExplorePageViewed", () => {
    it("should track explore page view for authenticated user", () => {
      const properties = {
        user_id: "user-123",
        is_authenticated: true,
        followed_count: 5,
      };

      trackExplorePageViewed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "explore_page_viewed",
        properties
      );
    });

    it("should track explore page view for unauthenticated user", () => {
      const properties = {
        is_authenticated: false,
        followed_count: 0,
      };

      trackExplorePageViewed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "explore_page_viewed",
        properties
      );
    });

    it("should work with zero followed trackers", () => {
      const properties = {
        user_id: "user-456",
        is_authenticated: true,
        followed_count: 0,
      };

      trackExplorePageViewed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "explore_page_viewed",
        properties
      );
    });
  });

  describe("trackCuratedBriefViewed", () => {
    it("should track curated brief view with all properties", () => {
      const properties = {
        brief_id: "tracker-123",
        brief_title: "AI & Machine Learning",
        category: "Technology",
        is_followed: true,
        has_digest: true,
      };

      trackCuratedBriefViewed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "curated_brief_viewed",
        properties
      );
    });

    it("should track unfollowed brief without digest", () => {
      const properties = {
        brief_id: "tracker-456",
        brief_title: "Climate News",
        category: "Environment",
        is_followed: false,
        has_digest: false,
      };

      trackCuratedBriefViewed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "curated_brief_viewed",
        properties
      );
    });
  });

  describe("trackBriefFollowed", () => {
    it("should track follow from detail page", () => {
      const properties = {
        brief_id: "tracker-123",
        brief_title: "AI & Machine Learning",
        category: "Technology",
        source: "detail_page" as const,
      };

      trackBriefFollowed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_followed",
        properties
      );
    });

    it("should track follow from followed list", () => {
      const properties = {
        brief_id: "tracker-456",
        brief_title: "Climate News",
        category: "Environment",
        source: "followed_list" as const,
      };

      trackBriefFollowed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_followed",
        properties
      );
    });
  });

  describe("trackBriefUnfollowed", () => {
    it("should track unfollow from detail page", () => {
      const properties = {
        brief_id: "tracker-123",
        brief_title: "AI & Machine Learning",
        category: "Technology",
        source: "detail_page" as const,
      };

      trackBriefUnfollowed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_unfollowed",
        properties
      );
    });

    it("should track unfollow from followed list", () => {
      const properties = {
        brief_id: "tracker-456",
        brief_title: "Climate News",
        category: "Environment",
        source: "followed_list" as const,
      };

      trackBriefUnfollowed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_unfollowed",
        properties
      );
    });
  });

  describe("trackBriefCloned", () => {
    it("should track clone with all customizations", () => {
      const properties = {
        brief_id: "tracker-123",
        brief_title: "AI & Machine Learning",
        category: "Technology",
        schedule: "daily" as const,
        customized_title: true,
        customized_topics: true,
        is_replacement: true,
      };

      trackBriefCloned(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_cloned",
        properties
      );
    });

    it("should track clone without customizations", () => {
      const properties = {
        brief_id: "tracker-456",
        brief_title: "Climate News",
        category: "Environment",
        schedule: "manual" as const,
        customized_title: false,
        customized_topics: false,
        is_replacement: false,
      };

      trackBriefCloned(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_cloned",
        properties
      );
    });

    it("should track weekly schedule clone", () => {
      const properties = {
        brief_id: "tracker-789",
        brief_title: "Finance Brief",
        category: "Finance",
        schedule: "weekly" as const,
        customized_title: false,
        customized_topics: true,
        is_replacement: false,
      };

      trackBriefCloned(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "brief_cloned",
        properties
      );
    });
  });

});
