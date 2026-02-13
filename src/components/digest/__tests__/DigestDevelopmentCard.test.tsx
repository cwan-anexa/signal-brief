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

  it("renders title", () => {
    render(<DigestDevelopmentCard {...baseProps} />);
    expect(screen.getByTestId("digest-development-card-title")).toHaveTextContent(
      "SEC Finalizes AI Disclosure Requirements"
    );
  });

  it("renders all bullets", () => {
    render(<DigestDevelopmentCard {...baseProps} />);
    expect(screen.getByText(/All public companies must disclose/)).toBeInTheDocument();
    expect(screen.getByText(/Compliance deadline set for Q3 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Penalties up to \$500K/)).toBeInTheDocument();
  });

  it("shows source count with plural form", () => {
    render(<DigestDevelopmentCard {...baseProps} />);
    expect(screen.getByTestId("digest-development-card-sources")).toHaveTextContent("5 sources");
  });

  it("shows source count with singular form", () => {
    render(<DigestDevelopmentCard {...baseProps} sourceCount={1} />);
    expect(screen.getByTestId("digest-development-card-sources")).toHaveTextContent("1 source");
  });

  it("shows Read More link", () => {
    render(<DigestDevelopmentCard {...baseProps} />);
    expect(screen.getByTestId("digest-development-card-readmore")).toHaveTextContent("Read More →");
  });

  it("links to correct development detail URL", () => {
    render(<DigestDevelopmentCard {...baseProps} />);
    const card = screen.getByTestId("digest-development-card");
    const link = card.closest("a");
    expect(link).toHaveAttribute("href", "/development/dev-1?digestId=digest-123");
  });

  it("applies high-impact amber border when importance is high", () => {
    render(<DigestDevelopmentCard {...baseProps} importance="high" />);
    const card = screen.getByTestId("digest-development-card");
    expect(card).toHaveClass("border-l-4", "border-amber-500");
  });

  it("does not apply amber border when importance is medium", () => {
    render(<DigestDevelopmentCard {...baseProps} importance="medium" />);
    const card = screen.getByTestId("digest-development-card");
    expect(card).not.toHaveClass("border-l-4");
    expect(card).not.toHaveClass("border-amber-500");
  });

  it("does not apply amber border when importance is low", () => {
    render(<DigestDevelopmentCard {...baseProps} importance="low" />);
    const card = screen.getByTestId("digest-development-card");
    expect(card).not.toHaveClass("border-l-4");
    expect(card).not.toHaveClass("border-amber-500");
  });

  it("defaults to medium importance when not specified", () => {
    render(<DigestDevelopmentCard {...baseProps} />);
    const card = screen.getByTestId("digest-development-card");
    expect(card).not.toHaveClass("border-l-4");
  });
});
