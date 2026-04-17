/**
 * BackNavigation Component Tests
 * Tests for the back navigation link component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { BackNavigation } from "../BackNavigation";

describe("BackNavigation", () => {
  it("should render when briefId is provided", () => {
    render(<BackNavigation briefId="digest_123" />);

    const link = screen.getByTestId("signal-back-nav");
    expect(link).toBeInTheDocument();
    expect(link).toHaveTextContent("Back to Brief");
    expect(link).toHaveAttribute("href", "/brief/digest_123");
  });

  it("should not render when briefId is not provided", () => {
    const { container } = render(<BackNavigation />);
    expect(container.firstChild).toBeNull();
  });

  it("should not render when briefId is undefined", () => {
    const { container } = render(<BackNavigation briefId={undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it("should accept custom className", () => {
    render(<BackNavigation briefId="brief_123" className="custom-class" />);

    const link = screen.getByTestId("signal-back-nav");
    expect(link).toHaveClass("custom-class");
  });
});
