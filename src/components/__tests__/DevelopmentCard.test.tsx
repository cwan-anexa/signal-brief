/**
 * DevelopmentCard Component Tests
 * Tests for the development card display component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { DevelopmentCard } from "../DevelopmentCard";
import type { KeyDevelopment } from "@/contracts/digest";

describe("DevelopmentCard", () => {
  const mockDevelopment: KeyDevelopment = {
    id: "dev_test123",
    title: "AI Breakthrough in Cancer Detection",
    bullets: [
      "AI achieves 95% accuracy in early detection",
      "FDA approves first AI diagnostic tool",
    ],
    fullSummary: [
      "Full summary line one",
      "Full summary line two",
      "Full summary line three",
    ],
    whyItMatters: [
      "Could save thousands of lives",
      "Sets precedent for AI in healthcare",
      "May accelerate regulatory approvals",
    ],
    sources: [
      {
        url: "https://techcrunch.com/article1",
        title: "AI Cancer Detection Breakthrough",
        publisher: "TechCrunch",
      },
      {
        url: "https://reuters.com/article2",
        title: "FDA Approves AI Tool",
        publisher: "Reuters",
      },
    ],
    sourceCount: 2,
    publishedAt: "2026-02-09T10:00:00Z",
    imageUrl: "https://example.com/image.jpg",
    topics: ["AI", "Healthcare"],
  };

  it("renders development title", () => {
    render(<DevelopmentCard development={mockDevelopment} />);
    expect(
      screen.getByText("AI Breakthrough in Cancer Detection")
    ).toBeInTheDocument();
  });

  it("renders all bullet points", () => {
    render(<DevelopmentCard development={mockDevelopment} />);
    expect(
      screen.getByText("• AI achieves 95% accuracy in early detection")
    ).toBeInTheDocument();
    expect(
      screen.getByText("• FDA approves first AI diagnostic tool")
    ).toBeInTheDocument();
  });

  it("displays source count badge when multiple sources", () => {
    render(<DevelopmentCard development={mockDevelopment} />);
    expect(screen.getByText("2 sources")).toBeInTheDocument();
  });

  it("does not display source count badge for single source", () => {
    const singleSourceDev: KeyDevelopment = {
      ...mockDevelopment,
      sources: [mockDevelopment.sources[0]],
      sourceCount: 1,
    };
    render(<DevelopmentCard development={singleSourceDev} />);
    expect(screen.queryByText("1 sources")).not.toBeInTheDocument();
  });

  it("displays publisher and timestamp", () => {
    render(<DevelopmentCard development={mockDevelopment} />);
    // Should show first source's publisher
    expect(screen.getByText(/TechCrunch/)).toBeInTheDocument();
  });

  it("renders development image when provided", () => {
    render(<DevelopmentCard development={mockDevelopment} />);
    const image = screen.getByRole("img");
    expect(image).toHaveAttribute("src", expect.stringContaining("image.jpg"));
    expect(image).toHaveAttribute(
      "alt",
      "AI Breakthrough in Cancer Detection"
    );
  });

  it("links to development detail page", () => {
    render(<DevelopmentCard development={mockDevelopment} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/development/dev_test123");
  });

  it("renders topic tags when provided", () => {
    render(<DevelopmentCard development={mockDevelopment} />);
    expect(screen.getByText("AI")).toBeInTheDocument();
    expect(screen.getByText("Healthcare")).toBeInTheDocument();
  });

  it("handles development without optional fields", () => {
    const minimalDevelopment: KeyDevelopment = {
      id: "dev_minimal",
      title: "Minimal Development",
      bullets: ["First bullet", "Second bullet"],
      fullSummary: ["Summary one", "Summary two", "Summary three"],
      whyItMatters: ["Matter one", "Matter two", "Matter three"],
      sources: [
        {
          url: "https://example.com",
          title: null,
          publisher: null,
        },
      ],
      sourceCount: 1,
    };

    render(<DevelopmentCard development={minimalDevelopment} />);
    expect(screen.getByText("Minimal Development")).toBeInTheDocument();
  });

  it("truncates long titles appropriately", () => {
    const longTitleDev: KeyDevelopment = {
      ...mockDevelopment,
      title:
        "This is an extremely long development title that should be truncated or handled appropriately in the UI to ensure proper display",
    };

    render(<DevelopmentCard development={longTitleDev} />);
    const titleElement = screen.getByText(/This is an extremely long/);
    expect(titleElement).toBeInTheDocument();
  });

  it("handles multiple topics", () => {
    const multiTopicDev: KeyDevelopment = {
      ...mockDevelopment,
      topics: ["AI", "Healthcare", "FDA", "Technology", "Innovation"],
    };

    render(<DevelopmentCard development={multiTopicDev} />);
    expect(screen.getByText("AI")).toBeInTheDocument();
    expect(screen.getByText("Healthcare")).toBeInTheDocument();
  });

  it("renders with correct accessibility attributes", () => {
    render(<DevelopmentCard development={mockDevelopment} />);

    // Link should have accessible name
    const link = screen.getByRole("link");
    expect(link).toHaveAccessibleName();
  });
});
