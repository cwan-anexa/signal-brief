/**
 * DigestContent Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { BriefContent } from "../BriefContent";
import { BriefPageData } from "../types";

// Mock all child components
jest.mock("../BriefPageHeader", () => ({
  BriefPageHeader: () => <div data-testid="digest-page-header">Header</div>,
}));

jest.mock("../ExecutiveSummary", () => ({
  ExecutiveSummary: ({ summary }: { summary: string | object }) => (
    <div data-testid="executive-summary">
      {typeof summary === "string" ? summary : "Structured Summary"}
    </div>
  ),
}));

jest.mock("../BriefSignalList", () => ({
  BriefSignalList: () => <div data-testid="development-list">List</div>,
}));

jest.mock("../BriefBottomCTA", () => ({
  BriefBottomCTA: () => <div data-testid="bottom-cta">Bottom CTA</div>,
}));

jest.mock("../BriefEmptyState", () => ({
  BriefEmptyState: () => <div data-testid="empty-state">Empty State</div>,
}));

const createMockData = (
  developmentCount: number,
  summaryType: "none" | "string" | "structured",
): BriefPageData => {
  let summary: string | object | undefined;
  if (summaryType === "string") {
    summary = "Executive summary text";
  } else if (summaryType === "structured") {
    summary = {
      bottomLine: "Key takeaway here",
      whyItMatters: "Business impact here",
      actionNeeded: "Actions needed here",
      whatToWatch: "Future signals here",
    };
  } else {
    summary = undefined;
  }

  return {
    digest: {
      id: "digest-123",
      trackerId: "tracker-123",
      signals: Array.from({ length: developmentCount }, (_, i) => ({
        id: `dev-${i}`,
        title: `Development ${i}`,
        bullets: ["Bullet 1", "Bullet 2"],
        fullSummary: ["Full 1", "Full 2", "Full 3"],
        whyItMatters: ["Matters 1", "Matters 2", "Matters 3"],
        sources: [{ url: "https://example.com", title: null, publisher: null }],
        sourceCount: 1,
      })),
      generatedAt: "2026-02-14T06:00:00Z",
      topics: ["AI", "ML"],
      geographicFocus: "US",
      timeframe: "24h" as const,
      summary,
    },
    trackerTitle: "AI Industry Monitor",
    trackerDescription: "Track AI developments",
    cadence: "Daily" as const,
    totalSources: 10,
  };
};

describe("BriefContent", () => {
  const viewContext = { mode: "authenticated" as const, onBack: jest.fn() };

  describe("Loading state", () => {
    it("shows loading spinner", () => {
      const data = createMockData(5, "string");
      render(
        <BriefContent data={data} viewContext={viewContext} isLoading={true} />,
      );
      expect(
        screen.getByTestId("brief-delivery-content-loading"),
      ).toBeInTheDocument();
    });

    it("does not show content while loading", () => {
      const data = createMockData(5, "string");
      render(
        <BriefContent data={data} viewContext={viewContext} isLoading={true} />,
      );
      expect(
        screen.queryByTestId("digest-page-header"),
      ).not.toBeInTheDocument();
    });
  });

  describe("Error state", () => {
    it("shows error message", () => {
      const data = createMockData(5, "string");
      render(
        <BriefContent
          data={data}
          viewContext={viewContext}
          error="Network error occurred"
        />,
      );
      expect(
        screen.getByTestId("brief-delivery-content-error"),
      ).toBeInTheDocument();
      expect(screen.getByText("Failed to load brief")).toBeInTheDocument();
      expect(screen.getByText("Network error occurred")).toBeInTheDocument();
    });

    it("does not show content when there is an error", () => {
      const data = createMockData(5, "string");
      render(
        <BriefContent data={data} viewContext={viewContext} error="Error" />,
      );
      expect(
        screen.queryByTestId("digest-page-header"),
      ).not.toBeInTheDocument();
    });
  });

  describe("Loaded state with developments", () => {
    it("shows header", () => {
      const data = createMockData(5, "structured");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.getByTestId("digest-page-header")).toBeInTheDocument();
    });

    it("shows executive summary when present (structured)", () => {
      const data = createMockData(5, "structured");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.getByTestId("executive-summary")).toBeInTheDocument();
      expect(screen.getByText("Structured Summary")).toBeInTheDocument();
    });

    it("shows executive summary when present (string - backwards compat)", () => {
      const data = createMockData(5, "string");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.getByTestId("executive-summary")).toBeInTheDocument();
      expect(screen.getByText("Executive summary text")).toBeInTheDocument();
    });

    it("hides executive summary when absent", () => {
      const data = createMockData(5, "none");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.queryByTestId("executive-summary")).not.toBeInTheDocument();
    });

    it("shows development list", () => {
      const data = createMockData(5, "structured");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.getByTestId("development-list")).toBeInTheDocument();
    });

    it("does not show bottom CTA for authenticated users", () => {
      const data = createMockData(5, "structured");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.queryByTestId("bottom-cta")).not.toBeInTheDocument();
    });

    it("shows bottom CTA for anonymous users", () => {
      const data = createMockData(5, "structured");
      render(<BriefContent data={data} viewContext={{ mode: "anonymous" }} />);
      expect(screen.getByTestId("bottom-cta")).toBeInTheDocument();
    });

    it("does not show empty state", () => {
      const data = createMockData(5, "structured");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.queryByTestId("empty-state")).not.toBeInTheDocument();
    });
  });

  describe("Empty state (no developments)", () => {
    it("shows header", () => {
      const data = createMockData(0, "none");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.getByTestId("digest-page-header")).toBeInTheDocument();
    });

    it("shows empty state", () => {
      const data = createMockData(0, "none");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    });

    it("does not show executive summary", () => {
      const data = createMockData(0, "structured");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.queryByTestId("executive-summary")).not.toBeInTheDocument();
    });

    it("does not show development list", () => {
      const data = createMockData(0, "none");
      render(<BriefContent data={data} viewContext={viewContext} />);
      expect(screen.queryByTestId("development-list")).not.toBeInTheDocument();
    });

    it("does not show bottom CTA", () => {
      const data = createMockData(0, "none");
      render(<BriefContent data={data} viewContext={{ mode: "anonymous" }} />);
      expect(screen.queryByTestId("bottom-cta")).not.toBeInTheDocument();
    });
  });
});
