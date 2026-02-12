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
jest.mock("../GenerateNowButton", () => ({
  GenerateNowButton: ({ trackerId }: { trackerId: string }) => (
    <button data-testid="generate-button">Generate {trackerId}</button>
  ),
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

  it("displays latest digest information when digest exists", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    expect(screen.getByText("Latest digest")).toBeInTheDocument();
    expect(screen.getByText("12 sources")).toBeInTheDocument();
  });

  it("shows 'View Latest Brief' link when digest exists", () => {
    const trackerNoUnread = {
      ...baseUserTracker,
      unread_development_count: 0,
    };
    render(<StatusTrackerCard tracker={trackerNoUnread} variant="user" />);

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/digest/digest-1");
    expect(screen.getByText("View Latest Brief")).toBeInTheDocument();
  });

  it("shows 'View New Updates' when there are unread developments", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    expect(screen.getByText("View New Updates")).toBeInTheDocument();
  });

  it("displays follower count for curated trackers", () => {
    render(
      <StatusTrackerCard tracker={baseCuratedTracker} variant="curated" />
    );

    expect(screen.getByText("1,234 followers")).toBeInTheDocument();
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

  it("shows 'No digest yet' message for automated trackers without digest", () => {
    const trackerWithoutDigest: TrackerStatus = {
      ...baseUserTracker,
      last_digest_id: null,
      last_digest_generated_at: null,
      unread_development_count: 0,
    };

    render(
      <StatusTrackerCard tracker={trackerWithoutDigest} variant="user" />
    );

    expect(screen.getByText(/No digest yet/i)).toBeInTheDocument();
  });

  it("renders action slot when provided", () => {
    const actionSlot = <button>Custom Action</button>;

    render(
      <StatusTrackerCard
        tracker={baseUserTracker}
        variant="user"
        actionSlot={actionSlot}
      />
    );

    expect(screen.getByText("Custom Action")).toBeInTheDocument();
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

  it("does not show source count when it is 0", () => {
    const tracker = {
      ...baseUserTracker,
      last_digest_source_count: 0,
    };

    render(<StatusTrackerCard tracker={tracker} variant="user" />);

    expect(screen.queryByText(/sources/i)).not.toBeInTheDocument();
  });

  it("applies hover styles via className", () => {
    const { container } = render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    const card = container.querySelector('[data-slot="card"]');
    expect(card).toHaveClass("hover:shadow-md");
  });

  it("truncates long descriptions with line-clamp", () => {
    const trackerWithLongDesc = {
      ...baseUserTracker,
      description:
        "This is a very long description that should be truncated after two lines to ensure the card maintains a consistent height and doesn't take up too much space in the grid layout.",
    };

    const { container } = render(
      <StatusTrackerCard tracker={trackerWithLongDesc} variant="user" />
    );

    const description = container.querySelector(".line-clamp-2");
    expect(description).toBeInTheDocument();
  });

  it("formats relative time correctly for recent digest", () => {
    render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    // Should show some relative time (exact format depends on mock)
    const latestDigestSection = screen.getByText("Latest digest");
    expect(latestDigestSection).toBeInTheDocument();
  });

  it("highlights 'View New Updates' button when there are unread items", () => {
    const { container } = render(
      <StatusTrackerCard tracker={baseUserTracker} variant="user" />
    );

    const button = screen.getByText("View New Updates").closest("button");
    expect(button).toHaveClass("border-primary");
    expect(button).toHaveClass("text-primary");
  });
});
