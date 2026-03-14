/**
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import { PrivacySection } from "../PrivacySection";

// Mock analytics module
jest.mock("@/lib/analytics", () => ({
  getAnalyticsConsent: jest.fn(),
  setAnalyticsConsent: jest.fn(),
}));

import { getAnalyticsConsent, setAnalyticsConsent } from "@/lib/analytics";

const mockGetConsent = jest.mocked(getAnalyticsConsent);
const mockSetConsent = jest.mocked(setAnalyticsConsent);

describe("PrivacySection", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render toggle ON when consent is accepted", () => {
    mockGetConsent.mockReturnValue("accepted");
    render(<PrivacySection />);

    const toggle = screen.getByTestId("analytics-toggle");
    expect(toggle).toHaveAttribute("data-state", "checked");
  });

  it("should render toggle OFF when consent is declined", () => {
    mockGetConsent.mockReturnValue("declined");
    render(<PrivacySection />);

    const toggle = screen.getByTestId("analytics-toggle");
    expect(toggle).toHaveAttribute("data-state", "unchecked");
  });

  it("should render toggle OFF when consent is null", () => {
    mockGetConsent.mockReturnValue(null);
    render(<PrivacySection />);

    const toggle = screen.getByTestId("analytics-toggle");
    expect(toggle).toHaveAttribute("data-state", "unchecked");
  });

  it("should call setAnalyticsConsent('accepted') when toggled ON", () => {
    mockGetConsent.mockReturnValue("declined");
    render(<PrivacySection />);

    const toggle = screen.getByTestId("analytics-toggle");
    fireEvent.click(toggle);

    expect(mockSetConsent).toHaveBeenCalledWith("accepted");
  });

  it("should call setAnalyticsConsent('declined') when toggled OFF", () => {
    mockGetConsent.mockReturnValue("accepted");
    render(<PrivacySection />);

    const toggle = screen.getByTestId("analytics-toggle");
    fireEvent.click(toggle);

    expect(mockSetConsent).toHaveBeenCalledWith("declined");
  });

  it("should have 'Learn more' link pointing to /privacy#cookies", () => {
    mockGetConsent.mockReturnValue(null);
    render(<PrivacySection />);

    const link = screen.getByText("Learn more");
    expect(link).toHaveAttribute("href", "/privacy#cookies");
  });
});
