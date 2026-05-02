/**
 * WatchesHeader Component Tests
 * Tests for the briefs page header with smart escalation logic
 *
 * v3.1: Daily automation slots removed. All daily-related tests are skipped
 * with TODO Phase 1 for redesign. Remaining tests cover weekly, credits, and
 * upgrade visibility.
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { WatchesHeader } from "../WatchesHeader";

const defaultProps = {
  userTrackersCount: 3,
  dailyAutomationCount: 0, // always 0 in v3.1
  weeklyAutomationCount: 1,
  flexCreditsRemaining: 45,
  tierLimits: {
    max_briefs: Infinity,
    weekly_automation_slots: 3,
    flex_credits: 45,
    flex_credits_allowance: 50,
  },
  subscriptionTier: "starter",
};

describe("WatchesHeader", () => {
  describe("Default rendering", () => {
    it("renders title and subtitle", () => {
      render(<WatchesHeader {...defaultProps} />);
      expect(screen.getByText("My Briefs")).toBeInTheDocument();
      expect(
        screen.getByText(
          /Monitors your topics and delivers structured briefs on schedule\./,
        ),
      ).toBeInTheDocument();
    });

    it("renders with data-testid for E2E testing", () => {
      render(<WatchesHeader {...defaultProps} />);
      expect(screen.getByTestId("watches-header-loaded")).toBeInTheDocument();
    });

    it("renders all stats sections (no daily in v3.1)", () => {
      render(<WatchesHeader {...defaultProps} />);
      // Stats appear twice (desktop + mobile), so use getAllByText
      expect(screen.getAllByText(/3 active/)[0]).toBeInTheDocument();
      expect(screen.getAllByText(/1 weekly/)[0]).toBeInTheDocument();
      expect(screen.getAllByText(/45 credits/)[0]).toBeInTheDocument();
      // Daily should not appear in v3.1
      expect(screen.queryByText(/daily/i)).not.toBeInTheDocument();
    });
  });

  describe("Counts-only format (below 80% limit)", () => {
    it("shows 'X active' for briefs when below 80%", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={5}
          tierLimits={{ ...defaultProps.tierLimits, max_briefs: 10 }}
        />,
      );
      expect(screen.getAllByText(/5 active/)[0]).toBeInTheDocument();
      expect(screen.queryByText(/5 of 10 briefs/)).not.toBeInTheDocument();
    });

    // TODO Phase 1: re-enable after redesign per UX plan (daily slot stat removed in v3.1)
    it.skip("shows 'X daily' when below 80% of daily slots", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          dailyAutomationCount={2}
          tierLimits={{
            ...defaultProps.tierLimits,
            weekly_automation_slots: 5,
          }}
        />,
      );
      expect(screen.getAllByText(/2 daily/)[0]).toBeInTheDocument();
      expect(screen.queryByText(/2 of 5 daily/)).not.toBeInTheDocument();
    });

    it("shows 'X weekly' when below 80% of weekly slots", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          weeklyAutomationCount={1}
          tierLimits={{
            ...defaultProps.tierLimits,
            weekly_automation_slots: 3,
          }}
        />,
      );
      expect(screen.getAllByText(/1 weekly/)[0]).toBeInTheDocument();
      expect(screen.queryByText(/1 of 3 weekly/)).not.toBeInTheDocument();
    });
  });

  describe("Fraction format at ≥80% limit", () => {
    it("shows 'X of Y briefs' when at exactly 80%", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={8}
          tierLimits={{ ...defaultProps.tierLimits, max_briefs: 10 }}
        />,
      );
      expect(screen.getAllByText(/8 of 10 briefs/)[0]).toBeInTheDocument();
    });

    it("shows 'X of Y briefs' when above 80%", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={9}
          tierLimits={{ ...defaultProps.tierLimits, max_briefs: 10 }}
        />,
      );
      expect(screen.getAllByText(/9 of 10 briefs/)[0]).toBeInTheDocument();
    });

    it("shows 'X of Y briefs' when at max limit", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={10}
          tierLimits={{ ...defaultProps.tierLimits, max_briefs: 10 }}
        />,
      );
      expect(screen.getAllByText(/10 of 10 briefs/)[0]).toBeInTheDocument();
    });
  });

  // TODO Phase 1: re-enable after redesign per UX plan (daily automation removed in v3.1)
  describe("Daily automation near limit", () => {
    it.skip("shows 'X of Y daily' when daily slots ≥80%", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          dailyAutomationCount={4}
          tierLimits={{
            ...defaultProps.tierLimits,
            weekly_automation_slots: 5,
          }}
        />,
      );
      expect(screen.getAllByText(/4 of 5 daily/)[0]).toBeInTheDocument();
    });

    it.skip("shows 'X of Y daily' when at daily limit", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          dailyAutomationCount={5}
          tierLimits={{
            ...defaultProps.tierLimits,
            weekly_automation_slots: 5,
          }}
        />,
      );
      expect(screen.getAllByText(/5 of 5 daily/)[0]).toBeInTheDocument();
    });
  });

  describe("Weekly automation near limit", () => {
    it("shows 'X of Y weekly' when weekly slots ≥80%", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          weeklyAutomationCount={5}
          tierLimits={{
            ...defaultProps.tierLimits,
            weekly_automation_slots: 6,
          }}
        />,
      );
      expect(screen.getAllByText(/5 of 6 weekly/)[0]).toBeInTheDocument();
    });

    it("shows 'X of Y weekly' when at weekly limit", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          weeklyAutomationCount={3}
          tierLimits={{
            ...defaultProps.tierLimits,
            weekly_automation_slots: 3,
          }}
        />,
      );
      expect(screen.getAllByText(/3 of 3 weekly/)[0]).toBeInTheDocument();
    });
  });

  describe("Hides zero counts", () => {
    it("does not show weekly text when weeklyAutomationCount is 0", () => {
      render(<WatchesHeader {...defaultProps} weeklyAutomationCount={0} />);
      expect(screen.queryByText(/0 weekly/)).not.toBeInTheDocument();
      expect(screen.queryByText(/weekly/)).not.toBeInTheDocument();
    });

    it("shows only active stats when weekly is 0", () => {
      render(<WatchesHeader {...defaultProps} weeklyAutomationCount={0} />);
      expect(screen.getAllByText(/3 active/)[0]).toBeInTheDocument();
      expect(screen.queryByText(/weekly/)).not.toBeInTheDocument();
    });
  });

  describe("Low credits warning", () => {
    it("shows 'X credits left' when flexCreditsRemaining < 10", () => {
      render(<WatchesHeader {...defaultProps} flexCreditsRemaining={5} />);
      expect(screen.getAllByText(/5 credits left/)[0]).toBeInTheDocument();
    });

    it("shows alert icon with aria-label when credits are low", () => {
      const { container } = render(
        <WatchesHeader {...defaultProps} flexCreditsRemaining={5} />,
      );
      const alertIcon = container.querySelector("svg");
      expect(alertIcon).toBeInTheDocument();
      expect(alertIcon).toHaveAttribute("aria-label", "Warning: low credits");
    });

    it("applies warning color class when credits are low", () => {
      const { container } = render(
        <WatchesHeader {...defaultProps} flexCreditsRemaining={5} />,
      );
      const creditsElement = screen
        .getAllByText(/5 credits left/)[0]
        .closest("div");
      expect(creditsElement?.className).toMatch(/amber/);
    });

    it("shows 'X credits left' at exactly 9 credits", () => {
      render(<WatchesHeader {...defaultProps} flexCreditsRemaining={9} />);
      expect(screen.getAllByText(/9 credits left/)[0]).toBeInTheDocument();
    });

    it("shows 'X credits left' at exactly 0 credits", () => {
      render(<WatchesHeader {...defaultProps} flexCreditsRemaining={0} />);
      expect(screen.getAllByText(/0 credits left/)[0]).toBeInTheDocument();
    });
  });

  describe("Normal credits display", () => {
    it("shows 'X credits' when flexCreditsRemaining ≥ 10", () => {
      render(<WatchesHeader {...defaultProps} flexCreditsRemaining={45} />);
      expect(screen.getAllByText(/45 credits/)[0]).toBeInTheDocument();
      expect(screen.queryByText(/45 credits left/)).not.toBeInTheDocument();
    });

    it("shows 'X credits' at exactly 10 credits", () => {
      render(<WatchesHeader {...defaultProps} flexCreditsRemaining={10} />);
      expect(screen.getAllByText(/10 credits/)[0]).toBeInTheDocument();
      expect(screen.queryByText(/10 credits left/)).not.toBeInTheDocument();
    });

    it("does not show alert icon when credits are normal", () => {
      const { container } = render(
        <WatchesHeader {...defaultProps} flexCreditsRemaining={45} />,
      );
      const creditsText = screen.getAllByText(/45 credits/)[0];
      const creditsContainer = creditsText.closest("div");
      // Should not have amber color
      expect(creditsContainer?.className).not.toMatch(/amber/);
    });
  });

  describe("Upgrade button visibility", () => {
    it("shows upgrade button when briefs at limit", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={10}
          tierLimits={{ ...defaultProps.tierLimits, max_briefs: 10 }}
        />,
      );
      expect(
        screen.getByRole("link", { name: /upgrade/i }),
      ).toBeInTheDocument();
    });

    // TODO Phase 1: re-enable after redesign per UX plan (daily slot limit check removed in v3.1)
    it.skip("shows upgrade button when daily slots at limit", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          dailyAutomationCount={5}
          tierLimits={{
            ...defaultProps.tierLimits,
            weekly_automation_slots: 5,
          }}
        />,
      );
      expect(
        screen.getByRole("link", { name: /upgrade/i }),
      ).toBeInTheDocument();
    });

    it("shows upgrade button when weekly slots at limit", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          weeklyAutomationCount={3}
          tierLimits={{
            ...defaultProps.tierLimits,
            weekly_automation_slots: 3,
          }}
        />,
      );
      expect(
        screen.getByRole("link", { name: /upgrade/i }),
      ).toBeInTheDocument();
    });

    it("shows upgrade button when credits are low", () => {
      render(<WatchesHeader {...defaultProps} flexCreditsRemaining={5} />);
      expect(
        screen.getByRole("link", { name: /upgrade/i }),
      ).toBeInTheDocument();
    });

    it("upgrade button links to /pricing", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={10}
          tierLimits={{ ...defaultProps.tierLimits, max_briefs: 10 }}
        />,
      );
      const upgradeLink = screen.getByRole("link", { name: /upgrade/i });
      expect(upgradeLink).toHaveAttribute("href", "/pricing?returnUrl=/briefs");
    });
  });

  describe("Upgrade button hidden for pro tier", () => {
    it("does not show upgrade button when subscriptionTier is pro (even at limit)", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          subscriptionTier="pro"
          userTrackersCount={10}
          tierLimits={{ ...defaultProps.tierLimits, max_briefs: 10 }}
        />,
      );
      expect(
        screen.queryByRole("link", { name: /upgrade/i }),
      ).not.toBeInTheDocument();
    });

    it("does not show upgrade button for pro with low credits", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          subscriptionTier="pro"
          flexCreditsRemaining={5}
        />,
      );
      expect(
        screen.queryByRole("link", { name: /upgrade/i }),
      ).not.toBeInTheDocument();
    });

    // TODO Phase 1: re-enable after redesign per UX plan (daily slot removed in v3.1)
    it.skip("does not show upgrade button for pro at daily limit", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          subscriptionTier="pro"
          dailyAutomationCount={5}
          tierLimits={{
            ...defaultProps.tierLimits,
            weekly_automation_slots: 5,
          }}
        />,
      );
      expect(
        screen.queryByRole("link", { name: /upgrade/i }),
      ).not.toBeInTheDocument();
    });
  });

  describe("Upgrade button hidden when not at limit", () => {
    it("does not show upgrade button when well below all limits", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={3}
          weeklyAutomationCount={1}
          flexCreditsRemaining={45}
        />,
      );
      expect(
        screen.queryByRole("link", { name: /upgrade/i }),
      ).not.toBeInTheDocument();
    });

    it("does not show upgrade button when at 79% of limit (just below threshold)", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={7}
          weeklyAutomationCount={2}
          flexCreditsRemaining={40}
          tierLimits={{
            ...defaultProps.tierLimits,
            max_briefs: 10,
            weekly_automation_slots: 3,
          }}
        />,
      );
      expect(
        screen.queryByRole("link", { name: /upgrade/i }),
      ).not.toBeInTheDocument();
    });
  });

  describe("Complex scenarios", () => {
    it("shows correct format when multiple limits are near threshold", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={8}
          weeklyAutomationCount={3}
          flexCreditsRemaining={5}
          tierLimits={{
            max_briefs: 10,
            weekly_automation_slots: 3,
            flex_credits: 5,
            flex_credits_allowance: 50,
          }}
        />,
      );
      expect(screen.getAllByText(/8 of 10 briefs/)[0]).toBeInTheDocument();
      expect(screen.getAllByText(/3 of 3 weekly/)[0]).toBeInTheDocument();
      expect(screen.getAllByText(/5 credits left/)[0]).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: /upgrade/i }),
      ).toBeInTheDocument();
    });

    it("handles edge case with 0 max_briefs limit", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={0}
          tierLimits={{ ...defaultProps.tierLimits, max_briefs: 0 }}
        />,
      );
      // Should show counts-only when max is 0 (division by zero protection)
      expect(screen.getAllByText(/0 active/)[0]).toBeInTheDocument();
    });

    // TODO Phase 1: re-enable after redesign per UX plan (daily removed; stats order changed in v3.1)
    it.skip("renders stats in correct order: briefs · daily · weekly", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={5}
          dailyAutomationCount={3}
          weeklyAutomationCount={2}
        />,
      );
      const statsText = screen.getAllByText(/5 active · 3 daily · 2 weekly/)[0];
      expect(statsText).toBeInTheDocument();
    });

    it("renders stats in correct order: briefs · weekly (no daily in v3.1)", () => {
      render(
        <WatchesHeader
          {...defaultProps}
          userTrackersCount={5}
          weeklyAutomationCount={2}
        />,
      );
      const statsText = screen.getAllByText(/5 active · 2 weekly/)[0];
      expect(statsText).toBeInTheDocument();
    });
  });
});
