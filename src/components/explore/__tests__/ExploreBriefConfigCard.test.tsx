/**
 * ExploreBriefConfigCard Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import {
  ExploreBriefConfigCard,
  ExploreBriefConfigData,
} from "../ExploreBriefConfigCard";

// Mock dependencies
jest.mock("@/components/FollowButton", () => ({
  FollowButton: ({
    briefConfigId,
    source,
  }: {
    briefConfigId: string;
    source: string;
  }) => (
    <button data-testid="follow-button" data-source={source}>
      Follow {briefConfigId}
    </button>
  ),
}));

jest.mock("@/lib/hooks/use-relative-time", () => ({
  formatRelativeTime: (ts: string | null) => (ts ? "2h ago" : "Never"),
}));

jest.mock("@/lib/utils/formatters", () => ({
  formatFollowerCount: (count: number) => `${count}`,
}));

const baseTracker: ExploreBriefConfigData = {
  id: "tracker-1",
  title: "AI Industry Monitor",
  description:
    "Tracks signals in artificial intelligence, machine learning, and deep learning research",
  template_category: "Technology",
  is_featured: true,
  settings: {
    watchFor: "Track AI developments and breakthroughs",
    whyItMatters: "AI is transforming our industry",
    industry: "Technology",
    actionsFor: "CTO",
    geographicFocus: "US",
  },
  last_brief_delivery_generated_at: "2026-02-13T06:00:00Z",
  last_brief_delivery_id: "digest-1",
  unread_signal_count: 12,
  followerCount: 1234,
};

describe("ExploreBriefConfigCard", () => {
  it("renders title and description in recipe block", () => {
    render(<ExploreBriefConfigCard tracker={baseTracker} />);

    expect(screen.getByTestId("explore-brief-card-title")).toHaveTextContent(
      "AI Industry Monitor",
    );
    expect(screen.getByTestId("explore-brief-card-recipe")).toHaveTextContent(
      "Tracks signals in artificial intelligence",
    );
  });

  it("shows Featured badge when is_featured is true", () => {
    render(<ExploreBriefConfigCard tracker={baseTracker} />);
    expect(
      screen.getByTestId("explore-brief-card-featured-badge"),
    ).toBeInTheDocument();
  });

  it("hides Featured badge when is_featured is false", () => {
    render(
      <ExploreBriefConfigCard
        tracker={{ ...baseTracker, is_featured: false }}
      />,
    );
    expect(
      screen.queryByTestId("explore-brief-card-featured-badge"),
    ).not.toBeInTheDocument();
  });

  it("shows category badge", () => {
    render(<ExploreBriefConfigCard tracker={baseTracker} />);
    expect(
      screen.getByTestId("explore-brief-card-category-badge"),
    ).toHaveTextContent("Technology");
  });

  it("hides category badge when template_category is null", () => {
    render(
      <ExploreBriefConfigCard
        tracker={{ ...baseTracker, template_category: null }}
      />,
    );
    expect(
      screen.queryByTestId("explore-brief-card-category-badge"),
    ).not.toBeInTheDocument();
  });

  it("shows metrics when digest exists", () => {
    render(<ExploreBriefConfigCard tracker={baseTracker} />);
    const metrics = screen.getByTestId("explore-brief-card-metrics");
    expect(metrics).toHaveTextContent("12 signals");
    expect(metrics).toHaveTextContent("2h ago");
    expect(metrics).toHaveTextContent("1234 followers");
  });

  it("shows 'Awaiting first brief' when no last_brief_delivery_id", () => {
    render(
      <ExploreBriefConfigCard
        tracker={{ ...baseTracker, last_brief_delivery_id: null }}
      />,
    );
    expect(screen.getByTestId("explore-brief-card-metrics")).toHaveTextContent(
      "Awaiting first brief",
    );
  });

  it("CTA links to /explore/[id] when digest exists", () => {
    render(<ExploreBriefConfigCard tracker={baseTracker} />);
    const cta = screen.getByTestId("explore-brief-card-cta");
    expect(cta.closest("a")).toHaveAttribute("href", "/explore/tracker-1");
    expect(cta).toHaveTextContent("View Latest Brief");
  });

  it("CTA shows 'Coming Soon' disabled when no digest", () => {
    render(
      <ExploreBriefConfigCard
        tracker={{ ...baseTracker, last_brief_delivery_id: null }}
      />,
    );
    const cta = screen.getByTestId("explore-brief-card-cta");
    expect(cta).toHaveTextContent("Coming Soon");
    expect(cta).toBeDisabled();
  });

  it("renders description text directly in recipe block", () => {
    render(<ExploreBriefConfigCard tracker={baseTracker} />);
    const recipe = screen.getByTestId("explore-brief-card-recipe");
    expect(recipe).toHaveTextContent(
      "Tracks signals in artificial intelligence",
    );
  });

  it("renders FollowButton with correct props", () => {
    render(<ExploreBriefConfigCard tracker={baseTracker} />);
    const followBtn = screen.getByTestId("follow-button");
    expect(followBtn).toHaveTextContent("Follow tracker-1");
    expect(followBtn).toHaveAttribute("data-source", "explore_card");
  });
});
