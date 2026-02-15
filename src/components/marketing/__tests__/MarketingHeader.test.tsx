/**
 * MarketingHeader Component Tests
 * Tests for the marketing header with auth-aware navigation
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MarketingHeader } from "../MarketingHeader";

// Mock Next.js Link component
jest.mock("next/link", () => {
  return jest.fn(({ children, href, ...props }: React.PropsWithChildren<{ href: string }>) => {
    return <a href={href} {...props}>{children}</a>;
  });
});

describe("MarketingHeader", () => {
  describe("Unauthenticated state", () => {
    it("renders the header with correct structure", () => {
      render(<MarketingHeader isAuthenticated={false} />);

      expect(screen.getByTestId("marketing-header")).toBeInTheDocument();
      expect(screen.getByText("SignalBrief")).toBeInTheDocument();
    });

    it("shows Explore and Pricing navigation links", () => {
      render(<MarketingHeader isAuthenticated={false} />);

      const nav = screen.getByTestId("marketing-nav");
      expect(nav).toBeInTheDocument();

      const exploreLink = screen.getAllByText("Explore")[0];
      const pricingLink = screen.getAllByText("Pricing")[0];

      expect(exploreLink).toHaveAttribute("href", "/explore");
      expect(pricingLink).toHaveAttribute("href", "/pricing");
    });

    it("shows Sign In and Get Started Free buttons when not authenticated", () => {
      render(<MarketingHeader isAuthenticated={false} />);

      // Desktop navigation
      const signInButtons = screen.getAllByText("Sign In");
      const getStartedButtons = screen.getAllByText("Get Started Free");

      expect(signInButtons.length).toBeGreaterThan(0);
      expect(getStartedButtons.length).toBeGreaterThan(0);
    });

    it("opens mobile menu when hamburger is clicked", async () => {
      render(<MarketingHeader isAuthenticated={false} />);

      const menuTrigger = screen.getByTestId("mobile-menu-trigger");
      expect(menuTrigger).toBeInTheDocument();

      fireEvent.click(menuTrigger);

      // Sheet content should be visible (in mobile view)
      await waitFor(() => {
        // Check for navigation links in the sheet
        const mobileExploreLinks = screen.getAllByText("Explore");
        expect(mobileExploreLinks.length).toBeGreaterThan(1); // Desktop + Mobile
      });
    });
  });

  describe("Authenticated state", () => {
    it("shows Dashboard button when authenticated", () => {
      render(<MarketingHeader isAuthenticated={true} />);

      const dashboardButtons = screen.getAllByText("Dashboard");
      expect(dashboardButtons.length).toBeGreaterThan(0);

      // Check the first Dashboard button has correct href
      const firstDashboardLink = dashboardButtons[0].closest("a");
      expect(firstDashboardLink).toHaveAttribute("href", "/feed");
    });

    it("does not show Sign In button when authenticated", () => {
      render(<MarketingHeader isAuthenticated={true} />);

      // In desktop nav, Sign In should not be present
      const nav = screen.getByTestId("marketing-nav");
      expect(nav.textContent).not.toContain("Sign In");
    });

    it("does not show Get Started Free when authenticated", () => {
      render(<MarketingHeader isAuthenticated={true} />);

      // When authenticated, Get Started Free is not shown
      const getStartedButtons = screen.queryAllByText("Get Started Free");
      expect(getStartedButtons.length).toBe(0);
    });
  });

  describe("Styling and accessibility", () => {
    it("has sticky header styling", () => {
      render(<MarketingHeader isAuthenticated={false} />);

      const header = screen.getByTestId("marketing-header");
      expect(header).toHaveClass("sticky", "top-0", "z-50");
    });

    it("hamburger menu has proper aria-label", () => {
      render(<MarketingHeader isAuthenticated={false} />);

      const menuTrigger = screen.getByTestId("mobile-menu-trigger");
      expect(menuTrigger).toHaveAttribute("aria-label", "Open menu");
    });

    it("renders mobile navigation correctly", async () => {
      render(<MarketingHeader isAuthenticated={false} />);

      const menuTrigger = screen.getByTestId("mobile-menu-trigger");
      expect(menuTrigger).toBeInTheDocument();

      fireEvent.click(menuTrigger);

      await waitFor(() => {
        const allExploreLinks = screen.getAllByText("Explore");
        expect(allExploreLinks.length).toBeGreaterThan(1);
      });

      // Verify mobile nav links are present
      const mobileLinks = screen.getAllByText("Explore");
      expect(mobileLinks.length).toBeGreaterThanOrEqual(2); // Desktop + Mobile
    });
  });
});
