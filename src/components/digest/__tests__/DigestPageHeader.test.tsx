/**
 * DigestPageHeader Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { DigestPageHeader } from "../DigestPageHeader";

// Mock ShareButton
jest.mock("@/components/ShareButton", () => ({
  ShareButton: ({ digestId }: { digestId: string }) => (
    <button data-testid="share-button">Share {digestId}</button>
  ),
}));

describe("DigestPageHeader", () => {
  const baseProps = {
    trackerTitle: "AI Industry Monitor",
    generatedAt: "2026-02-14T06:00:00Z",
    developmentCount: 7,
    sourceCount: 34,
    cadence: "Daily" as const,
    digestId: "digest-123",
  };

  describe("Authenticated view", () => {
    const viewContext = { mode: "authenticated" as const, onBack: jest.fn() };

    it("renders back link with correct text", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      const backLink = screen.getByTestId("digest-header-back-link");
      expect(backLink).toHaveTextContent("Back to My Watches");
    });

    it("does not show Shared Brief badge", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      expect(screen.queryByTestId("digest-header-shared-badge")).not.toBeInTheDocument();
    });

    it("does not show auth buttons", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      expect(screen.queryByTestId("digest-header-auth-signup")).not.toBeInTheDocument();
      expect(screen.queryByTestId("digest-header-auth-signin")).not.toBeInTheDocument();
    });

    it("shows share button", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      expect(screen.getByTestId("digest-header-share")).toBeInTheDocument();
    });
  });

  describe("Anonymous view", () => {
    const viewContext = { mode: "anonymous" as const };

    it("does not show back link", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      expect(screen.queryByTestId("digest-header-back-link")).not.toBeInTheDocument();
    });

    it("shows Shared Brief badge", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      const badge = screen.getByTestId("digest-header-shared-badge");
      expect(badge).toHaveTextContent("Shared Brief");
    });

    it("shows Sign Up and Sign In buttons", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      expect(screen.getByTestId("digest-header-auth-signup")).toHaveTextContent("Sign Up");
      expect(screen.getByTestId("digest-header-auth-signin")).toHaveTextContent("Sign In");
    });

    it("does not show share button", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      expect(screen.queryByTestId("digest-header-share")).not.toBeInTheDocument();
    });
  });

  describe("Common elements", () => {
    const viewContext = { mode: "authenticated" as const, onBack: jest.fn() };

    it("renders tracker title", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      expect(screen.getByTestId("digest-header-title")).toHaveTextContent("AI Industry Monitor");
    });

    it("formats timestamp as full date with time", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      const timestamp = screen.getByTestId("digest-header-timestamp");
      // Date formatting is locale and timezone dependent, just check format structure
      expect(timestamp.textContent).toMatch(/\w+, \w+ \d+, \d{4} · \d{1,2}:\d{2} [AP]M/);
    });

    it("shows correct metrics with plural forms", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} />);
      const metrics = screen.getByTestId("digest-header-metrics");
      expect(metrics).toHaveTextContent("7 developments");
      expect(metrics).toHaveTextContent("34 sources");
      expect(metrics).toHaveTextContent("Daily");
    });

    it("uses singular form for single development", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} developmentCount={1} />);
      const metrics = screen.getByTestId("digest-header-metrics");
      expect(metrics).toHaveTextContent("1 development");
    });

    it("uses singular form for single source", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} sourceCount={1} />);
      const metrics = screen.getByTestId("digest-header-metrics");
      expect(metrics).toHaveTextContent("1 source");
    });

    it("shows Weekly cadence correctly", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} cadence="Weekly" />);
      const metrics = screen.getByTestId("digest-header-metrics");
      expect(metrics).toHaveTextContent("Weekly");
    });

    it("shows Manual cadence correctly", () => {
      render(<DigestPageHeader {...baseProps} viewContext={viewContext} cadence="Manual" />);
      const metrics = screen.getByTestId("digest-header-metrics");
      expect(metrics).toHaveTextContent("Manual");
    });
  });
});
