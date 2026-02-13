/**
 * DigestEmptyState Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { DigestEmptyState } from "../DigestEmptyState";

describe("DigestEmptyState", () => {
  describe("Authenticated view", () => {
    const viewContext = { mode: "authenticated" as const, onBack: jest.fn() };

    it("renders heading and description", () => {
      render(<DigestEmptyState viewContext={viewContext} />);
      expect(screen.getByText("No developments found")).toBeInTheDocument();
      expect(
        screen.getByText(/This brief didn't find any relevant developments/i)
      ).toBeInTheDocument();
    });

    it("shows authenticated message about next scheduled run", () => {
      render(<DigestEmptyState viewContext={viewContext} />);
      expect(
        screen.getByText(/Your tracker will check again on its next scheduled run/i)
      ).toBeInTheDocument();
    });

    it("shows Back to Trackers button", () => {
      render(<DigestEmptyState viewContext={viewContext} />);
      const button = screen.getByText("Back to Trackers");
      expect(button).toBeInTheDocument();
    });

    it("calls onBack when button is clicked", () => {
      const onBack = jest.fn();
      render(<DigestEmptyState viewContext={{ mode: "authenticated", onBack }} />);
      const button = screen.getByText("Back to Trackers");
      button.click();
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });

  describe("Anonymous view", () => {
    const viewContext = { mode: "anonymous" as const };

    it("renders heading and description", () => {
      render(<DigestEmptyState viewContext={viewContext} />);
      expect(screen.getByText("No developments found")).toBeInTheDocument();
      expect(
        screen.getByText(/This brief didn't find any relevant developments/i)
      ).toBeInTheDocument();
    });

    it("shows anonymous message about exploring more briefs", () => {
      render(<DigestEmptyState viewContext={viewContext} />);
      expect(
        screen.getByText(/Explore more intelligence briefs to find topics relevant to your business/i)
      ).toBeInTheDocument();
    });

    it("does not show authenticated message", () => {
      render(<DigestEmptyState viewContext={viewContext} />);
      expect(
        screen.queryByText(/Your tracker will check again on its next scheduled run/i)
      ).not.toBeInTheDocument();
    });

    it("shows Explore More Briefs button", () => {
      render(<DigestEmptyState viewContext={viewContext} />);
      const button = screen.getByText("Explore More Briefs");
      expect(button).toBeInTheDocument();
      expect(button.closest("a")).toHaveAttribute("href", "/explore");
    });

    it("does not show Back to Trackers button", () => {
      render(<DigestEmptyState viewContext={viewContext} />);
      expect(screen.queryByText("Back to Trackers")).not.toBeInTheDocument();
    });
  });

  describe("Common elements", () => {
    it("shows reasons why no developments were found", () => {
      render(<DigestEmptyState viewContext={{ mode: "authenticated", onBack: jest.fn() }} />);
      expect(screen.getByText(/The topic had no significant news/i)).toBeInTheDocument();
      expect(screen.getByText(/Sources haven't published new content/i)).toBeInTheDocument();
    });
  });
});
