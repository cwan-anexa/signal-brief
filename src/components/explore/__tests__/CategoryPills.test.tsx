/**
 * CategoryPills Component Tests
 * @jest-environment jsdom
 */

import { render, screen, fireEvent } from "@testing-library/react";
import { CategoryPills } from "../CategoryPills";

describe("CategoryPills", () => {
  const categories = ["Technology", "Market Intelligence", "Science"];
  const defaultProps = {
    categories,
    activeCategory: "All",
    onCategoryChange: jest.fn(),
  };

  it("renders All pill plus all categories", () => {
    render(<CategoryPills {...defaultProps} />);

    expect(screen.getByTestId("category-pill-all")).toBeInTheDocument();
    expect(
      screen.getByTestId("category-pill-technology")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("category-pill-market-intelligence")
    ).toBeInTheDocument();
    expect(screen.getByTestId("category-pill-science")).toBeInTheDocument();
  });

  it("clicking a pill calls onCategoryChange", () => {
    const onCategoryChange = jest.fn();
    render(
      <CategoryPills {...defaultProps} onCategoryChange={onCategoryChange} />
    );

    fireEvent.click(screen.getByTestId("category-pill-technology"));
    expect(onCategoryChange).toHaveBeenCalledWith("Technology");
  });

  it("clicking All pill calls onCategoryChange with 'All'", () => {
    const onCategoryChange = jest.fn();
    render(
      <CategoryPills
        {...defaultProps}
        activeCategory="Technology"
        onCategoryChange={onCategoryChange}
      />
    );

    fireEvent.click(screen.getByTestId("category-pill-all"));
    expect(onCategoryChange).toHaveBeenCalledWith("All");
  });
});
