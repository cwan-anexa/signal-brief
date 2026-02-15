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
    expect(screen.getByText("WATCH FOR")).toBeInTheDocument();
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
        content.includes("Specific recommendations personalized for Legal and Compliance Teams")
      );
    });

    expect(actionText).toBeInTheDocument();
  });

  it("interpolates geographicFocus into geographic references", () => {
    render(<BriefPreview {...defaultProps} />);

    const geoText = screen.getByText((content, element) => {
      return element?.tagName === "DIV" && content.includes("in US that could affect what you're watching");
    });

    expect(geoText).toBeInTheDocument();
  });

  it("uses 'your team' as fallback when actionsFor is null", () => {
    render(<BriefPreview {...defaultProps} actionsFor={null} />);

    const actionText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" && content.includes("Specific recommendations personalized for your team")
      );
    });

    expect(actionText).toBeInTheDocument();
  });

  it("uses 'your market' as fallback when geographicFocus is null", () => {
    render(<BriefPreview {...defaultProps} geographicFocus={null} />);

    const geoText = screen.getByText((content, element) => {
      return element?.tagName === "DIV" && content.includes("in your market that could affect what you're watching");
    });

    expect(geoText).toBeInTheDocument();
  });

  it("interpolates industry into text", () => {
    render(<BriefPreview {...defaultProps} />);

    const industryText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" && content.includes("tailored to Legal and Compliance Teams in Financial Services")
      );
    });

    expect(industryText).toBeInTheDocument();
  });

  it("uses 'your industry' as fallback when industry is null", () => {
    render(<BriefPreview {...defaultProps} industry={null} />);

    const industryText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" && content.includes("tailored to Legal and Compliance Teams in your industry")
      );
    });

    expect(industryText).toBeInTheDocument();
  });

  it("displays whyItMatters when provided", () => {
    render(<BriefPreview {...defaultProps} />);

    const whyItMattersText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" &&
        content.includes("Impacts compliance and product development timelines")
      );
    });

    expect(whyItMattersText).toBeInTheDocument();
  });

  it("handles empty whyItMatters gracefully", () => {
    render(<BriefPreview {...defaultProps} whyItMatters="" />);

    const whyItMattersText = screen.getByText((content, element) => {
      return (
        element?.tagName === "DIV" &&
        content.includes("Each signal is analyzed for relevance")
      );
    });

    expect(whyItMattersText).toBeInTheDocument();
  });

  it("renders correct header text", () => {
    render(<BriefPreview {...defaultProps} />);

    expect(
      screen.getByText("Here's what your daily brief will look like:")
    ).toBeInTheDocument();
  });

  it("applies correct styling classes", () => {
    render(<BriefPreview {...defaultProps} />);

    const preview = screen.getByTestId("brief-preview");
    expect(preview).toHaveClass("transition-opacity", "duration-200");
  });

  it("renders all sections in correct order", () => {
    render(<BriefPreview {...defaultProps} />);

    const sections = screen.getAllByText((content, element) => {
      return (
        element?.className?.includes("uppercase") &&
        element?.className?.includes("tracking-wider") &&
        ["BOTTOM LINE", "WHY IT MATTERS", "ACTION NEEDED", "WATCH FOR"].includes(
          content
        )
      );
    });

    expect(sections[0]).toHaveTextContent("BOTTOM LINE");
    expect(sections[1]).toHaveTextContent("WHY IT MATTERS");
    expect(sections[2]).toHaveTextContent("ACTION NEEDED");
    expect(sections[3]).toHaveTextContent("WATCH FOR");
  });
});
