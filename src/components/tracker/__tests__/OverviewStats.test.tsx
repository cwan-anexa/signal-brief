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

  it("renders all 4 stat sections", () => {
    render(<OverviewStats data={mockDataFree} />);

    expect(screen.getByText("Trackers")).toBeInTheDocument();
    expect(screen.getByText("Daily Slots")).toBeInTheDocument();
    expect(screen.getByText("Weekly Slots")).toBeInTheDocument();
    expect(screen.getByText("Credits (lifetime)")).toBeInTheDocument();
  });

  it("displays correct tracker count and limit", () => {
    render(<OverviewStats data={mockDataPro} />);

    // 3 user trackers out of 10 max
    const trackerSection = screen.getByText("Trackers").closest("div");
    expect(trackerSection).toHaveTextContent("3");
    expect(trackerSection).toHaveTextContent("/ 10");
  });

  it("displays correct daily slots usage", () => {
    render(<OverviewStats data={mockDataPro} />);

    // 3 daily slots used out of 5 max
    const dailySection = screen.getByText("Daily Slots").closest("div");
    expect(dailySection).toHaveTextContent("3");
    expect(dailySection).toHaveTextContent("/ 5");
  });

  it("displays correct weekly slots usage", () => {
    render(<OverviewStats data={mockDataPro} />);

    // 1 weekly slot used out of 2 max
    const weeklySection = screen.getByText("Weekly Slots").closest("div");
    expect(weeklySection).toHaveTextContent("1");
    expect(weeklySection).toHaveTextContent("/ 2");
  });

  it("shows lifetime credits label for free tier", () => {
    render(<OverviewStats data={mockDataFree} />);

    expect(screen.getByText("Credits (lifetime)")).toBeInTheDocument();
  });

  it("shows Credits label for paid tier", () => {
    render(<OverviewStats data={mockDataPro} />);

    expect(screen.getByText("Credits")).toBeInTheDocument();
  });

  it("shows just credits value for free tier (no fraction)", () => {
    render(<OverviewStats data={mockDataFree} />);

    const creditsSection = screen.getByText("Credits (lifetime)").closest("div");
    expect(creditsSection).toHaveTextContent("50");
  });

  it("shows credits as fraction for paid tier", () => {
    render(<OverviewStats data={mockDataPro} />);

    const creditsSection = screen.getByText("Credits").closest("div");
    expect(creditsSection).toHaveTextContent("150 / 200");
  });

  it("handles zero usage correctly", () => {
    render(<OverviewStats data={mockDataFree} />);

    const dailySection = screen.getByText("Daily Slots").closest("div");
    expect(dailySection).toHaveTextContent("0");
    expect(dailySection).toHaveTextContent("/ 1");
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

    const trackerSection = screen.getByText("Trackers").closest("div");
    expect(trackerSection).toHaveTextContent("10");
    expect(trackerSection).toHaveTextContent("/ 10");
  });

  it("shows warning color (text-status-warning) when near limit (>= 80%)", () => {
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

    // Should have warning color class somewhere
    const warningElement = container.querySelector('[class*="warning"]');
    expect(warningElement).toBeInTheDocument();
  });

  it("shows destructive color when at limit (100%)", () => {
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

  it("shows destructive color when credits are depleted (≤ 0)", () => {
    const depletedCreditsData: TrackersPageData = {
      ...mockDataPro,
      tier_limits: {
        ...mockDataPro.tier_limits,
        flex_credits: 0,
        flex_credits_allowance: 200,
      },
    };

    const { container } = render(<OverviewStats data={depletedCreditsData} />);

    const destructiveElement = container.querySelector('[class*="destructive"]');
    expect(destructiveElement).toBeInTheDocument();
  });
});
