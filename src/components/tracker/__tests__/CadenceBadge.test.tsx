/**
 * CadenceBadge Component Tests
 * Tests for the cadence badge display
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { CadenceBadge } from "../CadenceBadge";

describe("CadenceBadge", () => {
  it("renders daily badge with correct label and icon", () => {
    render(<CadenceBadge cadence="daily" />);
    expect(screen.getByText("Daily")).toBeInTheDocument();
    expect(screen.getByText("🟢")).toBeInTheDocument();
  });

  it("renders weekly badge with correct label and icon", () => {
    render(<CadenceBadge cadence="weekly" />);
    expect(screen.getByText("Weekly")).toBeInTheDocument();
    expect(screen.getByText("🔵")).toBeInTheDocument();
  });

  it("renders manual badge with correct label and icon", () => {
    render(<CadenceBadge cadence="manual" />);
    expect(screen.getByText("Manual")).toBeInTheDocument();
    expect(screen.getByText("⚪")).toBeInTheDocument();
  });

  it("renders curated badge with correct label and icon", () => {
    render(<CadenceBadge cadence="curated" />);
    expect(screen.getByText("Curated")).toBeInTheDocument();
    expect(screen.getByText("🌐")).toBeInTheDocument();
  });

  it("applies correct color classes for daily cadence", () => {
    const { container } = render(<CadenceBadge cadence="daily" />);
    const badge = container.querySelector('[class*="status-healthy"]');
    expect(badge).toBeInTheDocument();
  });

  it("applies correct color classes for weekly cadence", () => {
    const { container } = render(<CadenceBadge cadence="weekly" />);
    const badge = container.querySelector('[class*="accent"]');
    expect(badge).toBeInTheDocument();
  });

  it("applies correct color classes for manual cadence", () => {
    const { container } = render(<CadenceBadge cadence="manual" />);
    const badge = container.querySelector('[class*="gray"]');
    expect(badge).toBeInTheDocument();
  });

  it("applies correct color classes for curated cadence", () => {
    const { container } = render(<CadenceBadge cadence="curated" />);
    const badge = container.querySelector('[class*="muted"]');
    expect(badge).toBeInTheDocument();
  });

  it("accepts custom className prop", () => {
    const { container } = render(
      <CadenceBadge cadence="daily" className="custom-class" />
    );
    const badge = container.querySelector(".custom-class");
    expect(badge).toBeInTheDocument();
  });

  it("marks icon as decorative with aria-hidden", () => {
    render(<CadenceBadge cadence="daily" />);
    const icon = screen.getByText("🟢");
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });
});
