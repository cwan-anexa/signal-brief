/**
 * ExecutiveSummary Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { ExecutiveSummary } from "../ExecutiveSummary";

describe("ExecutiveSummary", () => {
  describe("Structured summary", () => {
    const structuredSummary = {
      bottomLine:
        "SEC finalized new AI disclosure requirements for all public companies.",
      whyItMatters:
        "Companies must update compliance procedures and risk disclosures by Q3 2026.",
      actionNeeded:
        "Legal and compliance teams should review current AI disclosures immediately.",
      whatToWatch: "SEC enforcement actions expected to begin in Q4 2026.",
    };

    it("renders all 4 labeled rows", () => {
      render(<ExecutiveSummary summary={structuredSummary} />);

      const element = screen.getByTestId("digest-executive-summary");
      expect(element).toHaveTextContent("BOTTOM LINE");
      expect(element).toHaveTextContent("WHY IT MATTERS");
      expect(element).toHaveTextContent("ACTION NEEDED");
      expect(element).toHaveTextContent("LOOK AHEAD");
    });

    it("renders content for each field", () => {
      render(<ExecutiveSummary summary={structuredSummary} />);

      const element = screen.getByTestId("digest-executive-summary");
      expect(element).toHaveTextContent(structuredSummary.bottomLine);
      expect(element).toHaveTextContent(structuredSummary.whyItMatters);
      expect(element).toHaveTextContent(structuredSummary.actionNeeded);
      expect(element).toHaveTextContent(structuredSummary.whatToWatch);
    });

    it("applies highlight color to ACTION NEEDED label", () => {
      render(<ExecutiveSummary summary={structuredSummary} />);

      const element = screen.getByTestId("digest-executive-summary");
      const actionLabel = element.querySelector(".text-highlight");
      expect(actionLabel).toBeInTheDocument();
      expect(actionLabel).toHaveTextContent("ACTION NEEDED");
    });
  });

  describe("Legacy string summary (backwards compatibility)", () => {
    it("renders string summary as single paragraph", () => {
      const summary =
        "7 developments this period. The headline: SEC finalized new AI disclosure requirements affecting all public companies, with a Q3 2026 compliance deadline.";
      render(<ExecutiveSummary summary={summary} />);

      const element = screen.getByTestId("digest-executive-summary");
      expect(element).toHaveTextContent(summary);
    });

    it("does not render labeled rows for string summary", () => {
      render(<ExecutiveSummary summary="Test summary" />);

      const element = screen.getByTestId("digest-executive-summary");
      expect(element).not.toHaveTextContent("BOTTOM LINE");
      expect(element).not.toHaveTextContent("WHY IT MATTERS");
    });
  });

  it("renders Executive Summary label", () => {
    render(<ExecutiveSummary summary="Test summary" />);

    const element = screen.getByTestId("digest-executive-summary");
    expect(element).toHaveTextContent("Executive Summary");
  });
});
