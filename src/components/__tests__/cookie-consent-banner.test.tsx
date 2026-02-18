/**
 * Tests for CookieConsentBanner component and AnalyticsProvider consent-on-mount behaviour
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// --- module-level mocks (hoisted by Jest) ---

jest.mock("@/lib/analytics", () => ({
  getAnalyticsConsent: jest.fn(),
  setAnalyticsConsent: jest.fn(),
  initPostHog: jest.fn(),
}));

jest.mock("posthog-js", () => ({
  __esModule: true,
  default: {
    opt_in_capturing: jest.fn(),
    opt_out_capturing: jest.fn(),
    __loaded: false,
  },
}));

jest.mock("next/link", () => {
  const Link = ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
  Link.displayName = "Link";
  return Link;
});

// --- imports (after mocks) ---

import { CookieConsentBanner } from "../cookie-consent-banner";
import { AnalyticsProvider } from "../AnalyticsProvider";
import { getAnalyticsConsent, setAnalyticsConsent, initPostHog } from "@/lib/analytics";
import posthog from "posthog-js";

const mockGetConsent = jest.mocked(getAnalyticsConsent);
const mockSetConsent = jest.mocked(setAnalyticsConsent);
const mockInitPostHog = jest.mocked(initPostHog);

// ---

describe("CookieConsentBanner", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the banner when no consent has been stored", async () => {
    mockGetConsent.mockReturnValue(null);

    await act(async () => {
      render(<CookieConsentBanner />);
    });

    expect(screen.getByTestId("cookie-consent-loaded")).toBeInTheDocument();
  });

  it("does not render the banner when consent already exists", async () => {
    mockGetConsent.mockReturnValue("accepted");

    await act(async () => {
      render(<CookieConsentBanner />);
    });

    expect(screen.queryByTestId("cookie-consent-loaded")).not.toBeInTheDocument();
  });

  it("does not render the banner when consent is declined", async () => {
    mockGetConsent.mockReturnValue("declined");

    await act(async () => {
      render(<CookieConsentBanner />);
    });

    expect(screen.queryByTestId("cookie-consent-loaded")).not.toBeInTheDocument();
  });

  it("calls setAnalyticsConsent('accepted') and hides banner when Accept is clicked", async () => {
    mockGetConsent.mockReturnValue(null);

    await act(async () => {
      render(<CookieConsentBanner />);
    });

    const acceptButton = screen.getByRole("button", { name: /accept all/i });

    await act(async () => {
      fireEvent.click(acceptButton);
    });

    expect(mockSetConsent).toHaveBeenCalledWith("accepted");
    expect(screen.queryByTestId("cookie-consent-loaded")).not.toBeInTheDocument();
  });

  it("calls setAnalyticsConsent('declined') and hides banner when Decline is clicked", async () => {
    mockGetConsent.mockReturnValue(null);

    await act(async () => {
      render(<CookieConsentBanner />);
    });

    const declineButton = screen.getByRole("button", { name: /decline/i });

    await act(async () => {
      fireEvent.click(declineButton);
    });

    expect(mockSetConsent).toHaveBeenCalledWith("declined");
    expect(screen.queryByTestId("cookie-consent-loaded")).not.toBeInTheDocument();
  });
});

describe("AnalyticsProvider", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (posthog as any).__loaded = false;
  });

  it("calls posthog.opt_in_capturing() when prior consent is 'accepted' and PostHog loaded", async () => {
    mockGetConsent.mockReturnValue("accepted");
    mockInitPostHog.mockImplementation(() => {
      (posthog as any).__loaded = true;
    });

    await act(async () => {
      render(<AnalyticsProvider />);
    });

    expect(jest.mocked(posthog.opt_in_capturing)).toHaveBeenCalledTimes(1);
  });

  it("does not call posthog.opt_in_capturing() when PostHog failed to load", async () => {
    mockGetConsent.mockReturnValue("accepted");
    mockInitPostHog.mockImplementation(() => {
      // PostHog failed to init (e.g. missing env vars) — __loaded stays false
    });

    await act(async () => {
      render(<AnalyticsProvider />);
    });

    expect(jest.mocked(posthog.opt_in_capturing)).not.toHaveBeenCalled();
  });

  it("does not call posthog.opt_in_capturing() when consent is null (first visit)", async () => {
    mockGetConsent.mockReturnValue(null);
    mockInitPostHog.mockImplementation(() => {});

    await act(async () => {
      render(<AnalyticsProvider />);
    });

    expect(jest.mocked(posthog.opt_in_capturing)).not.toHaveBeenCalled();
  });

  it("does not call posthog.opt_in_capturing() when consent is 'declined'", async () => {
    mockGetConsent.mockReturnValue("declined");
    mockInitPostHog.mockImplementation(() => {});

    await act(async () => {
      render(<AnalyticsProvider />);
    });

    expect(jest.mocked(posthog.opt_in_capturing)).not.toHaveBeenCalled();
  });

  it("renders nothing to the DOM", async () => {
    mockGetConsent.mockReturnValue(null);
    mockInitPostHog.mockImplementation(() => {});

    const { container } = render(<AnalyticsProvider />);

    await waitFor(() => {
      expect(container.firstChild).toBeNull();
    });
  });
});
