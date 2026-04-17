/**
 * DigestEmptyState Component Tests
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { BriefEmptyState } from "../BriefEmptyState";

describe("BriefEmptyState", () => {
  describe("Authenticated view", () => {
    const viewContext = { mode: "authenticated" as const, onBack: jest.fn() };

    it("renders heading and description", () => {
      render(<BriefEmptyState viewContext={viewContext} />);
      expect(screen.getByText("No signals found")).toBeInTheDocument();
      expect(
        screen.getByText(/This brief didn't find any relevant signals/i),
      ).toBeInTheDocument();
    });

    it("shows authenticated message about next scheduled run", () => {
      render(<BriefEmptyState viewContext={viewContext} />);
      expect(
        screen.getByText(
          /Your brief will check again on its next scheduled run/i,
        ),
      ).toBeInTheDocument();
    });

    it("shows Back to Briefs button", () => {
      render(<BriefEmptyState viewContext={viewContext} />);
      const button = screen.getByText("Back to Briefs");
      expect(button).toBeInTheDocument();
    });

    it("calls onBack when button is clicked", () => {
      const onBack = jest.fn();
      render(
        <BriefEmptyState viewContext={{ mode: "authenticated", onBack }} />,
      );
      const button = screen.getByText("Back to Briefs");
      button.click();
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });

  describe("Anonymous view", () => {
    const viewContext = { mode: "anonymous" as const };

    it("renders heading and description", () => {
      render(<BriefEmptyState viewContext={viewContext} />);
      expect(screen.getByText("No signals found")).toBeInTheDocument();
      expect(
        screen.getByText(/This brief didn't find any relevant signals/i),
      ).toBeInTheDocument();
    });

    it("shows anonymous message about exploring more briefs", () => {
      render(<BriefEmptyState viewContext={viewContext} />);
      expect(
        screen.getByText(
          /Explore more intelligence briefs to find topics relevant to your business/i,
        ),
      ).toBeInTheDocument();
    });

    it("does not show authenticated message", () => {
      render(<BriefEmptyState viewContext={viewContext} />);
      expect(
        screen.queryByText(
          /Your brief will check again on its next scheduled run/i,
        ),
      ).not.toBeInTheDocument();
    });

    it("shows Explore More Briefs button", () => {
      render(<BriefEmptyState viewContext={viewContext} />);
      const button = screen.getByText("Explore More Briefs");
      expect(button).toBeInTheDocument();
      expect(button.closest("a")).toHaveAttribute("href", "/explore");
    });

    it("does not show Back to Briefs button", () => {
      render(<BriefEmptyState viewContext={viewContext} />);
      expect(screen.queryByText("Back to Briefs")).not.toBeInTheDocument();
    });
  });

  describe("Common elements", () => {
    it("shows reasons why no developments were found", () => {
      render(
        <BriefEmptyState
          viewContext={{ mode: "authenticated", onBack: jest.fn() }}
        />,
      );
      expect(
        screen.getByText(/The topic had no significant developments/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Sources haven't published new content/i),
      ).toBeInTheDocument();
    });
  });
});
