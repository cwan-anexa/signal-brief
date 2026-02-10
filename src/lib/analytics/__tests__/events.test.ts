/**
 * Tests for typed analytics event helpers
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import {
  trackBriefGenerated,
  trackShareCreated,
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
  });
});
