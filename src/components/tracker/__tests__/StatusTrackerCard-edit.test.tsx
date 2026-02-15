/**
 * StatusTrackerCard Edit Watch Tests
 *
 * Tests that the dropdown menu shows "Edit Watch" for user trackers
 * and navigation to the edit page works correctly.
 *
 * @jest-environment jsdom
 */
import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StatusTrackerCard } from "../StatusTrackerCard";
import type { TrackerStatus } from "@/app/(app)/trackers/types";

// Mock GenerateNowButton
jest.mock("../GenerateNowButton", () => ({
  GenerateNowButton: ({ trackerId }: any) => (
    <div data-testid="generate-now-button">Generate for {trackerId}</div>
  ),
}));

// Mock CadenceBadge
jest.mock("../CadenceBadge", () => ({
  CadenceBadge: ({ cadence }: any) => (
    <div data-testid="cadence-badge">{cadence}</div>
  ),
}));

const mockUserTracker: TrackerStatus = {
  id: "user-tracker-123",
  title: "My Custom Tracker",
  description: "Custom tracker description",
  is_active: true,
  cadence: "daily",
  next_scheduled_at: new Date(Date.now() + 86400000).toISOString(),
  last_digest_id: "digest-123",
  last_digest_generated_at: new Date().toISOString(),
  unread_development_count: 3,
  last_digest_source_count: 10,
  owner_user_id: "user-123",
};

const mockCuratedTracker: TrackerStatus = {
  id: "curated-tracker-456",
  title: "Tech Industry News",
  description: "Curated tech tracker",
  is_active: true,
  cadence: "curated",
  next_scheduled_at: null,
  last_digest_id: "digest-456",
  last_digest_generated_at: new Date().toISOString(),
  unread_development_count: 5,
  last_digest_source_count: 15,
  owner_user_id: null,
  follower_count: 100,
  is_followed: true,
  template_category: "Technology",
};

describe("StatusTrackerCard - Edit Watch", () => {
  it("for user variant: shows 'Edit Watch' link in dropdown (not 'Change Schedule')", async () => {
    const user = userEvent.setup();

    render(
      <StatusTrackerCard
        tracker={mockUserTracker}
        variant="user"
        availableCredits={100}
      />
    );

    // Find dropdown trigger by its aria attribute
    const dropdownTrigger = screen.getByRole("button", {
      expanded: false,
    });
    await user.click(dropdownTrigger);

    // Should show "Edit Watch", not "Change Schedule"
    expect(screen.getByText("Edit Watch")).toBeInTheDocument();
    expect(screen.queryByText("Change Schedule")).not.toBeInTheDocument();
  });

  it("'Edit Watch' links to /watch/{tracker.id}/edit", async () => {
    const user = userEvent.setup();

    render(
      <StatusTrackerCard
        tracker={mockUserTracker}
        variant="user"
        availableCredits={100}
      />
    );

    const dropdownTrigger = screen.getByRole("button", {
      expanded: false,
    });
    await user.click(dropdownTrigger);

    const editLink = screen.getByText("Edit Watch").closest("a");
    expect(editLink).toHaveAttribute(
      "href",
      "/watch/user-tracker-123/edit"
    );
  });

  it("for curated variant: does NOT show 'Edit Watch' (shows 'Unfollow' instead)", async () => {
    const user = userEvent.setup();
    const mockOnUnfollow = jest.fn();

    render(
      <StatusTrackerCard
        tracker={mockCuratedTracker}
        variant="curated"
        availableCredits={100}
        onUnfollow={mockOnUnfollow}
      />
    );

    const dropdownTrigger = screen.getByRole("button", {
      expanded: false,
    });
    await user.click(dropdownTrigger);

    expect(screen.queryByText("Edit Watch")).not.toBeInTheDocument();
    expect(screen.getByText("Unfollow")).toBeInTheDocument();
  });

  it("delete option still present for user variant", async () => {
    const user = userEvent.setup();
    const mockOnDelete = jest.fn();

    render(
      <StatusTrackerCard
        tracker={mockUserTracker}
        variant="user"
        availableCredits={100}
        onDelete={mockOnDelete}
      />
    );

    const dropdownTrigger = screen.getByRole("button", {
      expanded: false,
    });
    await user.click(dropdownTrigger);

    expect(screen.getByText("Delete Tracker")).toBeInTheDocument();
  });
});
