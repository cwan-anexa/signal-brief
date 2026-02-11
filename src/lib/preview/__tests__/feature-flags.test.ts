/**
 * Tests for Preview Feature Flags
 *
 * Covers:
 * - Cookie-based preview mode functions
 * - Feature flag storage/retrieval
 * - Edge cases and error handling
 *
 * @jest-environment jsdom
 */

import {
  isPreviewEnabled,
  isPreviewModeEnabled,
  enablePreviewMode,
  disablePreviewMode,
  setPreviewFlag,
  getAllPreviewFlags,
  PreviewFlags,
} from "../feature-flags";

// Mock clientEnv
jest.mock("@/lib/env", () => ({
  clientEnv: {
    NEXT_PUBLIC_ENABLE_PREVIEW: true,
  },
}));

describe("Preview Feature Flags", () => {
  let localStorageData: Record<string, string> = {};

  // Setup DOM mocks
  beforeEach(() => {
    // Reset localStorage data
    localStorageData = {};

    // Mock document.cookie
    let mockCookie = "";
    Object.defineProperty(document, "cookie", {
      get: () => mockCookie,
      set: (value: string) => {
        if (value.includes("max-age=0") || value.includes("=;")) {
          // Delete cookie
          mockCookie = "";
        } else {
          mockCookie = value;
        }
      },
      configurable: true,
    });

    // Mock localStorage with spies
    Storage.prototype.getItem = jest.fn((key: string) => {
      return localStorageData[key] || null;
    });

    Storage.prototype.setItem = jest.fn((key: string, value: string) => {
      localStorageData[key] = value;
    });

    Storage.prototype.removeItem = jest.fn((key: string) => {
      delete localStorageData[key];
    });

    Storage.prototype.clear = jest.fn(() => {
      localStorageData = {};
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
    localStorageData = {};
  });

  describe("isPreviewEnabled", () => {
    it("should return true when NEXT_PUBLIC_ENABLE_PREVIEW is true", () => {
      expect(isPreviewEnabled()).toBe(true);
    });

    it("should return false when NEXT_PUBLIC_ENABLE_PREVIEW is false", () => {
      jest.resetModules();
      jest.doMock("@/lib/env", () => ({
        clientEnv: {
          NEXT_PUBLIC_ENABLE_PREVIEW: false,
        },
      }));
      const { isPreviewEnabled: isPreviewEnabledFalse } = require("../feature-flags");
      expect(isPreviewEnabledFalse()).toBe(false);
    });
  });

  describe("Page-level Preview Mode (Cookie-based)", () => {
    it("should detect preview mode when cookie is set", () => {
      document.cookie = "preview-mode=true; path=/";
      expect(isPreviewModeEnabled()).toBe(true);
    });

    it("should return false when cookie is not set", () => {
      expect(isPreviewModeEnabled()).toBe(false);
    });

    it("should return false when cookie is set to false", () => {
      document.cookie = "preview-mode=false; path=/";
      expect(isPreviewModeEnabled()).toBe(false);
    });

    it("should enable preview mode by setting cookie", () => {
      enablePreviewMode();
      expect(document.cookie).toContain("preview-mode=true");
    });

    it("should disable preview mode by removing cookie", () => {
      document.cookie = "preview-mode=true; path=/";
      disablePreviewMode();
      expect(document.cookie).not.toContain("preview-mode=true");
    });
  });

  describe("Component-level Feature Flags", () => {
    it("should set and retrieve feature flag from localStorage", () => {
      setPreviewFlag(PreviewFlags.FEED_CONTENT, true);
      expect(localStorage.setItem).toHaveBeenCalledWith(
        "preview_flag_preview_feed_content",
        "true"
      );
    });

    it("should remove feature flag when disabled", () => {
      setPreviewFlag(PreviewFlags.FEED_CONTENT, false);
      expect(localStorage.removeItem).toHaveBeenCalledWith(
        "preview_flag_preview_feed_content"
      );
    });

    it("should get all feature flags", () => {
      // Enable some flags
      setPreviewFlag(PreviewFlags.FEED_CONTENT, true);
      setPreviewFlag(PreviewFlags.DEVELOPMENT_CARD, true);

      const flags = getAllPreviewFlags();
      expect(flags[PreviewFlags.FEED_CONTENT]).toBe(true);
      expect(flags[PreviewFlags.DEVELOPMENT_CARD]).toBe(true);
      expect(flags[PreviewFlags.FEED_PAGE]).toBe(false);
    });
  });

  describe("Edge Cases", () => {
    it("should handle SSR gracefully (no document)", () => {
      const originalDocument = global.document;
      // @ts-expect-error - Testing SSR environment
      delete global.document;

      expect(() => enablePreviewMode()).not.toThrow();
      expect(() => disablePreviewMode()).not.toThrow();

      global.document = originalDocument;
    });

    it("should handle SSR gracefully for isPreviewModeEnabled", () => {
      const originalDocument = global.document;
      // @ts-expect-error - Testing SSR environment
      delete global.document;

      expect(isPreviewModeEnabled()).toBe(false);

      global.document = originalDocument;
    });

    it("should handle multiple cookies correctly", () => {
      document.cookie = "other-cookie=value; preview-mode=true; another=test";
      expect(isPreviewModeEnabled()).toBe(true);
    });
  });
});
