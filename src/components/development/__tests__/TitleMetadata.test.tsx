/**
 * TitleMetadata Component Tests
 * Tests for the title and metadata display component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { TitleMetadata } from "../TitleMetadata";

describe("TitleMetadata", () => {
  const defaultProps = {
    title: "Test Title",
    sourceCount: 5,
  };

  it("should render title and source count", () => {
    render(<TitleMetadata {...defaultProps} />);

    expect(screen.getByTestId("development-title-metadata")).toBeInTheDocument();
    expect(screen.getByText("Test Title")).toBeInTheDocument();
    expect(screen.getByText("5 sources")).toBeInTheDocument();
  });

  it("should render high importance badge and styling", () => {
    render(<TitleMetadata {...defaultProps} importance="high" />);

    const container = screen.getByTestId("development-title-metadata");
    expect(container).toHaveClass("border-l-4");
    expect(container).toHaveClass("border-amber-500");
    expect(container).toHaveClass("pl-4");
    expect(screen.getByText("HIGH IMPACT")).toBeInTheDocument();
  });

  it("should not render importance badge for medium importance", () => {
    render(<TitleMetadata {...defaultProps} importance="medium" />);

    expect(screen.queryByText("HIGH IMPACT")).not.toBeInTheDocument();
  });

  it("should not render importance badge for low importance", () => {
    render(<TitleMetadata {...defaultProps} importance="low" />);

    expect(screen.queryByText("HIGH IMPACT")).not.toBeInTheDocument();
  });

  it("should render published date when provided", () => {
    const publishedAt = new Date("2026-02-14T10:00:00Z");
    render(<TitleMetadata {...defaultProps} publishedAt={publishedAt} />);

    expect(screen.getByText(/February 14, 2026/)).toBeInTheDocument();
  });

  it("should not render date when publishedAt is not provided", () => {
    render(<TitleMetadata {...defaultProps} />);

    // Should only have one separator (before source count)
    const separators = screen.queryAllByText("·");
    expect(separators).toHaveLength(0);
  });

  it("should render all metadata with high importance", () => {
    const publishedAt = new Date("2026-02-14T10:00:00Z");
    render(
      <TitleMetadata
        {...defaultProps}
        importance="high"
        publishedAt={publishedAt}
      />
    );

    expect(screen.getByText("HIGH IMPACT")).toBeInTheDocument();
    expect(screen.getByText("5 sources")).toBeInTheDocument();
    expect(screen.getByText(/February 14, 2026/)).toBeInTheDocument();

    // Should have 2 separators
    const separators = screen.getAllByText("·");
    expect(separators).toHaveLength(2);
  });

  it("should apply bottom border styling", () => {
    render(<TitleMetadata {...defaultProps} />);

    const container = screen.getByTestId("development-title-metadata");
    expect(container).toHaveClass("pb-6");
    expect(container).toHaveClass("border-b");
    expect(container).toHaveClass("border-border");
  });

  it("should accept custom className", () => {
    render(<TitleMetadata {...defaultProps} className="custom-class" />);

    const container = screen.getByTestId("development-title-metadata");
    expect(container).toHaveClass("custom-class");
  });
});
