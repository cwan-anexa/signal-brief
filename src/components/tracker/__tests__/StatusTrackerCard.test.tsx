/**
 * StatusTrackerCard Component Tests
 * Tests for the tracker status card display
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { StatusTrackerCard } from "../StatusTrackerCard";
import type { TrackerStatus } from "@/app/(app)/trackers/types";

// Mock dependencies
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({ refresh: jest.fn() })),
}));

jest.mock("../GenerateNowButton", () => ({
  GenerateNowButton: ({
    trackerId,
    digestStatus,
  }: {
    trackerId: string;
    digestStatus?: string | null;
  }) => (
    <button
      data-testid="generate-button"
      data-digest-status={digestStatus ?? "null"}
    >
      {digestStatus === "processing" || digestStatus === "pending"
        ? "Generating..."
        : `Generate ${trackerId}`}
    </button>
  ),
}));

jest.mock("@/app/actions/digest-actions", () => ({
  generateDigestAction: jest.fn(),
}));

describe("StatusTrackerCard", () => {
  const baseUserTracker: TrackerStatus = {
    id: "tracker-1",
    title: "Tech News Tracker",
    description: "Track latest technology news",
    is_active: true,
    cadence: "daily",
    next_scheduled_at: "2026-02-13T14:00:00Z", // Tomorrow at 6 AM PST
    last_digest_id: "digest-1",
    last_digest_generated_at: "2026-02-11T14:00:00Z", // 2 days ago
    unread_development_count: 5,
    last_digest_source_count: 12,
    owner_user_id: "user-1",
    digestStatus: null,
  };

  const baseCuratedTracker: TrackerStatus = {
    id: "tracker-2",
    title: "AI Industry Brief",
    description: "Curated AI news",
    is_active: true,
    cadence: "curated",
    next_scheduled_at: null,
    last_digest_id: "digest-2",
    last_digest_generated_at: "2026-02-12T10:00:00Z",
    unread_development_count: 0,
    last_digest_source_count: 8,
    owner_user_id: null,
    follower_count: 1234,
    is_followed: true,
    digestStatus: null,
  };

  it("renders tracker title and description", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    expect(screen.getByText("Tech News Tracker")).toBeInTheDocument();
    expect(
      screen.getByText("Track latest technology news")
    ).toBeInTheDocument();
  });

  it("shows unread badge when there are unread developments", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    expect(screen.getByText("5 new")).toBeInTheDocument();
  });

  it("does not show unread badge when count is 0", () => {
    const tracker = { ...baseUserTracker, unread_development_count: 0 };
    render(<StatusTrackerCard tracker={tracker} variant="user" />);

    // Should not show the badge (but "new" might appear in other text like "Tech News")
    expect(screen.queryByText("0 new")).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ new/)).not.toBeInTheDocument();
  });

  it("displays correct cadence badge for user tracker", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    expect(screen.getByText("Daily")).toBeInTheDocument();
  });

  it("displays curated badge for curated trackers", () => {
    render(
      <StatusTrackerCard tracker={baseCuratedTracker} variant="curated" />
    );

    expect(screen.getByText("Curated")).toBeInTheDocument();
  });

  it("shows next scheduled time for automated trackers", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    expect(screen.getByText(/Next:/i)).toBeInTheDocument();
  });

  it("does not show next scheduled time for manual trackers", () => {
    const manualTracker = {
      ...baseUserTracker,
      cadence: "manual" as const,
      next_scheduled_at: null,
    };
    render(<StatusTrackerCard tracker={manualTracker} variant="user" />);

    expect(screen.queryByText(/Next:/i)).not.toBeInTheDocument();
  });

  it("displays digest metadata when digest exists", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    expect(screen.getByText("12 sources")).toBeInTheDocument();
  });

  it("shows 'View Brief' link when digest exists and no unread", () => {
    const trackerNoUnread = {
      ...baseUserTracker,
      unread_development_count: 0,
    };
    render(<StatusTrackerCard tracker={trackerNoUnread} variant="user" />);

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/digest/digest-1");
    expect(screen.getByText("View Brief")).toBeInTheDocument();
  });

  it("shows 'View New Updates' when there are unread developments", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    expect(screen.getByText("View New Updates")).toBeInTheDocument();
  });

  it("shows generate button for manual trackers without digest", () => {
    const manualTracker: TrackerStatus = {
      ...baseUserTracker,
      cadence: "manual",
      next_scheduled_at: null,
      last_digest_id: null,
      last_digest_generated_at: null,
    };

    render(
      <StatusTrackerCard
        tracker={manualTracker}
        variant="user"
        availableCredits={50}
      />
    );

    const generateButton = screen.getByTestId("generate-button");
    expect(generateButton).toBeInTheDocument();
  });

  it("shows 'Awaiting first brief' message for automated trackers without digest", () => {
    const trackerWithoutDigest: TrackerStatus = {
      ...baseUserTracker,
      last_digest_id: null,
      last_digest_generated_at: null,
      unread_development_count: 0,
    };

    render(
      <StatusTrackerCard tracker={trackerWithoutDigest} variant="user" />
    );

    expect(screen.getByText(/Awaiting first brief/i)).toBeInTheDocument();
  });

  it("handles tracker without description", () => {
    const tracker = { ...baseUserTracker, description: null };
    render(<StatusTrackerCard tracker={tracker} variant="user" />);

    expect(screen.getByText("Tech News Tracker")).toBeInTheDocument();
    expect(
      screen.queryByText("Track latest technology news")
    ).not.toBeInTheDocument();
  });

  it("handles weekly cadence correctly", () => {
    const weeklyTracker = {
      ...baseUserTracker,
      cadence: "weekly" as const,
    };

    render(<StatusTrackerCard tracker={weeklyTracker} variant="user" />);

    expect(screen.getByText("Weekly")).toBeInTheDocument();
  });

  it("shows source count of 0 when it is 0", () => {
    const tracker = {
      ...baseUserTracker,
      last_digest_source_count: 0,
    };

    render(<StatusTrackerCard tracker={tracker} variant="user" />);

    expect(screen.getByText("0 sources")).toBeInTheDocument();
  });

  it("formats relative time correctly for recent digest", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    // Should show some relative time via the "Updated ..." text
    expect(screen.getByText(/Updated/i)).toBeInTheDocument();
  });

  it("highlights 'View New Updates' button when there are unread items", () => {
    const { container } = render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    const button = screen.getByText("View New Updates").closest("button");
    expect(button).toHaveClass("border-primary");
    expect(button).toHaveClass("text-primary");
  });

  // --- T3: Regenerate icon button visibility ---

  it("shows regen button for manual custom watch with existing digest", () => {
    const manualTrackerWithDigest: TrackerStatus = {
      ...baseUserTracker,
      cadence: "manual",
      next_scheduled_at: null,
      last_digest_id: "digest-1",
      digestStatus: null,
    };

    render(
      <StatusTrackerCard
        tracker={manualTrackerWithDigest}
        variant="user"
      />
    );

    expect(screen.getByTestId("regenerate-brief-button")).toBeInTheDocument();
  });

  it("does not show regen button for manual custom watch without digest", () => {
    const manualTrackerNoDigest: TrackerStatus = {
      ...baseUserTracker,
      cadence: "manual",
      next_scheduled_at: null,
      last_digest_id: null,
      last_digest_generated_at: null,
      unread_development_count: 0,
      digestStatus: null,
    };

    render(
      <StatusTrackerCard
        tracker={manualTrackerNoDigest}
        variant="user"
        availableCredits={50}
      />
    );

    expect(screen.queryByTestId("regenerate-brief-button")).not.toBeInTheDocument();
  });

  it("does not show regen button for daily automated watch with digest", () => {
    const dailyTrackerWithDigest: TrackerStatus = {
      ...baseUserTracker,
      cadence: "daily",
      last_digest_id: "digest-1",
      digestStatus: null,
    };

    render(
      <StatusTrackerCard tracker={dailyTrackerWithDigest} variant="user" />
    );

    expect(screen.queryByTestId("regenerate-brief-button")).not.toBeInTheDocument();
  });

  it("does not show regen button for weekly automated watch with digest", () => {
    const weeklyTrackerWithDigest: TrackerStatus = {
      ...baseUserTracker,
      cadence: "weekly",
      last_digest_id: "digest-1",
      digestStatus: null,
    };

    render(
      <StatusTrackerCard tracker={weeklyTrackerWithDigest} variant="user" />
    );

    expect(screen.queryByTestId("regenerate-brief-button")).not.toBeInTheDocument();
  });

  it("does not show regen button for curated watch with digest", () => {
    render(
      <StatusTrackerCard tracker={baseCuratedTracker} variant="curated" />
    );

    expect(screen.queryByTestId("regenerate-brief-button")).not.toBeInTheDocument();
  });

  it("regen button is disabled when digestStatus is processing", () => {
    const manualTrackerProcessing: TrackerStatus = {
      ...baseUserTracker,
      cadence: "manual",
      next_scheduled_at: null,
      last_digest_id: "digest-1",
      digestStatus: "processing",
    };

    render(
      <StatusTrackerCard tracker={manualTrackerProcessing} variant="user" />
    );

    const regenButton = screen.getByTestId("regenerate-brief-button");
    expect(regenButton).toBeDisabled();
  });

  it("regen button is disabled when digestStatus is pending", () => {
    const manualTrackerPending: TrackerStatus = {
      ...baseUserTracker,
      cadence: "manual",
      next_scheduled_at: null,
      last_digest_id: "digest-1",
      digestStatus: "pending",
    };

    render(
      <StatusTrackerCard tracker={manualTrackerPending} variant="user" />
    );

    const regenButton = screen.getByTestId("regenerate-brief-button");
    expect(regenButton).toBeDisabled();
  });
});
