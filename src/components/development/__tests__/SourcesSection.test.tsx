/**
 * SourcesSection Component Tests
 * Tests for the sources section component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { SourcesSection } from "../SourcesSection";
import type { Source } from "../SourcesSection";

describe("SourcesSection", () => {
  const sources: Source[] = [
    {
      url: "https://example.com/article1",
      title: "First Article",
      publisher: "Example Publisher",
    },
    {
      url: "https://example.com/article2",
      title: "Second Article",
    },
    {
      url: "https://example.com/article3",
    },
  ];

  const defaultProps = {
    sources,
    sourceCount: 5,
  };

  it("should render section with correct testid", () => {
    render(<SourcesSection {...defaultProps} />);

    expect(screen.getByTestId("development-sources-section")).toBeInTheDocument();
  });

  it("should render SOURCES label", () => {
    render(<SourcesSection {...defaultProps} />);

    expect(screen.getByText("SOURCES")).toBeInTheDocument();
  });

  it("should render source count text", () => {
    render(<SourcesSection {...defaultProps} />);

    expect(screen.getByText("Based on 5 sources")).toBeInTheDocument();
  });

  it("should render correct number of source cards", () => {
    render(<SourcesSection {...defaultProps} />);

    const cards = screen.getAllByTestId("development-source-card");
    expect(cards).toHaveLength(3);
  });

  it("should render source cards with correct data", () => {
    render(<SourcesSection {...defaultProps} />);

    expect(screen.getByText("First Article")).toBeInTheDocument();
    expect(screen.getByText("Second Article")).toBeInTheDocument();
    expect(screen.getByText("Example Publisher")).toBeInTheDocument();
  });

  it("should apply correct spacing", () => {
    render(<SourcesSection {...defaultProps} />);

    const section = screen.getByTestId("development-sources-section");
    expect(section).toHaveClass("mt-8");
  });

  it("should accept custom className", () => {
    render(<SourcesSection {...defaultProps} className="custom-class" />);

    const section = screen.getByTestId("development-sources-section");
    expect(section).toHaveClass("custom-class");
  });

  it("should handle empty sources array", () => {
    render(<SourcesSection sources={[]} sourceCount={0} />);

    expect(screen.getByTestId("development-sources-section")).toBeInTheDocument();
    expect(screen.getByText("Based on 0 sources")).toBeInTheDocument();

    const cards = screen.queryAllByTestId("development-source-card");
    expect(cards).toHaveLength(0);
  });

  it("should handle single source", () => {
    render(
      <SourcesSection
        sources={[sources[0]]}
        sourceCount={1}
      />
    );

    expect(screen.getByText("Based on 1 sources")).toBeInTheDocument();

    const cards = screen.getAllByTestId("development-source-card");
    expect(cards).toHaveLength(1);
  });

  it("should display different source count than array length", () => {
    // sourceCount represents total sources, while sources array may be filtered/limited
    render(<SourcesSection sources={sources} sourceCount={10} />);

    expect(screen.getByText("Based on 10 sources")).toBeInTheDocument();

    const cards = screen.getAllByTestId("development-source-card");
    expect(cards).toHaveLength(3); // Only 3 sources in array
  });

  it("should render header with flex layout", () => {
    const { container } = render(<SourcesSection {...defaultProps} />);

    const header = container.querySelector(".flex.items-center.justify-between");
    expect(header).toBeInTheDocument();
  });
});
