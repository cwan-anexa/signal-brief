/**
 * ResponseBlock Component Tests
 * Tests for the Intelligence Assist response display component
 *
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ResponseBlock } from "../ResponseBlock";
import type { IntelligenceResponse } from "../types";

describe("ResponseBlock", () => {
  const mockResponse: IntelligenceResponse = {
    analysis: "This is the analysis section.",
    implications: [
      "First implication",
      "Second implication",
    ],
    bottomLine: "This is the bottom line.",
    creditsUsed: 1,
    creditsRemaining: 99,
  };

  it("renders instant analysis with correct badge", () => {
    render(
      <ResponseBlock
        query="Test query"
        response={mockResponse}
        tier="instant"
      />
    );

    expect(screen.getByText("INSTANT ANALYSIS")).toBeInTheDocument();
    expect(screen.queryByText("DEEP RESEARCH 🔍")).not.toBeInTheDocument();
  });

  it("renders deep research with correct badge", () => {
    render(
      <ResponseBlock
        query="Test query"
        response={mockResponse}
        tier="deep"
      />
    );

    expect(screen.getByText("DEEP RESEARCH 🔍")).toBeInTheDocument();
    expect(screen.queryByText("INSTANT ANALYSIS")).not.toBeInTheDocument();
  });

  it("displays query text", () => {
    render(
      <ResponseBlock
        query="What are we missing?"
        response={mockResponse}
        tier="instant"
      />
    );

    expect(screen.getByText("What are we missing?")).toBeInTheDocument();
  });

  it("renders all response sections", () => {
    render(
      <ResponseBlock
        query="Test query"
        response={mockResponse}
        tier="instant"
      />
    );

    expect(screen.getByText("ANALYSIS")).toBeInTheDocument();
    expect(screen.getByText("This is the analysis section.")).toBeInTheDocument();

    expect(screen.getByText("IMPLICATIONS")).toBeInTheDocument();
    expect(screen.getByText("First implication")).toBeInTheDocument();
    expect(screen.getByText("Second implication")).toBeInTheDocument();

    expect(screen.getByText("BOTTOM LINE")).toBeInTheDocument();
    expect(screen.getByText("This is the bottom line.")).toBeInTheDocument();
  });

  it("hides implications section when not provided", () => {
    const responseWithoutImplications: IntelligenceResponse = {
      ...mockResponse,
      implications: undefined,
    };

    render(
      <ResponseBlock
        query="Test query"
        response={responseWithoutImplications}
        tier="instant"
      />
    );

    expect(screen.queryByText("IMPLICATIONS")).not.toBeInTheDocument();
  });

  it("renders web sources for deep research", () => {
    const deepResponse: IntelligenceResponse = {
      ...mockResponse,
      webSources: [
        {
          publisher: "McKinsey",
          title: "AI Compliance Cost Survey 2026",
          url: "https://www.mckinsey.com/article",
        },
        {
          publisher: "Deloitte",
          title: "Regulatory Impact Analysis",
          url: "https://www.deloitte.com/report",
        },
      ],
    };

    render(
      <ResponseBlock
        query="Test query"
        response={deepResponse}
        tier="deep"
      />
    );

    expect(screen.getByText("WEB SOURCES")).toBeInTheDocument();
    expect(screen.getByText(/McKinsey/)).toBeInTheDocument();
    expect(screen.getByText(/AI Compliance Cost Survey 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Deloitte/)).toBeInTheDocument();
    expect(screen.getByText(/Regulatory Impact Analysis/)).toBeInTheDocument();
  });

  it("does not render web sources for instant analysis", () => {
    const responseWithSources: IntelligenceResponse = {
      ...mockResponse,
      webSources: [
        {
          publisher: "McKinsey",
          title: "Test Article",
          url: "https://www.mckinsey.com/article",
        },
      ],
    };

    render(
      <ResponseBlock
        query="Test query"
        response={responseWithSources}
        tier="instant"
      />
    );

    expect(screen.queryByText("WEB SOURCES")).not.toBeInTheDocument();
  });

  it("shows deepen CTA for instant analysis when onDeepen provided", () => {
    const mockOnDeepen = jest.fn();

    render(
      <ResponseBlock
        query="Test query"
        response={mockResponse}
        tier="instant"
        onDeepen={mockOnDeepen}
      />
    );

    expect(
      screen.getByText(/Deepen with web research/)
    ).toBeInTheDocument();
  });

  it("does not show deepen CTA for deep research", () => {
    const mockOnDeepen = jest.fn();

    render(
      <ResponseBlock
        query="Test query"
        response={mockResponse}
        tier="deep"
        onDeepen={mockOnDeepen}
      />
    );

    expect(
      screen.queryByText(/Deepen with web research/)
    ).not.toBeInTheDocument();
  });

  it("calls onDeepen when deepen button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnDeepen = jest.fn();

    render(
      <ResponseBlock
        query="Test query"
        response={mockResponse}
        tier="instant"
        onDeepen={mockOnDeepen}
      />
    );

    await user.click(screen.getByText(/Deepen with web research/));
    expect(mockOnDeepen).toHaveBeenCalledTimes(1);
  });

  it("has correct data-testid", () => {
    render(
      <ResponseBlock
        query="Test query"
        response={mockResponse}
        tier="instant"
      />
    );

    expect(
      screen.getByTestId("intelligence-response-block")
    ).toBeInTheDocument();
  });
});
