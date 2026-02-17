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

  it("applies correct section padding", () => {
    render(<FinalCTA />);
    const section = screen.getByTestId("final-cta");
    expect(section).toHaveClass("py-16", "lg:py-20");
  });

  it("applies correct container max-width", () => {
    render(<FinalCTA />);
    const section = screen.getByTestId("final-cta");
    const container = section.firstChild as HTMLElement;
    expect(container).toHaveClass("max-w-3xl");
  });

  it("applies Decision-First styling to container", () => {
    render(<FinalCTA />);
    const section = screen.getByTestId("final-cta");
    const container = section.firstChild as HTMLElement;
    const block = container.firstChild as HTMLElement;
    expect(block).toHaveClass(
      "bg-muted/50",
      "border",
      "border-border/50",
      "rounded-md"
    );
  });

  it("applies uppercase tracking to labels", () => {
    render(<FinalCTA />);
    const bottomLineLabel = screen.getByText("Bottom Line");
    const actionLabel = screen.getByText("Action Needed");
    expect(bottomLineLabel).toHaveClass(
      "uppercase",
      "tracking-wider",
      "text-xs",
      "font-semibold"
    );
    expect(actionLabel).toHaveClass(
      "uppercase",
      "tracking-wider",
      "text-xs",
      "font-semibold"
    );
  });
});
