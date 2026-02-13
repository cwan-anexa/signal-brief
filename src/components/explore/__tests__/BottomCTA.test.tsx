/**
 * BottomCTA Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { BottomCTA } from "../BottomCTA";

describe("BottomCTA", () => {
  it("shows 'Create Your Tracker' linking to /trackers when authenticated", () => {
    render(<BottomCTA isAuthenticated={true} />);

    const button = screen.getByTestId("explore-bottom-cta-button");
    expect(button).toHaveTextContent("Create Your Tracker");

    const link = button.closest("a");
    expect(link).toHaveAttribute("href", "/trackers");
  });

  it("shows 'Get Started Free' linking to /signup?next=/explore when anonymous", () => {
    render(<BottomCTA isAuthenticated={false} />);

    const button = screen.getByTestId("explore-bottom-cta-button");
    expect(button).toHaveTextContent("Get Started Free");

    const link = button.closest("a");
    expect(link).toHaveAttribute("href", "/signup?next=/explore");
  });

  it("shows authenticated copy when authenticated", () => {
    render(<BottomCTA isAuthenticated={true} />);

    expect(
      screen.getByText("Need something specific to your business?")
    ).toBeInTheDocument();
  });

  it("shows anonymous copy when not authenticated", () => {
    render(<BottomCTA isAuthenticated={false} />);

    expect(
      screen.getByText(
        "Want to build trackers like these for your business?"
      )
    ).toBeInTheDocument();
  });
});
