/**
 * BottomCTA Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { BottomCTA } from "../BottomCTA";

describe("BottomCTA", () => {
  it("shows 'Create Your Brief' linking to /briefs when authenticated", () => {
    render(<BottomCTA isAuthenticated={true} />);

    const button = screen.getByTestId("explore-bottom-cta-button");
    expect(button).toHaveTextContent("Create Your Brief");

    const link = button.closest("a");
    expect(link).toHaveAttribute("href", "/briefs");
  });

  it("shows 'Get Started Free' linking to /sign-up?redirect_url=%2Fexplore when anonymous", () => {
    render(<BottomCTA isAuthenticated={false} />);

    const button = screen.getByTestId("explore-bottom-cta-button");
    expect(button).toHaveTextContent("Get Started Free");

    const link = button.closest("a");
    expect(link).toHaveAttribute("href", "/sign-up?redirect_url=%2Fexplore");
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
        "Want briefs like these for your business?"
      )
    ).toBeInTheDocument();
  });
});
