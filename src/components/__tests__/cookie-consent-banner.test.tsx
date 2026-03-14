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
  initPostHogIfConsented: jest.fn(),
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
import { getAnalyticsConsent, setAnalyticsConsent, initPostHogIfConsented } from "@/lib/analytics";

const mockGetConsent = jest.mocked(getAnalyticsConsent);
const mockSetConsent = jest.mocked(setAnalyticsConsent);
const mockInitPostHogIfConsented = jest.mocked(initPostHogIfConsented);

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
  });

  it("should call initPostHogIfConsented on mount", async () => {
    await act(async () => {
      render(<AnalyticsProvider />);
    });

    expect(mockInitPostHogIfConsented).toHaveBeenCalledTimes(1);
  });

  it("should render nothing to the DOM", async () => {
    const { container } = render(<AnalyticsProvider />);

    await waitFor(() => {
      expect(container.firstChild).toBeNull();
    });
  });
});
