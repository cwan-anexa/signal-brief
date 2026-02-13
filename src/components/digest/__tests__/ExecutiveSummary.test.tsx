/**
 * ExecutiveSummary Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { ExecutiveSummary } from "../ExecutiveSummary";

describe("ExecutiveSummary", () => {
  it("renders summary text", () => {
    const summary =
      "7 developments this period. The headline: SEC finalized new AI disclosure requirements affecting all public companies, with a Q3 2026 compliance deadline.";
    render(<ExecutiveSummary summary={summary} />);

    const element = screen.getByTestId("digest-executive-summary");
    expect(element).toHaveTextContent(summary);
  });

  it("renders Executive Summary label", () => {
    render(<ExecutiveSummary summary="Test summary" />);

    const element = screen.getByTestId("digest-executive-summary");
    expect(element).toHaveTextContent("Executive Summary");
  });

  it("renders full summary without truncation", () => {
    const longSummary =
      "This is a very long summary that contains multiple sentences. It should be displayed in full without any truncation because the design specifies no line clamp for executive summaries. The summary should always be fully visible to provide complete context.";
    render(<ExecutiveSummary summary={longSummary} />);

    const element = screen.getByTestId("digest-executive-summary");
    expect(element).toHaveTextContent(longSummary);
  });
});
