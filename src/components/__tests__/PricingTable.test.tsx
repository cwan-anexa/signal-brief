/**
 * PricingTable Component Tests
 * Tests for the pricing table with tier cards and CTAs
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { PricingTable } from "../PricingTable";

// Mock fetch for API calls
global.fetch = jest.fn() as jest.MockedFunction<typeof fetch>;

describe("PricingTable", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Tier rendering", () => {
    it("renders all 4 pricing tiers", () => {
      render(<PricingTable currentTier={null} />);

      expect(screen.getByTestId("pricing-tier-free")).toBeInTheDocument();
      expect(screen.getByTestId("pricing-tier-starter")).toBeInTheDocument();
      expect(screen.getByTestId("pricing-tier-pro")).toBeInTheDocument();
      expect(screen.getByTestId("pricing-tier-business")).toBeInTheDocument();
    });

    it("displays correct tier names", () => {
      render(<PricingTable currentTier={null} />);

      expect(screen.getByText("Free")).toBeInTheDocument();
      expect(screen.getByText("Starter")).toBeInTheDocument();
      expect(screen.getByText("Pro")).toBeInTheDocument();
      expect(screen.getByText("Business")).toBeInTheDocument();
    });

    it("displays correct pricing", () => {
      render(<PricingTable currentTier={null} />);

      expect(screen.getByText("$0")).toBeInTheDocument();
      expect(screen.getByText("$7.99")).toBeInTheDocument();
      expect(screen.getByText("$19.99")).toBeInTheDocument();
      expect(screen.getByText("$49.99")).toBeInTheDocument();
    });

    it("shows Recommended badge on Starter tier", () => {
      render(<PricingTable currentTier={null} />);

      const starterCard = screen.getByTestId("pricing-tier-starter");
      expect(starterCard.textContent).toContain("Recommended");
    });
  });

  describe("Tier features", () => {
    it("displays features for Free tier", () => {
      render(<PricingTable currentTier={null} />);

      expect(screen.getByText("1 tracker")).toBeInTheDocument();
      expect(screen.getByText("0 automation (manual only)")).toBeInTheDocument();
      expect(screen.getByText("40 lifetime Flex Credits")).toBeInTheDocument();
    });

    it("displays features for Starter tier", () => {
      render(<PricingTable currentTier={null} />);

      expect(screen.getByText("5 trackers")).toBeInTheDocument();
      expect(screen.getByText("1 daily + 4 weekly briefings")).toBeInTheDocument();
      expect(screen.getByText("300 Flex Credits / month")).toBeInTheDocument();
    });

    it("renders checkmark icons for features", () => {
      render(<PricingTable currentTier={null} />);

      const freeCard = screen.getByTestId("pricing-tier-free");
      // Check for SVG icons (lucide-react Check icons)
      const checkIcons = freeCard.querySelectorAll("svg");
      expect(checkIcons.length).toBeGreaterThan(0);
    });
  });

  describe("CTA buttons", () => {
    it("shows correct CTA text for each tier", () => {
      render(<PricingTable currentTier={null} />);

      expect(screen.getByText("Start Free")).toBeInTheDocument();
      expect(screen.getByText("Upgrade to Starter")).toBeInTheDocument();
      expect(screen.getByText("Upgrade to Pro")).toBeInTheDocument();
      expect(screen.getByText("Contact Sales")).toBeInTheDocument();
    });

    it("calls API to create checkout session for Starter tier", async () => {
      const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, url: "https://checkout.stripe.com/test" }),
      } as Response);

      render(<PricingTable currentTier={null} />);

      const starterButton = screen.getByText("Upgrade to Starter");
      fireEvent.click(starterButton);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          "/api/stripe/create-checkout-session",
          expect.objectContaining({
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tier: "starter" }),
          })
        );
      });
    });

    it("calls API to create checkout session for Pro tier", async () => {
      const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, url: "https://checkout.stripe.com/pro" }),
      } as Response);

      render(<PricingTable currentTier={null} />);

      const proButton = screen.getByText("Upgrade to Pro");
      fireEvent.click(proButton);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          "/api/stripe/create-checkout-session",
          expect.objectContaining({
            method: "POST",
            body: JSON.stringify({ tier: "pro" }),
          })
        );
      });
    });
  });

  describe("Current tier state", () => {
    it("shows Current Plan for active tier", () => {
      render(<PricingTable currentTier="starter" />);

      const starterButton = screen.getByText("Current Plan");
      expect(starterButton).toBeDisabled();
    });

    it("disables button for current tier", () => {
      render(<PricingTable currentTier="pro" />);

      const proButton = screen.getByText("Current Plan");
      expect(proButton).toBeDisabled();
      expect(proButton).toHaveClass("cursor-not-allowed", "opacity-50");
    });

    it("enables other tier buttons when user has a plan", () => {
      render(<PricingTable currentTier="free" />);

      const starterButton = screen.getByText("Upgrade to Starter");
      expect(starterButton).not.toBeDisabled();

      const proButton = screen.getByText("Upgrade to Pro");
      expect(proButton).not.toBeDisabled();
    });
  });

  describe("Design token conformance", () => {
    it("uses design tokens for card styling", () => {
      render(<PricingTable currentTier={null} />);

      const freeCard = screen.getByTestId("pricing-tier-free");
      expect(freeCard).toHaveClass("bg-card", "border-border", "rounded-md");
    });

    it("applies shadow-md to highlighted tier", () => {
      render(<PricingTable currentTier={null} />);

      const starterCard = screen.getByTestId("pricing-tier-starter");
      expect(starterCard).toHaveClass("shadow-md", "border-primary");
    });

    it("uses semantic color tokens for text", () => {
      render(<PricingTable currentTier={null} />);

      const freeCard = screen.getByTestId("pricing-tier-free");
      const tierName = freeCard.querySelector("h3");
      expect(tierName).toHaveClass("text-card-foreground");
    });
  });

  describe("Error handling", () => {
    it("calls fetch API when button is clicked", async () => {
      const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: false, message: "Checkout failed" }),
      } as Response);

      render(<PricingTable currentTier={null} />);

      const starterButton = screen.getByText("Upgrade to Starter");
      fireEvent.click(starterButton);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          "/api/stripe/create-checkout-session",
          expect.objectContaining({
            method: "POST",
          })
        );
      });
    });
  });
});
