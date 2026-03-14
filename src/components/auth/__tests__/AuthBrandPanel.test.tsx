/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";

import { AuthBrandPanel } from "../AuthBrandPanel";

jest.mock("@/components/marketing/ProductVisual", () => ({
  ProductVisual: ({ compact }: { compact?: boolean }) => (
    <div data-testid="product-visual" data-compact={compact} />
  ),
}));

describe("AuthBrandPanel", () => {
  it("should render logo text 'SignalBrief'", () => {
    render(<AuthBrandPanel />);

    expect(screen.getByText("SignalBrief")).toBeInTheDocument();
  });

  it("should link logo to '/'", () => {
    render(<AuthBrandPanel />);

    const logoLink = screen.getByText("SignalBrief").closest("a");
    expect(logoLink).toHaveAttribute("href", "/");
  });

  it("should render tagline text", () => {
    render(<AuthBrandPanel />);

    expect(
      screen.getByText("Clarity on what matters. Before the chase."),
    ).toBeInTheDocument();
  });

  it("should render trust line text", () => {
    render(<AuthBrandPanel />);

    expect(
      screen.getByText("50+ curated briefs · Free to follow · No credit card"),
    ).toBeInTheDocument();
  });

  it("should render ProductVisual in compact mode", () => {
    render(<AuthBrandPanel />);

    const visual = screen.getByTestId("product-visual");
    expect(visual).toBeInTheDocument();
    expect(visual).toHaveAttribute("data-compact", "true");
  });

  it("should have data-testid 'auth-brand-panel'", () => {
    render(<AuthBrandPanel />);

    expect(screen.getByTestId("auth-brand-panel")).toBeInTheDocument();
  });
});
