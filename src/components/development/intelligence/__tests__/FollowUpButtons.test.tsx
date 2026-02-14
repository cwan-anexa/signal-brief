/**
 * FollowUpButtons Component Tests
 * Tests for the Intelligence Assist follow-up buttons component
 *
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FollowUpButtons } from "../FollowUpButtons";
import type { FollowUp } from "../types";

describe("FollowUpButtons", () => {
  const mockOnFollowUpClick = jest.fn();

  beforeEach(() => {
    mockOnFollowUpClick.mockClear();
  });

  it("renders nothing when no follow-ups provided", () => {
    const { container } = render(
      <FollowUpButtons followUps={[]} onFollowUpClick={mockOnFollowUpClick} />
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders all follow-up buttons", () => {
    const followUps: FollowUp[] = [
      {
        label: "First follow-up",
        promptKey: "first",
        contextAnswerable: true,
      },
      {
        label: "Second follow-up",
        promptKey: "second",
        contextAnswerable: false,
      },
    ];

    render(
      <FollowUpButtons
        followUps={followUps}
        onFollowUpClick={mockOnFollowUpClick}
      />
    );

    expect(screen.getByText("First follow-up")).toBeInTheDocument();
    expect(screen.getByText("Second follow-up")).toBeInTheDocument();
  });

  it("does not show search icon for context-answerable follow-ups", () => {
    const followUps: FollowUp[] = [
      {
        label: "Context answerable",
        promptKey: "context",
        contextAnswerable: true,
      },
    ];

    render(
      <FollowUpButtons
        followUps={followUps}
        onFollowUpClick={mockOnFollowUpClick}
      />
    );

    const button = screen.getByText("Context answerable").closest("button");
    expect(button?.querySelector("svg")).not.toBeInTheDocument();
  });

  it("shows search icon for non-context-answerable follow-ups", () => {
    const followUps: FollowUp[] = [
      {
        label: "Needs web search",
        promptKey: "web",
        contextAnswerable: false,
      },
    ];

    render(
      <FollowUpButtons
        followUps={followUps}
        onFollowUpClick={mockOnFollowUpClick}
      />
    );

    const button = screen.getByText("Needs web search").closest("button");
    expect(button?.querySelector("svg")).toBeInTheDocument();
  });

  it("calls onFollowUpClick with correct promptKey", async () => {
    const user = userEvent.setup();
    const followUps: FollowUp[] = [
      {
        label: "First follow-up",
        promptKey: "first-key",
        contextAnswerable: true,
      },
      {
        label: "Second follow-up",
        promptKey: "second-key",
        contextAnswerable: false,
      },
    ];

    render(
      <FollowUpButtons
        followUps={followUps}
        onFollowUpClick={mockOnFollowUpClick}
      />
    );

    await user.click(screen.getByText("First follow-up"));
    expect(mockOnFollowUpClick).toHaveBeenCalledWith("first-key");

    await user.click(screen.getByText("Second follow-up"));
    expect(mockOnFollowUpClick).toHaveBeenCalledWith("second-key");
  });

  it("has correct data-testid", () => {
    const followUps: FollowUp[] = [
      {
        label: "Test follow-up",
        promptKey: "test",
        contextAnswerable: true,
      },
    ];

    render(
      <FollowUpButtons
        followUps={followUps}
        onFollowUpClick={mockOnFollowUpClick}
      />
    );

    expect(
      screen.getByTestId("intelligence-followup-buttons")
    ).toBeInTheDocument();
  });
});
