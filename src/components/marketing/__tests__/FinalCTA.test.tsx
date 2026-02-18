/**
 * FinalCTA Component Tests
 * Tests for Decision-First styled closing CTA
 *
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { FinalCTA } from "../FinalCTA";

describe("FinalCTA", () => {
  it("renders section with correct testid", () => {
    render(<FinalCTA />);
    expect(screen.getByTestId("final-cta")).toBeInTheDocument();
  });

  it("displays BOTTOM LINE label", () => {
    render(<FinalCTA />);
    expect(screen.getByText("Bottom Line")).toBeInTheDocument();
  });

  it("displays core value proposition", () => {
    render(<FinalCTA />);
    expect(
      screen.getByText(
        /One watch\. Daily signals\. A structured brief before your first meeting\./
      )
    ).toBeInTheDocument();
  });

  it("displays ACTION NEEDED label with highlight color", () => {
    render(<FinalCTA />);
    const actionLabel = screen.getByText("Action Needed");
    expect(actionLabel).toBeInTheDocument();
    expect(actionLabel).toHaveClass("text-highlight");
  });

  it("renders primary CTA with correct link", () => {
    render(<FinalCTA />);
    const primaryCTA = screen.getByTestId("final-cta-primary");
    expect(primaryCTA).toBeInTheDocument();
    expect(primaryCTA).toHaveTextContent("Get Started Free");
    expect(primaryCTA).toHaveAttribute("href", "/sign-up");
  });

  it("renders secondary CTA with correct link", () => {
    render(<FinalCTA />);
    const secondaryCTA = screen.getByTestId("final-cta-secondary");
    expect(secondaryCTA).toBeInTheDocument();
    expect(secondaryCTA).toHaveTextContent("Explore Curated Briefs");
    expect(secondaryCTA).toHaveAttribute("href", "/explore");
  });

});
