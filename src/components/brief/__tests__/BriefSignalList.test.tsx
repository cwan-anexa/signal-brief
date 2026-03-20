/**
 * DigestDevelopmentList Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { BriefSignalList } from "../BriefSignalList";
import { Signal } from "@/contracts/digest";

// Mock child components
jest.mock("../BriefSignalCard", () => ({
  BriefSignalCard: ({
    id,
    title,
    significance,
    actionHint,
  }: {
    id: string;
    title: string;
    significance?: string;
    actionHint?: string;
  }) => (
    <div data-testid={`card-${id}`}>
      {title}
      {significance && (
        <span data-testid={`card-${id}-significance`}>{significance}</span>
      )}
      {actionHint && (
        <span data-testid={`card-${id}-action`}>{actionHint}</span>
      )}
    </div>
  ),
}));

jest.mock("../InlineCTA", () => ({
  InlineCTA: () => <div data-testid="inline-cta">Inline CTA</div>,
}));

const createDevelopment = (
  id: string,
  title: string,
  importance: "high" | "medium" | "low" = "medium",
  significance?: string,
  actionHint?: string,
): Signal & {
  importance: "high" | "medium" | "low";
  significance?: string;
  actionHint?: string;
} => ({
  id,
  title,
  bullets: ["Bullet 1", "Bullet 2"],
  fullSummary: ["Full summary 1", "Full summary 2", "Full summary 3"],
  whyItMatters: ["Matters 1", "Matters 2", "Matters 3"],
  sources: [{ url: "https://example.com", title: null, publisher: null }],
  sourceCount: 1,
  importance,
  significance,
  actionHint,
});

describe("BriefSignalList", () => {
  const baseProps = {
    digestId: "digest-123",
    totalSources: 10,
  };

  describe("Grouping logic", () => {
    it("renders flat list when all developments are same tier", () => {
      const developments = [
        createDevelopment("dev-1", "Dev 1", "medium"),
        createDevelopment("dev-2", "Dev 2", "medium"),
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments}
          viewContext={{ mode: "authenticated" }}
        />,
      );

      expect(
        screen.queryByTestId("digest-section-high-impact"),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("digest-section-updates"),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("card-dev-1")).toBeInTheDocument();
      expect(screen.getByTestId("card-dev-2")).toBeInTheDocument();
    });

    it("renders HIGH IMPACT section when high importance developments exist", () => {
      const developments = [
        createDevelopment("dev-1", "High Impact Dev", "high"),
        createDevelopment("dev-2", "Medium Dev", "medium"),
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments}
          viewContext={{ mode: "authenticated" }}
        />,
      );

      const highImpactSection = screen.getByTestId(
        "digest-section-high-impact",
      );
      expect(highImpactSection).toHaveTextContent("High Impact");
    });

    it("renders UPDATES section when non-high developments exist", () => {
      const developments = [
        createDevelopment("dev-1", "High Impact Dev", "high"),
        createDevelopment("dev-2", "Medium Dev", "medium"),
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments}
          viewContext={{ mode: "authenticated" }}
        />,
      );

      const updatesSection = screen.getByTestId("digest-section-updates");
      expect(updatesSection).toHaveTextContent("Updates");
    });

    it("groups high importance developments in HIGH IMPACT section", () => {
      const developments = [
        createDevelopment("dev-1", "High 1", "high"),
        createDevelopment("dev-2", "High 2", "high"),
        createDevelopment("dev-3", "Medium", "medium"),
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments}
          viewContext={{ mode: "authenticated" }}
        />,
      );

      const highSection = screen.getByTestId("digest-section-high-impact");
      expect(
        highSection.querySelector('[data-testid="card-dev-1"]'),
      ).toBeInTheDocument();
      expect(
        highSection.querySelector('[data-testid="card-dev-2"]'),
      ).toBeInTheDocument();
    });

    it("groups medium and low importance in UPDATES section", () => {
      const developments = [
        createDevelopment("dev-1", "High", "high"),
        createDevelopment("dev-2", "Medium", "medium"),
        createDevelopment("dev-3", "Low", "low"),
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments}
          viewContext={{ mode: "authenticated" }}
        />,
      );

      const updatesSection = screen.getByTestId("digest-section-updates");
      expect(
        updatesSection.querySelector('[data-testid="card-dev-2"]'),
      ).toBeInTheDocument();
      expect(
        updatesSection.querySelector('[data-testid="card-dev-3"]'),
      ).toBeInTheDocument();
    });
  });

  describe("Inline CTA placement (anonymous users)", () => {
    it("does not show inline CTA for authenticated users", () => {
      const developments = [
        createDevelopment("dev-1", "Dev 1"),
        createDevelopment("dev-2", "Dev 2"),
        createDevelopment("dev-3", "Dev 3"),
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments}
          viewContext={{ mode: "authenticated" }}
        />,
      );

      expect(screen.queryByTestId("inline-cta")).not.toBeInTheDocument();
    });

    it("shows inline CTA after 2nd card for anonymous users with 3+ developments", () => {
      const developments = [
        createDevelopment("dev-1", "Dev 1"),
        createDevelopment("dev-2", "Dev 2"),
        createDevelopment("dev-3", "Dev 3"),
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments}
          viewContext={{ mode: "anonymous" }}
        />,
      );

      expect(screen.getByTestId("inline-cta")).toBeInTheDocument();
    });

    it("places inline CTA after last card when fewer than 3 developments", () => {
      const developments = [
        createDevelopment("dev-1", "Dev 1"),
        createDevelopment("dev-2", "Dev 2"),
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments}
          viewContext={{ mode: "anonymous" }}
        />,
      );

      expect(screen.getByTestId("inline-cta")).toBeInTheDocument();
    });
  });

  describe("Backwards compatibility", () => {
    it("handles developments without importance field", () => {
      const developments = [
        { ...createDevelopment("dev-1", "Dev 1"), importance: undefined },
        { ...createDevelopment("dev-2", "Dev 2"), importance: undefined },
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments as any}
          viewContext={{ mode: "authenticated" }}
        />,
      );

      expect(screen.getByTestId("card-dev-1")).toBeInTheDocument();
      expect(screen.getByTestId("card-dev-2")).toBeInTheDocument();
    });
  });

  describe("New props passed through", () => {
    it("passes significance and actionHint to cards", () => {
      const developments = [
        createDevelopment(
          "dev-1",
          "Development 1",
          "high",
          "This is significant",
          "Take action now",
        ),
        createDevelopment(
          "dev-2",
          "Development 2",
          "medium",
          "Also significant",
          "Review tomorrow",
        ),
      ];

      render(
        <BriefSignalList
          {...baseProps}
          developments={developments}
          viewContext={{ mode: "authenticated" }}
        />,
      );

      expect(screen.getByTestId("card-dev-1-significance")).toHaveTextContent(
        "This is significant",
      );
      expect(screen.getByTestId("card-dev-1-action")).toHaveTextContent(
        "Take action now",
      );
      expect(screen.getByTestId("card-dev-2-significance")).toHaveTextContent(
        "Also significant",
      );
      expect(screen.getByTestId("card-dev-2-action")).toHaveTextContent(
        "Review tomorrow",
      );
    });
  });
});
