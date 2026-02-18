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
  it("should render when digestId is provided", () => {
    render(<BackNavigation digestId="digest_123" />);

    const link = screen.getByTestId("development-back-nav");
    expect(link).toBeInTheDocument();
    expect(link).toHaveTextContent("Back to Brief");
    expect(link).toHaveAttribute("href", "/digest/digest_123");
  });

  it("should not render when digestId is not provided", () => {
    const { container } = render(<BackNavigation />);
    expect(container.firstChild).toBeNull();
  });

  it("should not render when digestId is undefined", () => {
    const { container } = render(<BackNavigation digestId={undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it("should accept custom className", () => {
    render(<BackNavigation digestId="digest_123" className="custom-class" />);

    const link = screen.getByTestId("development-back-nav");
    expect(link).toHaveClass("custom-class");
  });
});
