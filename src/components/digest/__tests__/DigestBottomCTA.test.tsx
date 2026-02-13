/**
 * DigestBottomCTA Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { DigestBottomCTA } from "../DigestBottomCTA";

describe("DigestBottomCTA", () => {
  it("renders tracker description when provided", () => {
    const description = "Track when major banks or fintechs announce AI products";
    render(<DigestBottomCTA trackerDescription={description} />);

    const cta = screen.getByTestId("digest-bottom-cta");
    expect(cta).toHaveTextContent(description);
  });

  it("does not crash when tracker description is missing", () => {
    render(<DigestBottomCTA />);
    const cta = screen.getByTestId("digest-bottom-cta");
    expect(cta).toBeInTheDocument();
  });

  it("renders Get Started Free button with correct link", () => {
    render(<DigestBottomCTA />);
    const button = screen.getByTestId("digest-bottom-cta-signup");
    expect(button).toHaveTextContent("Get Started Free");
    expect(button.closest("a")).toHaveAttribute("href", "/auth/sign-up");
  });

  it("renders Explore More Briefs button with correct link", () => {
    render(<DigestBottomCTA />);
    const button = screen.getByTestId("digest-bottom-cta-explore");
    expect(button).toHaveTextContent("Explore More Briefs");
    expect(button.closest("a")).toHaveAttribute("href", "/explore");
  });

  it("renders instructional text", () => {
    render(<DigestBottomCTA />);
    const cta = screen.getByTestId("digest-bottom-cta");
    expect(cta).toHaveTextContent("This brief was created by an AI tracker monitoring:");
    expect(cta).toHaveTextContent(
      "Build your own tracker — describe any topic in plain English and get intelligence briefs delivered automatically."
    );
  });

  it("wraps tracker description in quotation marks", () => {
    const description = "Monitor regulatory changes in fintech";
    render(<DigestBottomCTA trackerDescription={description} />);

    const cta = screen.getByTestId("digest-bottom-cta");
    expect(cta.textContent).toMatch(/"Monitor regulatory changes in fintech"/);
  });

  it("truncates long tracker descriptions with line-clamp-2", () => {
    const description =
      "This is a very long tracker description that should be truncated to two lines maximum because we want to keep the CTA section compact and focused on conversion rather than displaying the full recipe text";
    const { container } = render(<DigestBottomCTA trackerDescription={description} />);

    const descElement = container.querySelector(".line-clamp-2");
    expect(descElement).toBeInTheDocument();
  });
});
