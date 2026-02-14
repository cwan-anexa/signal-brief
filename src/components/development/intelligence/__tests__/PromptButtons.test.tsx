/**
 * PromptButtons Component Tests
 * Tests for the Intelligence Assist prompt buttons component
 *
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PromptButtons } from "../PromptButtons";
import type { SuggestedFollowUp } from "../types";

describe("PromptButtons", () => {
  const mockOnPromptClick = jest.fn();

  beforeEach(() => {
    mockOnPromptClick.mockClear();
  });

  it("renders all fixed buttons", () => {
    render(
      <PromptButtons
        isCuratedTracker={true}
        onPromptClick={mockOnPromptClick}
      />
    );

    expect(screen.getByText("What are we missing?")).toBeInTheDocument();
    expect(screen.getByText("Quantify the impact")).toBeInTheDocument();
  });

  it("renders 'Impact on my industry' for curated trackers", () => {
    render(
      <PromptButtons
        isCuratedTracker={true}
        onPromptClick={mockOnPromptClick}
      />
    );

    expect(screen.getByText("Impact on my industry")).toBeInTheDocument();
  });

  it("renders suggested follow-up for custom trackers", () => {
    const suggestedFollowUps: SuggestedFollowUp[] = [
      {
        label: "Custom Question",
        promptKey: "custom",
        contextAnswerable: true,
      },
    ];

    render(
      <PromptButtons
        isCuratedTracker={false}
        suggestedFollowUps={suggestedFollowUps}
        onPromptClick={mockOnPromptClick}
      />
    );

    expect(screen.getByText("Custom Question")).toBeInTheDocument();
    expect(screen.queryByText("Impact on my industry")).not.toBeInTheDocument();
  });

  it("shows search icon on boost-recommended buttons", () => {
    render(
      <PromptButtons
        isCuratedTracker={true}
        onPromptClick={mockOnPromptClick}
      />
    );

    const container = screen.getByTestId("intelligence-prompt-buttons");
    // Fixed buttons should have search icons
    const buttons = container.querySelectorAll("button");
    const missingButton = Array.from(buttons).find(
      (btn) => btn.textContent?.includes("What are we missing?")
    );
    const quantifyButton = Array.from(buttons).find(
      (btn) => btn.textContent?.includes("Quantify the impact")
    );

    expect(missingButton?.querySelector("svg")).toBeInTheDocument();
    expect(quantifyButton?.querySelector("svg")).toBeInTheDocument();
  });

  it("calls onPromptClick with correct promptKey when clicked", async () => {
    const user = userEvent.setup();

    render(
      <PromptButtons
        isCuratedTracker={true}
        onPromptClick={mockOnPromptClick}
      />
    );

    await user.click(screen.getByText("What are we missing?"));
    expect(mockOnPromptClick).toHaveBeenCalledWith("missing");

    await user.click(screen.getByText("Quantify the impact"));
    expect(mockOnPromptClick).toHaveBeenCalledWith("quantify");

    await user.click(screen.getByText("Impact on my industry"));
    expect(mockOnPromptClick).toHaveBeenCalledWith("industry");
  });

  it("has correct data-testid", () => {
    render(
      <PromptButtons
        isCuratedTracker={true}
        onPromptClick={mockOnPromptClick}
      />
    );

    expect(
      screen.getByTestId("intelligence-prompt-buttons")
    ).toBeInTheDocument();
  });
});
