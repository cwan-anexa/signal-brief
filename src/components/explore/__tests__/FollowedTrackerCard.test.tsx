/**
 * FollowedTrackerCard Component Tests
 *
 * Tests for the FollowedTrackerCard component including:
 * - Tracker information display
 * - FollowButton integration
 * - Latest digest preview
 * - Action buttons
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { FollowedTrackerCard } from "../FollowedTrackerCard";

// Mock dependencies
jest.mock("@/components/FollowButton", () => ({
  FollowButton: ({ trackerId }: { trackerId: string }) => (
    <button data-testid="follow-button">Follow {trackerId}</button>
  ),
}));

describe("FollowedTrackerCard", () => {
  const mockTracker = {
    id: "tracker-1",
    title: "Tech News Tracker",
    description: "Track technology news",
    template_type: "industry",
    template_category: "Technology",
    template_outcome: "Stay updated on tech trends",
    settings: { topics: ["AI", "ML", "Blockchain", "Cloud", "IoT", "5G"] },
    created_at: "2026-01-01T00:00:00Z",
    latestDigest: {
      id: "digest-1",
      generatedAt: "2026-02-11T00:00:00Z",
      summary: "Latest developments in AI and machine learning",
      developmentCount: 5,
    },
  };

  it("should render tracker title and description", () => {
    render(<FollowedTrackerCard tracker={mockTracker} />);

    expect(screen.getByText("Tech News Tracker")).toBeInTheDocument();
    expect(screen.getByText("Stay updated on tech trends")).toBeInTheDocument();
  });

  it("should render follow button with correct tracker id", () => {
    render(<FollowedTrackerCard tracker={mockTracker} />);

    const followButton = screen.getByTestId("follow-button");
    expect(followButton).toBeInTheDocument();
    expect(followButton).toHaveTextContent("Follow tracker-1");
  });

  it("should render template category badge", () => {
    render(<FollowedTrackerCard tracker={mockTracker} />);

    expect(screen.getByText("Technology")).toBeInTheDocument();
  });

  it("should render first 5 topics", () => {
    render(<FollowedTrackerCard tracker={mockTracker} />);

    expect(screen.getByText("AI")).toBeInTheDocument();
    expect(screen.getByText("ML")).toBeInTheDocument();
    expect(screen.getByText("Blockchain")).toBeInTheDocument();
    expect(screen.getByText("Cloud")).toBeInTheDocument();
    expect(screen.getByText("IoT")).toBeInTheDocument();
  });

  it("should show '+1 more' indicator when there are more than 5 topics", () => {
    render(<FollowedTrackerCard tracker={mockTracker} />);

    expect(screen.getByText("+1 more")).toBeInTheDocument();
  });

  it("should render latest digest preview", () => {
    render(<FollowedTrackerCard tracker={mockTracker} />);

    expect(
      screen.getByText(/Latest developments in AI and machine learning/i)
    ).toBeInTheDocument();
    expect(screen.getByText("5 developments")).toBeInTheDocument();
    expect(screen.getByText(/Last updated:/i)).toBeInTheDocument();
  });

  it("should render action buttons with correct links", () => {
    render(<FollowedTrackerCard tracker={mockTracker} />);

    const viewButton = screen.getByRole("link", { name: /view/i });
    const cloneButton = screen.getByRole("link", { name: /clone/i });

    expect(viewButton).toHaveAttribute("href", "/explore/tracker-1");
    expect(cloneButton).toHaveAttribute(
      "href",
      "/explore/tracker-1?action=clone"
    );
  });

  it("should not render digest preview when latestDigest is null", () => {
    const trackerWithoutDigest = {
      ...mockTracker,
      latestDigest: null,
    };

    render(<FollowedTrackerCard tracker={trackerWithoutDigest} />);

    expect(screen.queryByText(/Last updated:/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/developments/i)).not.toBeInTheDocument();
  });

  it("should fallback to description when template_outcome is null", () => {
    const trackerWithoutOutcome = {
      ...mockTracker,
      template_outcome: null,
    };

    render(<FollowedTrackerCard tracker={trackerWithoutOutcome} />);

    expect(screen.getByText("Track technology news")).toBeInTheDocument();
  });

  it("should not render category badge when template_category is null", () => {
    const trackerWithoutCategory = {
      ...mockTracker,
      template_category: null,
    };

    render(<FollowedTrackerCard tracker={trackerWithoutCategory} />);

    expect(screen.queryByText("Technology")).not.toBeInTheDocument();
  });

  it("should not render topics section when topics array is empty", () => {
    const trackerWithoutTopics = {
      ...mockTracker,
      settings: { topics: [] },
    };

    render(<FollowedTrackerCard tracker={trackerWithoutTopics} />);

    expect(screen.queryByText("AI")).not.toBeInTheDocument();
    expect(screen.queryByText("+1 more")).not.toBeInTheDocument();
  });

  it("should format digest date correctly", () => {
    render(<FollowedTrackerCard tracker={mockTracker} />);

    // Should show the date in locale format (timezone may vary)
    const dateElement = screen.getByText(/Last updated:/i);
    expect(dateElement).toBeInTheDocument();

    // Verify date is formatted and displayed
    expect(dateElement.textContent).toMatch(/Last updated: \d{1,2}\/\d{1,2}\/\d{4}/);
  });
});
