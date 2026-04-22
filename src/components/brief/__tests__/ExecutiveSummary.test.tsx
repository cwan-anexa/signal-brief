/**
 * ExecutiveSummary Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { ExecutiveSummary } from "../ExecutiveSummary";

describe("ExecutiveSummary", () => {
  describe("Structured summary — new array shape", () => {
    const structuredSummary = {
      bottomLine:
        "SEC finalized new AI disclosure requirements for all public companies.",
      whyItMatters: [
        "Compliance teams must update disclosure procedures before the Q3 2026 deadline.",
        "Audit costs are expected to rise 8–12% in the first reporting cycle.",
        "Investor relations will need new talking points on model governance.",
      ],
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

    it("renders bottomLine, actionNeeded, and whatToWatch as text", () => {
      render(<ExecutiveSummary summary={structuredSummary} />);

      const element = screen.getByTestId("digest-executive-summary");
      expect(element).toHaveTextContent(structuredSummary.bottomLine);
      expect(element).toHaveTextContent(structuredSummary.actionNeeded);
      expect(element).toHaveTextContent(structuredSummary.whatToWatch);
    });

    it("renders whyItMatters array as a bulleted list", () => {
      const { container } = render(
        <ExecutiveSummary summary={structuredSummary} />,
      );

      const list = container.querySelector("ul");
      expect(list).toBeInTheDocument();
      const items = list!.querySelectorAll("li");
      expect(items).toHaveLength(structuredSummary.whyItMatters.length);
      structuredSummary.whyItMatters.forEach((bullet, i) => {
        expect(items[i]).toHaveTextContent(bullet);
      });
    });

    it("applies highlight color to ACTION NEEDED label", () => {
      render(<ExecutiveSummary summary={structuredSummary} />);

      const element = screen.getByTestId("digest-executive-summary");
      const actionLabel = element.querySelector(".text-highlight");
      expect(actionLabel).toBeInTheDocument();
      expect(actionLabel).toHaveTextContent("ACTION NEEDED");
    });
  });

  describe("Legacy structured summary — whyItMatters as string", () => {
    it("renders string whyItMatters as a paragraph (backward compat)", () => {
      const legacySummary = {
        bottomLine: "Legacy brief headline.",
        whyItMatters:
          "A single paragraph rendering preserves the look of briefs generated before 2026-04-21.",
        actionNeeded: "Legacy action.",
        whatToWatch: "Legacy watch.",
      };
      const { container } = render(
        <ExecutiveSummary summary={legacySummary} />,
      );

      expect(container.querySelector("ul")).not.toBeInTheDocument();
      expect(screen.getByTestId("digest-executive-summary")).toHaveTextContent(
        legacySummary.whyItMatters,
      );
    });
  });

  describe("Legacy string summary (pre-structured)", () => {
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
