/**
 * CredibilityPricing Component Tests
 * Tests for metrics strip and pricing section
 *
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { CredibilityPricing } from "../CredibilityPricing";

// Mock PricingTable component
jest.mock("@/components/PricingTable", () => ({
  PricingTable: ({ currentTier }: { currentTier: string | null }) => (
    <div data-testid="pricing-table-mock">
      PricingTable with currentTier: {currentTier ?? "null"}
    </div>
  ),
}));

describe("CredibilityPricing", () => {
  it("renders section with correct testid", () => {
    render(<CredibilityPricing />);
    expect(screen.getByTestId("credibility-pricing")).toBeInTheDocument();
  });

  it("displays all 4 metrics", () => {
    render(<CredibilityPricing />);
    expect(screen.getByTestId("credibility-metric-watches")).toBeInTheDocument();
    expect(screen.getByTestId("credibility-metric-delivery")).toBeInTheDocument();
    expect(screen.getByTestId("credibility-metric-quality")).toBeInTheDocument();
    expect(screen.getByTestId("credibility-metric-access")).toBeInTheDocument();
  });

  it("displays correct metric labels", () => {
    render(<CredibilityPricing />);
    expect(screen.getByText("50+ curated watches")).toBeInTheDocument();
    expect(screen.getByText("Daily briefs, delivered")).toBeInTheDocument();
    expect(screen.getByText("Distilled, not aggregated")).toBeInTheDocument();
    expect(
      screen.getByText("Free to explore, no card required")
    ).toBeInTheDocument();
  });

  it("displays pricing heading", () => {
    render(<CredibilityPricing />);
    expect(screen.getByText("Start free. Scale when ready.")).toBeInTheDocument();
  });

  it("displays pricing subheading", () => {
    render(<CredibilityPricing />);
    expect(
      screen.getByText(
        "All curated watches are free to follow. Pay only for custom watches and automation."
      )
    ).toBeInTheDocument();
  });

  it("renders PricingTable with null currentTier", () => {
    render(<CredibilityPricing />);
    const pricingTable = screen.getByTestId("pricing-table-mock");
    expect(pricingTable).toBeInTheDocument();
    expect(pricingTable).toHaveTextContent("currentTier: null");
  });

  it("renders pricing table wrapper with testid", () => {
    render(<CredibilityPricing />);
    expect(screen.getByTestId("pricing-table-wrapper")).toBeInTheDocument();
  });

  it("displays link to pricing page", () => {
    render(<CredibilityPricing />);
    const link = screen.getByRole("link", { name: /see full pricing details/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/pricing");
  });

  it("applies correct container max-width", () => {
    render(<CredibilityPricing />);
    const section = screen.getByTestId("credibility-pricing");
    const container = section.firstChild as HTMLElement;
    expect(container).toHaveClass("max-w-7xl");
  });

  it("applies correct section padding", () => {
    render(<CredibilityPricing />);
    const section = screen.getByTestId("credibility-pricing");
    expect(section).toHaveClass("py-16", "lg:py-24");
  });
});
