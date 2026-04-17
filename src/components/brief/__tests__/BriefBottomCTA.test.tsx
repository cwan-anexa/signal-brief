/**
 * DigestBottomCTA Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { BriefBottomCTA } from "../BriefBottomCTA";

describe("BriefBottomCTA", () => {
  it("renders tracker description when provided", () => {
    const description =
      "Track when major banks or fintechs announce AI products";
    render(<BriefBottomCTA trackerDescription={description} />);

    const cta = screen.getByTestId("brief-bottom-cta");
    expect(cta).toHaveTextContent(description);
  });

  it("does not crash when tracker description is missing", () => {
    render(<BriefBottomCTA />);
    const cta = screen.getByTestId("brief-bottom-cta");
    expect(cta).toBeInTheDocument();
  });

  it("renders Get Started Free button with correct link", () => {
    render(<BriefBottomCTA />);
    const button = screen.getByTestId("brief-bottom-cta-signup");
    expect(button).toHaveTextContent("Get Started Free");
    expect(button.closest("a")).toHaveAttribute("href", "/sign-up");
  });

  it("renders Explore More Briefs button with correct link", () => {
    render(<BriefBottomCTA />);
    const button = screen.getByTestId("brief-bottom-cta-explore");
    expect(button).toHaveTextContent("Explore More Briefs");
    expect(button.closest("a")).toHaveAttribute("href", "/explore");
  });

  it("renders instructional text", () => {
    render(<BriefBottomCTA />);
    const cta = screen.getByTestId("brief-bottom-cta");
    expect(cta).toHaveTextContent(
      "This brief was created by SignalBrief monitoring:",
    );
    expect(cta).toHaveTextContent(
      "Create your own brief — describe any topic in plain English and get intelligence delivered automatically.",
    );
  });

  it("wraps tracker description in quotation marks", () => {
    const description = "Monitor regulatory changes in fintech";
    render(<BriefBottomCTA trackerDescription={description} />);

    const cta = screen.getByTestId("brief-bottom-cta");
    expect(cta.textContent).toMatch(/"Monitor regulatory changes in fintech"/);
  });
});
