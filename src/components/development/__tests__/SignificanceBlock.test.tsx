/**
 * SignificanceBlock Component Tests
 * Tests for the significance statement display component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { SignificanceBlock } from "../SignificanceBlock";

describe("SignificanceBlock", () => {
  const significance = "This is a test significance statement.";

  it("should render significance text", () => {
    render(<SignificanceBlock significance={significance} />);

    expect(screen.getByTestId("development-significance")).toBeInTheDocument();
    expect(screen.getByText(significance)).toBeInTheDocument();
  });

  it("should apply correct container styling", () => {
    render(<SignificanceBlock significance={significance} />);

    const container = screen.getByTestId("development-significance");
    expect(container).toHaveClass("bg-muted/50");
    expect(container).toHaveClass("rounded-lg");
    expect(container).toHaveClass("p-4");
    expect(container).toHaveClass("border");
    expect(container).toHaveClass("border-border/50");
  });

  it("should apply correct text styling", () => {
    render(<SignificanceBlock significance={significance} />);

    const container = screen.getByTestId("development-significance");
    expect(container).toHaveClass("text-base");
    expect(container).toHaveClass("leading-relaxed");
    expect(container).toHaveClass("text-foreground");
  });

  it("should apply correct spacing", () => {
    render(<SignificanceBlock significance={significance} />);

    const container = screen.getByTestId("development-significance");
    expect(container).toHaveClass("mt-6");
    expect(container).toHaveClass("mb-8");
  });

  it("should accept custom className", () => {
    render(
      <SignificanceBlock significance={significance} className="custom-class" />
    );

    const container = screen.getByTestId("development-significance");
    expect(container).toHaveClass("custom-class");
  });

  it("should handle long text content", () => {
    const longText =
      "This is a very long significance statement that contains multiple sentences. It should wrap properly and maintain readability. The component should handle this gracefully.";

    render(<SignificanceBlock significance={longText} />);

    expect(screen.getByText(longText)).toBeInTheDocument();
  });
});
