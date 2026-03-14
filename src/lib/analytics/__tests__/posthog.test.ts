/**
 * Tests for PostHog analytics client
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import posthog from "posthog-js";
import {
  initPostHog,
  initPostHogIfConsented,
  identifyUser,
  resetUser,
  trackEvent,
  isPostHogReady,
} from "../posthog";

// Mock posthog-js module
jest.mock("posthog-js", () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    identify: jest.fn(),
    reset: jest.fn(),
    capture: jest.fn(),
    opt_in_capturing: jest.fn(),
    opt_out_capturing: jest.fn(),
    __loaded: false,
  },
}));

describe("PostHog analytics client", () => {
  const originalEnv = process.env;
  const originalWindow = global.window;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();

    // Reset PostHog loaded state
    (posthog as any).__loaded = false;

    // Reset environment variables
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_POSTHOG_KEY: "test-key",
      NEXT_PUBLIC_POSTHOG_HOST: "https://test.posthog.com",
      NODE_ENV: "test",
    };

    // Mock window object to simulate browser environment
    if (typeof global.window === "undefined") {
      (global as any).window = {};
    }
  });

  afterEach(() => {
    process.env = originalEnv;
    global.window = originalWindow;
  });

  describe("initPostHog", () => {
    it("should initialize PostHog with correct config", () => {
      initPostHog();

      expect(posthog.init).toHaveBeenCalledWith("test-key", {
        api_host: "https://test.posthog.com",
        opt_out_capturing_by_default: true,
        capture_pageview: false,
        autocapture: false,
        session_recording: {
          recordCrossOriginIframes: false,
        },
        respect_dnt: true,
        mask_all_text: true,
        mask_all_element_attributes: true,
      });
    });

    it("should not initialize if already loaded", () => {
      (posthog as any).__loaded = true;

      initPostHog();

      expect(posthog.init).not.toHaveBeenCalled();
    });

    it("should not initialize if missing API key", () => {
      process.env.NEXT_PUBLIC_POSTHOG_KEY = "";

      initPostHog();

      expect(posthog.init).not.toHaveBeenCalled();
    });

    it("should not initialize if missing API host", () => {
      process.env.NEXT_PUBLIC_POSTHOG_HOST = "";

      initPostHog();

      expect(posthog.init).not.toHaveBeenCalled();
    });

    it("should not initialize on server side (SSR)", () => {
      // Simulate SSR by removing window
      (global as any).window = undefined;

      initPostHog();

      expect(posthog.init).not.toHaveBeenCalled();
    });
  });

  describe("identifyUser", () => {
    beforeEach(() => {
      (posthog as any).__loaded = true;
    });

    it("should identify user with ID only", () => {
      identifyUser("user-123");

      expect(posthog.identify).toHaveBeenCalledWith("user-123", undefined);
    });

    it("should identify user with properties", () => {
      const properties = {
        subscription_tier: "pro",
        locale: "en-US",
      };

      identifyUser("user-456", properties);

      expect(posthog.identify).toHaveBeenCalledWith("user-456", properties);
    });

    it("should not identify if PostHog not loaded", () => {
      (posthog as any).__loaded = false;

      identifyUser("user-789");

      expect(posthog.identify).not.toHaveBeenCalled();
    });

    it("should not identify on server side (SSR)", () => {
      (global as any).window = undefined;

      identifyUser("user-000");

      expect(posthog.identify).not.toHaveBeenCalled();
    });
  });

  describe("resetUser", () => {
    beforeEach(() => {
      (posthog as any).__loaded = true;
    });

    it("should reset user identification", () => {
      resetUser();

      expect(posthog.reset).toHaveBeenCalled();
    });

    it("should not reset if PostHog not loaded", () => {
      (posthog as any).__loaded = false;

      resetUser();

      expect(posthog.reset).not.toHaveBeenCalled();
    });

    it("should not reset on server side (SSR)", () => {
      (global as any).window = undefined;

      resetUser();

      expect(posthog.reset).not.toHaveBeenCalled();
    });
  });

  describe("trackEvent", () => {
    beforeEach(() => {
      (posthog as any).__loaded = true;
    });

    it("should track event without properties", () => {
      trackEvent("test_event");

      expect(posthog.capture).toHaveBeenCalledWith("test_event", undefined);
    });

    it("should track event with properties", () => {
      const properties = {
        brief_id: "tracker-123",
        story_count: 5,
      };

      trackEvent("brief_generated", properties);

      expect(posthog.capture).toHaveBeenCalledWith("brief_generated", properties);
    });

    it("should not track if PostHog not loaded", () => {
      (posthog as any).__loaded = false;

      trackEvent("test_event");

      expect(posthog.capture).not.toHaveBeenCalled();
    });

    it("should not track on server side (SSR)", () => {
      (global as any).window = undefined;

      trackEvent("test_event");

      expect(posthog.capture).not.toHaveBeenCalled();
    });
  });

  describe("initPostHogIfConsented", () => {
    let mockStorage: Record<string, string>;

    beforeEach(() => {
      mockStorage = {};
      (global as any).localStorage = {
        getItem: (key: string) => mockStorage[key] ?? null,
        setItem: (key: string, value: string) => {
          mockStorage[key] = value;
        },
        removeItem: (key: string) => {
          delete mockStorage[key];
        },
        clear: () => {
          mockStorage = {};
        },
      };
    });

    afterEach(() => {
      delete (global as any).localStorage;
    });

    it("should NOT init PostHog when consent is null", () => {
      // localStorage empty = consent null
      initPostHogIfConsented();
      expect(posthog.init).not.toHaveBeenCalled();
    });

    it("should NOT init PostHog when consent is declined", () => {
      mockStorage["cookie-consent"] = "declined";
      initPostHogIfConsented();
      expect(posthog.init).not.toHaveBeenCalled();
    });

    it("should init PostHog and opt in when consent is accepted", () => {
      mockStorage["cookie-consent"] = "accepted";
      initPostHogIfConsented();
      expect(posthog.init).toHaveBeenCalled();
    });
  });

  describe("isPostHogReady", () => {
    it("should return true when PostHog is loaded", () => {
      (posthog as any).__loaded = true;

      expect(isPostHogReady()).toBe(true);
    });

    it("should return false when PostHog is not loaded", () => {
      (posthog as any).__loaded = false;

      expect(isPostHogReady()).toBe(false);
    });

    it("should return false on server side (SSR)", () => {
      (global as any).window = undefined;
      (posthog as any).__loaded = true;

      expect(isPostHogReady()).toBe(false);
    });
  });
});
