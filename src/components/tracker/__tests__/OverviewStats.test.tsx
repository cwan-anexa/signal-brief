/**
 * OverviewStats Component Tests
 * Tests for the overview statistics display
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { OverviewStats } from "../OverviewStats";
import type { TrackersPageData } from "@/app/(app)/trackers/types";

describe("OverviewStats", () => {
  const mockDataFree: TrackersPageData = {
    user_trackers: [],
    followed_trackers: [],
    daily_slots_used: 0,
    weekly_slots_used: 0,
    tier_limits: {
      max_trackers: 3,
      daily_automation_slots: 1,
      weekly_automation_slots: 0,
      flex_credits: 50,
      flex_credits_allowance: 0, // Free tier
    },
  };

  const mockDataPro: TrackersPageData = {
    user_trackers: [
      { id: "1" } as any,
      { id: "2" } as any,
      { id: "3" } as any,
    ],
    followed_trackers: [],
    daily_slots_used: 3,
    weekly_slots_used: 1,
    tier_limits: {
      max_trackers: 10,
      daily_automation_slots: 5,
      weekly_automation_slots: 2,
      flex_credits: 150,
      flex_credits_allowance: 200, // Pro tier
    },
  };

  it("renders all 4 stat cards", () => {
    render(<OverviewStats data={mockDataFree} />);

    expect(screen.getByText("Custom Trackers")).toBeInTheDocument();
    expect(screen.getByText("Daily Automation")).toBeInTheDocument();
    expect(screen.getByText("Weekly Automation")).toBeInTheDocument();
    expect(screen.getByText("Flex Credits")).toBeInTheDocument();
  });

  it("displays correct tracker count and limit", () => {
    render(<OverviewStats data={mockDataPro} />);

    // 3 user trackers out of 10 max
    const trackerSection = screen.getByText("Custom Trackers").closest("div");
    expect(trackerSection).toHaveTextContent("3");
    expect(trackerSection).toHaveTextContent("/ 10");
  });

  it("displays correct daily slots usage", () => {
    render(<OverviewStats data={mockDataPro} />);

    // 3 daily slots used out of 5 max
    const dailySection = screen.getByText("Daily Automation").closest("div");
    expect(dailySection).toHaveTextContent("3");
    expect(dailySection).toHaveTextContent("/ 5 slots");
  });

  it("displays correct weekly slots usage", () => {
    render(<OverviewStats data={mockDataPro} />);

    // 1 weekly slot used out of 2 max
    const weeklySection = screen.getByText("Weekly Automation").closest("div");
    expect(weeklySection).toHaveTextContent("1");
    expect(weeklySection).toHaveTextContent("/ 2 slots");
  });

  it("shows lifetime credits label for free tier", () => {
    render(<OverviewStats data={mockDataFree} />);

    expect(screen.getByText("lifetime")).toBeInTheDocument();
  });

  it("shows monthly credits label for paid tier", () => {
    render(<OverviewStats data={mockDataPro} />);

    expect(screen.getByText("of 200/mo")).toBeInTheDocument();
  });

  it("renders progress bars with correct values", () => {
    render(<OverviewStats data={mockDataPro} />);

    // Should have 4 progress bars (one for each stat except credits has special handling)
    const progressBars = screen.getAllByRole("progressbar");
    expect(progressBars.length).toBeGreaterThanOrEqual(3);

    // Check tracker limit progress bar
    const trackerProgress = progressBars.find(
      (bar) => bar.getAttribute("aria-label")?.includes("Custom Trackers")
    );
    expect(trackerProgress).toHaveAttribute("aria-valuenow", "3");
    expect(trackerProgress).toHaveAttribute("aria-valuemax", "10");
  });

  it("calculates progress percentage correctly", () => {
    render(<OverviewStats data={mockDataPro} />);

    const trackerProgress = screen
      .getAllByRole("progressbar")
      .find((bar) => bar.getAttribute("aria-label")?.includes("Custom Trackers"));

    // 3/10 = 30%
    expect(trackerProgress).toHaveStyle({ width: "30%" });
  });

  it("handles zero usage correctly", () => {
    render(<OverviewStats data={mockDataFree} />);

    const dailySection = screen.getByText("Daily Automation").closest("div");
    expect(dailySection).toHaveTextContent("0");
    expect(dailySection).toHaveTextContent("/ 1 slots");
  });

  it("handles at-limit state", () => {
    const atLimitData: TrackersPageData = {
      ...mockDataPro,
      user_trackers: Array(10)
        .fill(null)
        .map((_, i) => ({ id: `${i}` } as any)),
      tier_limits: {
        ...mockDataPro.tier_limits,
        max_trackers: 10,
      },
    };

    render(<OverviewStats data={atLimitData} />);

    const trackerSection = screen.getByText("Custom Trackers").closest("div");
    expect(trackerSection).toHaveTextContent("10");
    expect(trackerSection).toHaveTextContent("/ 10");
  });

  it("shows warning colors when near limit (>= 80%)", () => {
    const nearLimitData: TrackersPageData = {
      ...mockDataPro,
      user_trackers: Array(8)
        .fill(null)
        .map((_, i) => ({ id: `${i}` } as any)),
      tier_limits: {
        ...mockDataPro.tier_limits,
        max_trackers: 10,
      },
    };

    const { container } = render(<OverviewStats data={nearLimitData} />);

    // Should have orange color somewhere (warning state)
    const orangeElement = container.querySelector('[class*="orange"]');
    expect(orangeElement).toBeInTheDocument();
  });

  it("shows destructive colors when at limit (100%)", () => {
    const atLimitData: TrackersPageData = {
      ...mockDataPro,
      daily_slots_used: 5,
      tier_limits: {
        ...mockDataPro.tier_limits,
        daily_automation_slots: 5,
      },
    };

    const { container } = render(<OverviewStats data={atLimitData} />);

    // Should have destructive color somewhere (at limit state)
    const destructiveElement = container.querySelector('[class*="destructive"]');
    expect(destructiveElement).toBeInTheDocument();
  });

  it("shows low credits warning (≤ 20)", () => {
    const lowCreditsData: TrackersPageData = {
      ...mockDataPro,
      tier_limits: {
        ...mockDataPro.tier_limits,
        flex_credits: 15,
        flex_credits_allowance: 200,
      },
    };

    const { container } = render(<OverviewStats data={lowCreditsData} />);

    const orangeElement = container.querySelector('[class*="orange"]');
    expect(orangeElement).toBeInTheDocument();
  });

  it("shows critical credits warning (≤ 5)", () => {
    const criticalCreditsData: TrackersPageData = {
      ...mockDataPro,
      tier_limits: {
        ...mockDataPro.tier_limits,
        flex_credits: 3,
        flex_credits_allowance: 200,
      },
    };

    const { container } = render(<OverviewStats data={criticalCreditsData} />);

    const destructiveElement = container.querySelector('[class*="destructive"]');
    expect(destructiveElement).toBeInTheDocument();
  });

  it("renders responsive grid layout", () => {
    const { container } = render(<OverviewStats data={mockDataPro} />);

    const grid = container.querySelector('[class*="grid"]');
    expect(grid).toHaveClass("grid-cols-1");
    expect(grid).toHaveClass("md:grid-cols-2");
    expect(grid).toHaveClass("lg:grid-cols-4");
  });
});
