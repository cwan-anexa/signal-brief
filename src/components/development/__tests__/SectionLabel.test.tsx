/**
 * SectionLabel Component Tests
 * Tests for the section label component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { SectionLabel } from "../SectionLabel";

describe("SectionLabel", () => {
  it("should render label text", () => {
    render(<SectionLabel label="SITUATION" />);

    expect(screen.getByText("SITUATION")).toBeInTheDocument();
  });

  it("should apply default variant styling", () => {
    render(<SectionLabel label="SITUATION" />);

    const label = screen.getByText("SITUATION");
    expect(label).toHaveClass("text-xs");
    expect(label).toHaveClass("font-semibold");
    expect(label).toHaveClass("uppercase");
    expect(label).toHaveClass("tracking-wider");
    expect(label).toHaveClass("text-muted-foreground");
  });

  it("should apply default variant when explicitly specified", () => {
    render(<SectionLabel label="SITUATION" variant="default" />);

    const label = screen.getByText("SITUATION");
    expect(label).toHaveClass("text-muted-foreground");
    expect(label).not.toHaveClass("text-amber-600");
  });

  it("should apply action variant styling", () => {
    render(<SectionLabel label="ACTION" variant="action" />);

    const label = screen.getByText("ACTION");
    expect(label).toHaveClass("text-xs");
    expect(label).toHaveClass("font-semibold");
    expect(label).toHaveClass("uppercase");
    expect(label).toHaveClass("tracking-wider");
    expect(label).toHaveClass("text-amber-600");
    expect(label).toHaveClass("dark:text-amber-400");
  });

  it("should accept custom className", () => {
    render(<SectionLabel label="SITUATION" className="custom-class" />);

    const label = screen.getByText("SITUATION");
    expect(label).toHaveClass("custom-class");
  });

  it("should render as h2 element", () => {
    const { container } = render(<SectionLabel label="SITUATION" />);

    const h2 = container.querySelector("h2");
    expect(h2).toBeInTheDocument();
    expect(h2).toHaveTextContent("SITUATION");
  });
});
