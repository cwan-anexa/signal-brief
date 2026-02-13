/**
 * ExploreHeader Component Tests
 * @jest-environment jsdom
 */

import { render, screen, fireEvent } from "@testing-library/react";
import { ExploreHeader } from "../ExploreHeader";

describe("ExploreHeader", () => {
  const defaultProps = {
    searchQuery: "",
    onSearchChange: jest.fn(),
    isAuthenticated: false,
  };

  it("renders title and subtitle", () => {
    render(<ExploreHeader {...defaultProps} />);

    expect(
      screen.getByText("Explore Intelligence Briefs")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Curated trackers built by our research team/)
    ).toBeInTheDocument();
  });

  it("renders search input and fires onSearchChange", () => {
    const onSearchChange = jest.fn();
    render(
      <ExploreHeader {...defaultProps} onSearchChange={onSearchChange} />
    );

    const input = screen.getByTestId("explore-search-input");
    fireEvent.change(input, { target: { value: "AI" } });
    expect(onSearchChange).toHaveBeenCalledWith("AI");
  });

  it("shows anon banner when not authenticated", () => {
    render(<ExploreHeader {...defaultProps} isAuthenticated={false} />);

    expect(screen.getByTestId("explore-anon-banner")).toBeInTheDocument();
    expect(screen.getByText("Create Account")).toBeInTheDocument();
  });

  it("hides anon banner when authenticated", () => {
    render(<ExploreHeader {...defaultProps} isAuthenticated={true} />);

    expect(
      screen.queryByTestId("explore-anon-banner")
    ).not.toBeInTheDocument();
  });

  it("Create Account links to /signup?next=/explore", () => {
    render(<ExploreHeader {...defaultProps} isAuthenticated={false} />);

    const link = screen.getByText("Create Account").closest("a");
    expect(link).toHaveAttribute("href", "/signup?next=/explore");
  });
});
