/**
 * Tests for typed analytics event helpers
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import {
  trackBriefGenerated,
  trackShareCreated,
  trackExplorePageViewed,
  trackCuratedTrackerViewed,
  trackTrackerFollowed,
  trackTrackerUnfollowed,
  trackTrackerCloned,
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
      expect(AnalyticsEvent.CURATED_TRACKER_VIEWED).toBe(
        "curated_tracker_viewed"
      );
      expect(AnalyticsEvent.TRACKER_FOLLOWED).toBe("tracker_followed");
      expect(AnalyticsEvent.TRACKER_UNFOLLOWED).toBe("tracker_unfollowed");
      expect(AnalyticsEvent.TRACKER_CLONED).toBe("tracker_cloned");
    });
  });

  describe("trackBriefGenerated", () => {
    it("should track brief generation with all properties", () => {
      const properties = {
        tracker_id: "tracker-123",
        digest_id: "digest-456",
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
        tracker_id: "tracker-789",
        digest_id: "digest-012",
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
        tracker_id: "tracker-345",
        digest_id: "digest-678",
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
        digest_id: "digest-123",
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
        digest_id: "digest-789",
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
        digest_id: "digest-345",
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

  describe("trackCuratedTrackerViewed", () => {
    it("should track curated tracker view with all properties", () => {
      const properties = {
        tracker_id: "tracker-123",
        tracker_title: "AI & Machine Learning",
        category: "Technology",
        is_followed: true,
        has_digest: true,
      };

      trackCuratedTrackerViewed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "curated_tracker_viewed",
        properties
      );
    });

    it("should track unfollowed tracker without digest", () => {
      const properties = {
        tracker_id: "tracker-456",
        tracker_title: "Climate News",
        category: "Environment",
        is_followed: false,
        has_digest: false,
      };

      trackCuratedTrackerViewed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "curated_tracker_viewed",
        properties
      );
    });
  });

  describe("trackTrackerFollowed", () => {
    it("should track follow from detail page", () => {
      const properties = {
        tracker_id: "tracker-123",
        tracker_title: "AI & Machine Learning",
        category: "Technology",
        source: "detail_page" as const,
      };

      trackTrackerFollowed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "tracker_followed",
        properties
      );
    });

    it("should track follow from followed list", () => {
      const properties = {
        tracker_id: "tracker-456",
        tracker_title: "Climate News",
        category: "Environment",
        source: "followed_list" as const,
      };

      trackTrackerFollowed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "tracker_followed",
        properties
      );
    });
  });

  describe("trackTrackerUnfollowed", () => {
    it("should track unfollow from detail page", () => {
      const properties = {
        tracker_id: "tracker-123",
        tracker_title: "AI & Machine Learning",
        category: "Technology",
        source: "detail_page" as const,
      };

      trackTrackerUnfollowed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "tracker_unfollowed",
        properties
      );
    });

    it("should track unfollow from followed list", () => {
      const properties = {
        tracker_id: "tracker-456",
        tracker_title: "Climate News",
        category: "Environment",
        source: "followed_list" as const,
      };

      trackTrackerUnfollowed(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "tracker_unfollowed",
        properties
      );
    });
  });

  describe("trackTrackerCloned", () => {
    it("should track clone with all customizations", () => {
      const properties = {
        tracker_id: "tracker-123",
        tracker_title: "AI & Machine Learning",
        category: "Technology",
        schedule: "daily" as const,
        customized_title: true,
        customized_topics: true,
        is_replacement: true,
      };

      trackTrackerCloned(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "tracker_cloned",
        properties
      );
    });

    it("should track clone without customizations", () => {
      const properties = {
        tracker_id: "tracker-456",
        tracker_title: "Climate News",
        category: "Environment",
        schedule: "manual" as const,
        customized_title: false,
        customized_topics: false,
        is_replacement: false,
      };

      trackTrackerCloned(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "tracker_cloned",
        properties
      );
    });

    it("should track weekly schedule clone", () => {
      const properties = {
        tracker_id: "tracker-789",
        tracker_title: "Finance Brief",
        category: "Finance",
        schedule: "weekly" as const,
        customized_title: false,
        customized_topics: true,
        is_replacement: false,
      };

      trackTrackerCloned(properties);

      expect(posthogModule.trackEvent).toHaveBeenCalledWith(
        "tracker_cloned",
        properties
      );
    });
  });

  describe("Type safety", () => {
    it("should enforce required properties for trackBriefGenerated", () => {
      // This test verifies TypeScript type checking at compile time
      // If this compiles, the type safety is working

      const validProperties = {
        tracker_id: "tracker-123",
        digest_id: "digest-456",
        story_count: 5,
        locale: "en-US",
        timeframe: "24h",
        source_count: 10,
      };

      trackBriefGenerated(validProperties);

      expect(posthogModule.trackEvent).toHaveBeenCalled();
    });

    it("should enforce required properties for trackShareCreated", () => {
      // This test verifies TypeScript type checking at compile time
      // If this compiles, the type safety is working

      const validProperties = {
        digest_id: "digest-123",
        share_token: "token-456",
        story_count: 5,
      };

      trackShareCreated(validProperties);

      expect(posthogModule.trackEvent).toHaveBeenCalled();
    });

    it("should enforce required properties for explore events", () => {
      // Verify type safety for new events

      const explorePageProps = {
        is_authenticated: true,
        followed_count: 3,
      };

      trackExplorePageViewed(explorePageProps);

      const trackerViewProps = {
        tracker_id: "tracker-123",
        tracker_title: "Test",
        category: "Tech",
        is_followed: false,
        has_digest: true,
      };

      trackCuratedTrackerViewed(trackerViewProps);

      const followProps = {
        tracker_id: "tracker-123",
        tracker_title: "Test",
        category: "Tech",
        source: "detail_page" as const,
      };

      trackTrackerFollowed(followProps);
      trackTrackerUnfollowed(followProps);

      const cloneProps = {
        tracker_id: "tracker-123",
        tracker_title: "Test",
        category: "Tech",
        schedule: "daily" as const,
        customized_title: false,
        customized_topics: false,
        is_replacement: false,
      };

      trackTrackerCloned(cloneProps);

      expect(posthogModule.trackEvent).toHaveBeenCalled();
    });
  });
});
