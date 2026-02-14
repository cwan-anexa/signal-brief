/**
 * DigestDevelopmentCard Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { DigestDevelopmentCard } from "../DigestDevelopmentCard";

describe("DigestDevelopmentCard", () => {
  const baseProps = {
    id: "dev-1",
    title: "SEC Finalizes AI Disclosure Requirements",
    bullets: [
      "All public companies must disclose AI usage in operations",
      "Compliance deadline set for Q3 2026 fiscal filings",
      "Penalties up to $500K for material omissions",
    ],
    sourceCount: 5,
    digestId: "digest-123",
  };

  describe("Title and source count", () => {
    it("renders title", () => {
      render(<DigestDevelopmentCard {...baseProps} />);
      expect(screen.getByTestId("digest-development-card-title")).toHaveTextContent(
        "SEC Finalizes AI Disclosure Requirements"
      );
    });

    it("shows source count with plural form", () => {
      render(<DigestDevelopmentCard {...baseProps} />);
      expect(screen.getByTestId("digest-development-card-sources")).toHaveTextContent("5 sources");
    });

    it("shows source count with singular form", () => {
      render(<DigestDevelopmentCard {...baseProps} sourceCount={1} />);
      expect(screen.getByTestId("digest-development-card-sources")).toHaveTextContent("1 source");
    });

    it("links to correct development detail URL", () => {
      render(<DigestDevelopmentCard {...baseProps} />);
      const card = screen.getByTestId("digest-development-card");
      const link = card.closest("a");
      expect(link).toHaveAttribute("href", "/development/dev-1?digestId=digest-123");
    });
  });

  describe("Significance and actionHint (new fields)", () => {
    it("renders significance statement when provided", () => {
      const significance =
        "The SEC's new AI disclosure requirements mandate comprehensive reporting on AI usage, with significant penalties for non-compliance starting Q3 2026.";
      render(<DigestDevelopmentCard {...baseProps} significance={significance} />);
      expect(screen.getByText(significance)).toBeInTheDocument();
    });

    it("falls back to bullets when significance is missing", () => {
      render(<DigestDevelopmentCard {...baseProps} />);
      expect(screen.getByText(/All public companies must disclose/)).toBeInTheDocument();
      expect(screen.getByText(/Compliance deadline set for Q3 2026/)).toBeInTheDocument();
      expect(screen.getByText(/Penalties up to \$500K/)).toBeInTheDocument();
    });

    it("renders ACTION label and hint when actionHint is provided", () => {
      const actionHint = "Legal and compliance teams should review current AI disclosures immediately.";
      render(<DigestDevelopmentCard {...baseProps} actionHint={actionHint} />);
      expect(screen.getByText("ACTION")).toBeInTheDocument();
      expect(screen.getByText(actionHint)).toBeInTheDocument();
    });

    it("does not render ACTION row when actionHint is missing", () => {
      render(<DigestDevelopmentCard {...baseProps} />);
      expect(screen.queryByText("ACTION")).not.toBeInTheDocument();
    });

    it("ACTION label has highlight color class", () => {
      const actionHint = "Review immediately.";
      render(<DigestDevelopmentCard {...baseProps} actionHint={actionHint} />);
      const card = screen.getByTestId("digest-development-card");
      const actionLabel = card.querySelector(".text-highlight");
      expect(actionLabel).toBeInTheDocument();
      expect(actionLabel).toHaveTextContent("ACTION");
    });
  });

  describe("Read More removal", () => {
    it("does not render Read More link", () => {
      render(<DigestDevelopmentCard {...baseProps} />);
      expect(screen.queryByTestId("digest-development-card-readmore")).not.toBeInTheDocument();
      expect(screen.queryByText("Read More →")).not.toBeInTheDocument();
    });
  });

  describe("Importance accent", () => {
    it("applies high-impact highlight border when importance is high", () => {
      render(<DigestDevelopmentCard {...baseProps} importance="high" />);
      const card = screen.getByTestId("digest-development-card");
      expect(card).toHaveClass("border-l-4", "border-highlight");
    });

    it("does not apply highlight border when importance is medium", () => {
      render(<DigestDevelopmentCard {...baseProps} importance="medium" />);
      const card = screen.getByTestId("digest-development-card");
      expect(card).not.toHaveClass("border-l-4");
      expect(card).not.toHaveClass("border-highlight");
    });

    it("does not apply highlight border when importance is low", () => {
      render(<DigestDevelopmentCard {...baseProps} importance="low" />);
      const card = screen.getByTestId("digest-development-card");
      expect(card).not.toHaveClass("border-l-4");
      expect(card).not.toHaveClass("border-highlight");
    });

    it("defaults to medium importance when not specified", () => {
      render(<DigestDevelopmentCard {...baseProps} />);
      const card = screen.getByTestId("digest-development-card");
      expect(card).not.toHaveClass("border-l-4");
    });
  });
});
