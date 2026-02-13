/**
 * InlineCTA Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { InlineCTA } from "../InlineCTA";

describe("InlineCTA", () => {
  it("renders source count with plural form", () => {
    render(<InlineCTA totalSources={34} />);
    const cta = screen.getByTestId("digest-inline-cta");
    expect(cta).toHaveTextContent("34 sources distilled into what matters");
  });

  it("renders source count with singular form", () => {
    render(<InlineCTA totalSources={1} />);
    const cta = screen.getByTestId("digest-inline-cta");
    expect(cta).toHaveTextContent("1 source distilled into what matters");
  });

  it("renders Sign up free link", () => {
    render(<InlineCTA totalSources={10} />);
    const link = screen.getByText("Sign up free →");
    expect(link).toBeInTheDocument();
    expect(link.closest("a")).toHaveAttribute("href", "/auth/sign-up");
  });

  it("has dashed border styling", () => {
    render(<InlineCTA totalSources={10} />);
    const cta = screen.getByTestId("digest-inline-cta");
    expect(cta).toHaveClass("border-dashed");
  });
});
