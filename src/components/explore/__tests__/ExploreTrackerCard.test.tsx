/**
 * ExploreTrackerCard Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { ExploreTrackerCard, ExploreTrackerData } from "../ExploreTrackerCard";

// Mock dependencies
jest.mock("@/components/FollowButton", () => ({
  FollowButton: ({
    trackerId,
    source,
  }: {
    trackerId: string;
    source: string;
  }) => (
    <button data-testid="follow-button" data-source={source}>
      Follow {trackerId}
    </button>
  ),
}));

jest.mock("@/lib/hooks/use-relative-time", () => ({
  formatRelativeTime: (ts: string | null) =>
    ts ? "2h ago" : "Never",
}));

jest.mock("@/lib/utils/formatters", () => ({
  formatFollowerCount: (count: number) => `${count}`,
}));

const baseTracker: ExploreTrackerData = {
  id: "tracker-1",
  title: "AI Industry Monitor",
  description: "Tracks developments in artificial intelligence, machine learning, and deep learning research",
  template_category: "Technology",
  is_featured: true,
  settings: {
    watchFor: "Track AI developments and breakthroughs",
    whyItMatters: "AI is transforming our industry",
    industry: "Technology",
    actionsFor: "CTO",
    geographicFocus: "US",
  },
  last_digest_generated_at: "2026-02-13T06:00:00Z",
  last_digest_id: "digest-1",
  unread_development_count: 12,
  followerCount: 1234,
};

describe("ExploreTrackerCard", () => {
  it("renders title and description in recipe block", () => {
    render(<ExploreTrackerCard tracker={baseTracker} />);

    expect(screen.getByTestId("explore-tracker-card-title")).toHaveTextContent(
      "AI Industry Monitor"
    );
    expect(screen.getByTestId("explore-tracker-card-recipe")).toHaveTextContent(
      "Tracks developments in artificial intelligence"
    );
  });

  it("shows Featured badge when is_featured is true", () => {
    render(<ExploreTrackerCard tracker={baseTracker} />);
    expect(
      screen.getByTestId("explore-tracker-card-featured-badge")
    ).toBeInTheDocument();
  });

  it("hides Featured badge when is_featured is false", () => {
    render(
      <ExploreTrackerCard tracker={{ ...baseTracker, is_featured: false }} />
    );
    expect(
      screen.queryByTestId("explore-tracker-card-featured-badge")
    ).not.toBeInTheDocument();
  });

  it("shows category badge", () => {
    render(<ExploreTrackerCard tracker={baseTracker} />);
    expect(
      screen.getByTestId("explore-tracker-card-category-badge")
    ).toHaveTextContent("Technology");
  });

  it("hides category badge when template_category is null", () => {
    render(
      <ExploreTrackerCard
        tracker={{ ...baseTracker, template_category: null }}
      />
    );
    expect(
      screen.queryByTestId("explore-tracker-card-category-badge")
    ).not.toBeInTheDocument();
  });

  it("shows metrics when digest exists", () => {
    render(<ExploreTrackerCard tracker={baseTracker} />);
    const metrics = screen.getByTestId("explore-tracker-card-metrics");
    expect(metrics).toHaveTextContent("12 developments");
    expect(metrics).toHaveTextContent("2h ago");
    expect(metrics).toHaveTextContent("1234 followers");
  });

  it("shows 'Awaiting first brief' when no last_digest_id", () => {
    render(
      <ExploreTrackerCard
        tracker={{ ...baseTracker, last_digest_id: null }}
      />
    );
    expect(screen.getByTestId("explore-tracker-card-metrics")).toHaveTextContent(
      "Awaiting first brief"
    );
  });

  it("CTA links to /explore/[id] when digest exists", () => {
    render(<ExploreTrackerCard tracker={baseTracker} />);
    const cta = screen.getByTestId("explore-tracker-card-cta");
    expect(cta.closest("a")).toHaveAttribute("href", "/explore/tracker-1");
    expect(cta).toHaveTextContent("View Latest Brief");
  });

  it("CTA shows 'Coming Soon' disabled when no digest", () => {
    render(
      <ExploreTrackerCard
        tracker={{ ...baseTracker, last_digest_id: null }}
      />
    );
    const cta = screen.getByTestId("explore-tracker-card-cta");
    expect(cta).toHaveTextContent("Coming Soon");
    expect(cta).toBeDisabled();
  });

  it("has line-clamp-4 class on recipe text", () => {
    render(<ExploreTrackerCard tracker={baseTracker} />);
    const recipe = screen.getByTestId("explore-tracker-card-recipe");
    const descText = recipe.querySelector(".line-clamp-4");
    expect(descText).toBeInTheDocument();
  });

  it("renders FollowButton with correct props", () => {
    render(<ExploreTrackerCard tracker={baseTracker} />);
    const followBtn = screen.getByTestId("follow-button");
    expect(followBtn).toHaveTextContent("Follow tracker-1");
    expect(followBtn).toHaveAttribute("data-source", "explore_card");
  });
});
