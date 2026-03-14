/**
 * Tests for consent utility functions: getAnalyticsConsent, setAnalyticsConsent
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import posthog from "posthog-js";
import { getAnalyticsConsent, setAnalyticsConsent } from "../posthog";

jest.mock("posthog-js", () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    opt_in_capturing: jest.fn(),
    opt_out_capturing: jest.fn(),
    reset: jest.fn(),
    __loaded: false,
  },
}));

const CONSENT_KEY = "cookie-consent";

describe("getAnalyticsConsent", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    if (typeof global.window === "undefined") {
      (global as any).window = {};
    }
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("returns null when no consent has been stored", () => {
    expect(getAnalyticsConsent()).toBeNull();
  });

  it("returns 'accepted' when stored value is accepted", () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    expect(getAnalyticsConsent()).toBe("accepted");
  });

  it("returns 'declined' when stored value is declined", () => {
    localStorage.setItem(CONSENT_KEY, "declined");
    expect(getAnalyticsConsent()).toBe("declined");
  });

  it("returns null for unrecognised stored values", () => {
    localStorage.setItem(CONSENT_KEY, "maybe");
    expect(getAnalyticsConsent()).toBeNull();
  });

  it("returns null on server side (SSR)", () => {
    const saved = global.window;
    (global as any).window = undefined;
    expect(getAnalyticsConsent()).toBeNull();
    (global as any).window = saved;
  });

  it("returns null when localStorage throws SecurityError", () => {
    const originalGetItem = Storage.prototype.getItem;
    Storage.prototype.getItem = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    expect(getAnalyticsConsent()).toBeNull();
    Storage.prototype.getItem = originalGetItem;
  });
});

describe("setAnalyticsConsent", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    if (typeof global.window === "undefined") {
      (global as any).window = {};
    }
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("persists 'accepted' to localStorage", () => {
    setAnalyticsConsent("accepted");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("accepted");
  });

  it("persists 'declined' to localStorage", () => {
    setAnalyticsConsent("declined");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("declined");
  });

  it("calls posthog.opt_in_capturing() when consent is accepted", () => {
    (posthog as any).__loaded = true;
    setAnalyticsConsent("accepted");
    expect(jest.mocked(posthog.opt_in_capturing)).toHaveBeenCalledTimes(1);
    expect(jest.mocked(posthog.opt_out_capturing)).not.toHaveBeenCalled();
  });

  it("calls posthog.reset() when consent is declined", () => {
    (posthog as any).__loaded = true;
    setAnalyticsConsent("declined");
    expect(jest.mocked(posthog.reset)).toHaveBeenCalledTimes(1);
    expect(jest.mocked(posthog.opt_in_capturing)).not.toHaveBeenCalled();
  });

  it("calls posthog.reset() when consent is declined and PostHog is loaded", () => {
    (posthog as any).__loaded = true;
    setAnalyticsConsent("declined");
    expect(jest.mocked(posthog.reset)).toHaveBeenCalled();
  });

  it("calls posthog.opt_in_capturing when consent is accepted", () => {
    (posthog as any).__loaded = true;
    setAnalyticsConsent("accepted");
    expect(jest.mocked(posthog.opt_in_capturing)).toHaveBeenCalled();
  });

  it("sets localStorage to 'declined' via revokeAnalyticsConsent when declining", () => {
    setAnalyticsConsent("declined");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("declined");
  });

  it("does not call PostHog methods when not loaded", () => {
    (posthog as any).__loaded = false;
    setAnalyticsConsent("accepted");
    expect(jest.mocked(posthog.opt_in_capturing)).not.toHaveBeenCalled();
    // localStorage should still be set regardless
    expect(localStorage.getItem(CONSENT_KEY)).toBe("accepted");
  });

  it("no-ops when localStorage throws SecurityError on set", () => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    expect(() => setAnalyticsConsent("accepted")).not.toThrow();
    Storage.prototype.setItem = originalSetItem;
  });

  // SSR guard (`typeof window === "undefined"`) is covered by the getAnalyticsConsent
  // SSR test. jsdom does not allow reliably simulating window=undefined while localStorage
  // is still accessible, so we skip duplicating that platform-guard test here.
});
