/**
 * SourceCard Component Tests
 * Tests for the source card component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { SourceCard } from "../SourceCard";

describe("SourceCard", () => {
  const defaultProps = {
    url: "https://example.com/article",
  };

  it("should render with URL only", () => {
    render(<SourceCard {...defaultProps} />);

    const card = screen.getByTestId("development-source-card");
    expect(card).toBeInTheDocument();
    expect(card).toHaveAttribute("href", defaultProps.url);
    expect(card).toHaveAttribute("target", "_blank");
    expect(card).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("should extract and display domain when no publisher provided", () => {
    render(<SourceCard url="https://www.example.com/article" />);

    expect(screen.getByText("example.com")).toBeInTheDocument();
  });

  it("should display publisher when provided", () => {
    render(<SourceCard {...defaultProps} publisher="Example Publisher" />);

    expect(screen.getByText("Example Publisher")).toBeInTheDocument();
  });

  it("should display title when provided", () => {
    render(<SourceCard {...defaultProps} title="Example Article Title" />);

    expect(screen.getByText("Example Article Title")).toBeInTheDocument();
  });

  it("should display all properties when provided", () => {
    render(
      <SourceCard
        url="https://example.com/article"
        title="Example Article Title"
        publisher="Example Publisher"
      />
    );

    expect(screen.getByText("Example Publisher")).toBeInTheDocument();
    expect(screen.getByText("Example Article Title")).toBeInTheDocument();
    expect(screen.getByText("https://example.com/article")).toBeInTheDocument();
  });

  it("should apply hover and border styling", () => {
    render(<SourceCard {...defaultProps} />);

    const card = screen.getByTestId("development-source-card");
    expect(card).toHaveClass("rounded-lg");
    expect(card).toHaveClass("border");
    expect(card).toHaveClass("p-4");
    expect(card).toHaveClass("hover:bg-accent");
    expect(card).toHaveClass("transition-colors");
  });

  it("should accept custom className", () => {
    render(<SourceCard {...defaultProps} className="custom-class" />);

    const card = screen.getByTestId("development-source-card");
    expect(card).toHaveClass("custom-class");
  });

  it("should handle URLs without www prefix", () => {
    render(<SourceCard url="https://example.com/article" />);

    expect(screen.getByText("example.com")).toBeInTheDocument();
  });

  it("should display URL even when title is provided", () => {
    render(
      <SourceCard
        url="https://example.com/article"
        title="Example Article Title"
      />
    );

    expect(screen.getByText("https://example.com/article")).toBeInTheDocument();
  });

  it("should handle invalid URLs gracefully", () => {
    render(<SourceCard url="not-a-valid-url" />);

    const card = screen.getByTestId("development-source-card");
    expect(card).toBeInTheDocument();
    expect(screen.getByText("Unknown")).toBeInTheDocument();
  });

  it("should render external link icon", () => {
    const { container } = render(<SourceCard {...defaultProps} />);

    // ExternalLink icon is rendered from lucide-react
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
  });
});
