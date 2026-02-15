/**
 * Landing Page Tests
 * Tests for main marketing page composition
 *
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import LandingPage from "../page";

// Mock all section components
jest.mock("@/components/marketing/HeroSection", () => ({
  HeroSection: () => <div data-testid="hero-section-mock">HeroSection</div>,
}));

jest.mock("@/components/marketing/RecipeShowcase", () => ({
  RecipeShowcase: () => (
    <div data-testid="recipe-showcase-mock">RecipeShowcase</div>
  ),
}));

jest.mock("@/components/marketing/CredibilityPricing", () => ({
  CredibilityPricing: () => (
    <div data-testid="credibility-pricing-mock">CredibilityPricing</div>
  ),
}));

jest.mock("@/components/marketing/FinalCTA", () => ({
  FinalCTA: () => <div data-testid="final-cta-mock">FinalCTA</div>,
}));

describe("LandingPage", () => {
  it("renders main container with correct testid", () => {
    render(<LandingPage />);
    expect(screen.getByTestId("landing-page")).toBeInTheDocument();
  });

  it("renders HeroSection", () => {
    render(<LandingPage />);
    expect(screen.getByTestId("hero-section-mock")).toBeInTheDocument();
  });

  it("renders RecipeShowcase", () => {
    render(<LandingPage />);
    expect(screen.getByTestId("recipe-showcase-mock")).toBeInTheDocument();
  });

  it("renders CredibilityPricing", () => {
    render(<LandingPage />);
    expect(screen.getByTestId("credibility-pricing-mock")).toBeInTheDocument();
  });

  it("renders FinalCTA", () => {
    render(<LandingPage />);
    expect(screen.getByTestId("final-cta-mock")).toBeInTheDocument();
  });

  it("renders sections in correct order", () => {
    const { container } = render(<LandingPage />);
    const sections = container.querySelectorAll(
      "[data-testid$='-mock']"
    ) as NodeListOf<HTMLElement>;

    expect(sections).toHaveLength(4);
    expect(sections[0]).toHaveAttribute("data-testid", "hero-section-mock");
    expect(sections[1]).toHaveAttribute("data-testid", "recipe-showcase-mock");
    expect(sections[2]).toHaveAttribute(
      "data-testid",
      "credibility-pricing-mock"
    );
    expect(sections[3]).toHaveAttribute("data-testid", "final-cta-mock");
  });
});
