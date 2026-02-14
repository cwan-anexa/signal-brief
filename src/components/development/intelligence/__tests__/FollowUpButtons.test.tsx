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
        question: "First follow-up",
        contextAnswerable: true,
      },
      {
        question: "Second follow-up",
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
        question: "Context answerable",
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
        question: "Needs web search",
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

  it("calls onFollowUpClick with correct question", async () => {
    const user = userEvent.setup();
    const followUps: FollowUp[] = [
      {
        question: "First follow-up",
        contextAnswerable: true,
      },
      {
        question: "Second follow-up",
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
    expect(mockOnFollowUpClick).toHaveBeenCalledWith("First follow-up");

    await user.click(screen.getByText("Second follow-up"));
    expect(mockOnFollowUpClick).toHaveBeenCalledWith("Second follow-up");
  });

  it("has correct data-testid", () => {
    const followUps: FollowUp[] = [
      {
        question: "Test follow-up",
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
