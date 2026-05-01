/**
 * OverviewStats Component Tests
 * Tests for the overview statistics display
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { OverviewStats } from "../OverviewStats";
import type { BriefsPageData } from "@/app/(app)/briefs/types";

describe("OverviewStats", () => {
  const mockDataFree: BriefsPageData = {
    user_briefs: [],
    followed_briefs: [],
    daily_slots_used: 0,
    weekly_slots_used: 0,
    tier_limits: {
      max_briefs: Infinity,
      weekly_automation_slots: 0,
      flex_credits: 50,
      flex_credits_allowance: 0, // Free tier
    },
    subscription_tier: "free",
    user_id: "user-123",
  };

  const mockDataPro: BriefsPageData = {
    user_briefs: [{ id: "1" } as any, { id: "2" } as any, { id: "3" } as any],
    followed_briefs: [],
    daily_slots_used: 0,
    weekly_slots_used: 1,
    tier_limits: {
      max_briefs: Infinity,
      weekly_automation_slots: 2,
      flex_credits: 150,
      flex_credits_allowance: 200, // Pro tier
    },
    subscription_tier: "pro",
    user_id: "user-123",
  };

  it("renders stat sections (Briefs, Weekly, Credits)", () => {
    // TODO Phase 1: re-enable full check after redesign per UX plan (Daily stat removed in v3.1)
    render(<OverviewStats data={mockDataFree} />);

    expect(screen.getByText("Briefs")).toBeInTheDocument();
    expect(screen.getByText("Weekly")).toBeInTheDocument();
    expect(screen.getByText("Credits (lifetime)")).toBeInTheDocument();
  });

  it("displays brief count in Briefs section", () => {
    render(<OverviewStats data={mockDataPro} />);

    // v3.1: brief configs are unlimited — shows count / Infinity
    const trackerSection = screen.getByText("Briefs").closest("div");
    expect(trackerSection).toHaveTextContent("3");
  });

  // TODO Phase 1: re-enable after redesign per UX plan (Daily stat removed in v3.1)
  it.skip("displays correct daily slots usage", () => {
    render(<OverviewStats data={mockDataPro} />);

    // 3 daily slots used out of 5 max
    const dailySection = screen.getByText("Daily").closest("div");
    expect(dailySection).toHaveTextContent("3");
    expect(dailySection).toHaveTextContent("/ 5");
  });

  it("displays correct weekly slots usage", () => {
    render(<OverviewStats data={mockDataPro} />);

    // 1 weekly slot used out of 2 max
    const weeklySection = screen.getByText("Weekly").closest("div");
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

    const creditsSection = screen
      .getByText("Credits (lifetime)")
      .closest("div");
    expect(creditsSection).toHaveTextContent("50");
  });

  it("shows credits as fraction for paid tier", () => {
    render(<OverviewStats data={mockDataPro} />);

    const creditsSection = screen.getByText("Credits").closest("div");
    expect(creditsSection).toHaveTextContent("150 / 200");
  });

  // TODO Phase 1: re-enable after redesign per UX plan (Daily stat removed in v3.1)
  it.skip("handles zero daily usage correctly", () => {
    render(<OverviewStats data={mockDataFree} />);

    const dailySection = screen.getByText("Daily").closest("div");
    expect(dailySection).toHaveTextContent("0");
    expect(dailySection).toHaveTextContent("/ 1");
  });

  it("handles at-limit state", () => {
    const atLimitData: BriefsPageData = {
      ...mockDataPro,
      user_briefs: Array(10)
        .fill(null)
        .map((_, i) => ({ id: `${i}` }) as any),
      tier_limits: {
        ...mockDataPro.tier_limits,
        max_briefs: 10,
      },
    };

    render(<OverviewStats data={atLimitData} />);

    const trackerSection = screen.getByText("Briefs").closest("div");
    expect(trackerSection).toHaveTextContent("10");
    expect(trackerSection).toHaveTextContent("/ 10");
  });
});
