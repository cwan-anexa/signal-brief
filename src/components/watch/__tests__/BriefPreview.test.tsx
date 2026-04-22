/**
 * BriefPreview Component Tests
 * Tests for the brief preview component with dynamic interpolation
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { BriefPreview } from "../BriefPreview";

describe("BriefPreview", () => {
  const defaultProps = {
    watchFor: "AI regulatory changes in financial services",
    whyItMatters: "Impacts compliance and product development timelines",
    industry: "Financial Services",
    actionsFor: "Legal and Compliance Teams",
    geographicFocus: "US",
    show: true,
  };

  it("does not render when show is false", () => {
    render(<BriefPreview {...defaultProps} show={false} />);

    expect(screen.queryByTestId("brief-preview")).not.toBeInTheDocument();
  });

  it("renders all 4 sections when show is true", () => {
    render(<BriefPreview {...defaultProps} />);

    expect(screen.getByText("BOTTOM LINE")).toBeInTheDocument();
    expect(screen.getByText("WHY IT MATTERS")).toBeInTheDocument();
    expect(screen.getByText("ACTION NEEDED")).toBeInTheDocument();
    expect(screen.getByText("WHAT TO WATCH")).toBeInTheDocument();
  });

  it("has data-testid='brief-preview'", () => {
    render(<BriefPreview {...defaultProps} />);

    expect(screen.getByTestId("brief-preview")).toBeInTheDocument();
  });

  it("interpolates watchFor into bottomLine text", () => {
    render(<BriefPreview {...defaultProps} />);

    const bottomLineText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" &&
        content.includes("AI regulatory changes in financial services")
      );
    });

    expect(bottomLineText).toBeInTheDocument();
  });

  it("interpolates actionsFor into recommendations text", () => {
    render(<BriefPreview {...defaultProps} />);

    const actionText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" &&
        content.includes(
          "Specific recommendations personalized for Legal and Compliance Teams",
        )
      );
    });

    expect(actionText).toBeInTheDocument();
  });

  it("interpolates geographicFocus into geographic references", () => {
    render(<BriefPreview {...defaultProps} />);

    const geoText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" &&
        content.includes("in US that could affect what you're watching")
      );
    });

    expect(geoText).toBeInTheDocument();
  });

  it("uses 'your team' as fallback when actionsFor is null", () => {
    render(<BriefPreview {...defaultProps} actionsFor={null} />);

    const actionText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" &&
        content.includes("Specific recommendations personalized for your team")
      );
    });

    expect(actionText).toBeInTheDocument();
  });

  it("uses 'your market' as fallback when geographicFocus is null", () => {
    render(<BriefPreview {...defaultProps} geographicFocus={null} />);

    const geoText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" &&
        content.includes(
          "in your market that could affect what you're watching",
        )
      );
    });

    expect(geoText).toBeInTheDocument();
  });

  it("interpolates industry into text", () => {
    render(<BriefPreview {...defaultProps} />);

    const industryText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" &&
        content.includes(
          "tailored to Legal and Compliance Teams in Financial Services",
        )
      );
    });

    expect(industryText).toBeInTheDocument();
  });

  it("uses 'your industry' as fallback when industry is null", () => {
    render(<BriefPreview {...defaultProps} industry={null} />);

    const industryText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" &&
        content.includes(
          "tailored to Legal and Compliance Teams in your industry",
        )
      );
    });

    expect(industryText).toBeInTheDocument();
  });

  it("displays whyItMatters when provided (as first bullet)", () => {
    render(<BriefPreview {...defaultProps} />);

    const whyItMattersBullet = screen.getByText(
      "Impacts compliance and product development timelines",
    );

    expect(whyItMattersBullet).toBeInTheDocument();
    expect(whyItMattersBullet.tagName).toBe("LI");
  });

  it("falls back to a templated first bullet when whyItMatters is empty", () => {
    render(<BriefPreview {...defaultProps} whyItMatters="" />);

    const fallback = screen.getByText(/Framed for .* in .*, not generic news/);

    expect(fallback).toBeInTheDocument();
    expect(fallback.tagName).toBe("LI");
  });

  it("renders correct header text", () => {
    render(<BriefPreview {...defaultProps} />);

    expect(
      screen.getByText("Here's what your daily brief will look like:"),
    ).toBeInTheDocument();
  });

  it("renders all sections in correct order", () => {
    render(<BriefPreview {...defaultProps} />);

    const sections = screen.getAllByText((content, element) => {
      return (
        element?.className?.includes("uppercase") &&
        element?.className?.includes("tracking-wider") &&
        [
          "BOTTOM LINE",
          "WHY IT MATTERS",
          "ACTION NEEDED",
          "WHAT TO WATCH",
        ].includes(content)
      );
    });

    expect(sections[0]).toHaveTextContent("BOTTOM LINE");
    expect(sections[1]).toHaveTextContent("WHY IT MATTERS");
    expect(sections[2]).toHaveTextContent("ACTION NEEDED");
    expect(sections[3]).toHaveTextContent("WHAT TO WATCH");
  });
});
