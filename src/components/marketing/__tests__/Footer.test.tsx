/**
 * Footer Component Tests
 * Tests for the marketing footer with product and legal links
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { Footer } from "../Footer";

// Mock Next.js Link component
jest.mock("next/link", () => {
  return jest.fn(({ children, href, ...props }: React.PropsWithChildren<{ href: string }>) => {
    return <a href={href} {...props}>{children}</a>;
  });
});

describe("Footer", () => {
  it("renders the footer with correct test id", () => {
    render(<Footer />);

    const footer = screen.getByTestId("marketing-footer");
    expect(footer).toBeInTheDocument();
  });

  it("displays the SignalBrief branding", () => {
    render(<Footer />);

    expect(screen.getByText("SignalBrief")).toBeInTheDocument();
  });

  describe("Product links", () => {
    it("displays Product section heading", () => {
      render(<Footer />);

      expect(screen.getByText("Product")).toBeInTheDocument();
    });

    it("has Explore Briefs link", () => {
      render(<Footer />);

      const exploreBriefsLink = screen.getByText("Explore Briefs");
      expect(exploreBriefsLink).toBeInTheDocument();
      expect(exploreBriefsLink).toHaveAttribute("href", "/explore");
    });

    it("has Pricing link", () => {
      render(<Footer />);

      const pricingLink = screen.getByText("Pricing");
      expect(pricingLink).toBeInTheDocument();
      expect(pricingLink).toHaveAttribute("href", "/pricing");
    });
  });

  describe("Company links", () => {
    it("displays Company section heading", () => {
      render(<Footer />);

      expect(screen.getByText("Company")).toBeInTheDocument();
    });

    it("has Contact link", () => {
      render(<Footer />);

      const contactLink = screen.getByText("Contact");
      expect(contactLink).toBeInTheDocument();
      expect(contactLink).toHaveAttribute("href", "/contact");
    });

    it("has Privacy Policy link", () => {
      render(<Footer />);

      const privacyLink = screen.getByText("Privacy Policy");
      expect(privacyLink).toBeInTheDocument();
      expect(privacyLink).toHaveAttribute("href", "/privacy");
    });

    it("has Terms of Service link", () => {
      render(<Footer />);

      const termsLink = screen.getByText("Terms of Service");
      expect(termsLink).toBeInTheDocument();
      expect(termsLink).toHaveAttribute("href", "/terms");
    });
  });

  describe("Copyright", () => {
    it("displays copyright notice with current year", () => {
      render(<Footer />);

      const copyright = screen.getByText(/© 2026 SignalBrief. All rights reserved./i);
      expect(copyright).toBeInTheDocument();
    });
  });

  describe("Styling", () => {
    it("has correct layout classes", () => {
      render(<Footer />);

      const footer = screen.getByTestId("marketing-footer");
      expect(footer).toHaveClass("border-t", "border-border", "py-12");
    });

    it("uses 3-column grid layout on larger screens", () => {
      render(<Footer />);

      const footer = screen.getByTestId("marketing-footer");
      const grid = footer.querySelector(".grid");
      expect(grid).toHaveClass("grid-cols-1", "sm:grid-cols-3");
    });
  });
});
