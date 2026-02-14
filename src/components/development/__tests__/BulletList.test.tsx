/**
 * BulletList Component Tests
 * Tests for the bullet list component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { BulletList } from "../BulletList";

describe("BulletList", () => {
  const items = [
    "First item in the list",
    "Second item in the list",
    "Third item in the list",
  ];

  it("should render all items", () => {
    render(<BulletList items={items} />);

    items.forEach((item) => {
      expect(screen.getByText(item)).toBeInTheDocument();
    });
  });

  it("should render as ul element", () => {
    const { container } = render(<BulletList items={items} />);

    const ul = container.querySelector("ul");
    expect(ul).toBeInTheDocument();
  });

  it("should render correct number of li elements", () => {
    const { container } = render(<BulletList items={items} />);

    const listItems = container.querySelectorAll("li");
    expect(listItems).toHaveLength(3);
  });

  it("should apply correct styling", () => {
    const { container } = render(<BulletList items={items} />);

    const ul = container.querySelector("ul");
    expect(ul).toHaveClass("list-disc");
    expect(ul).toHaveClass("pl-5");
    expect(ul).toHaveClass("space-y-3");
    expect(ul).toHaveClass("text-sm");
    expect(ul).toHaveClass("leading-relaxed");
    expect(ul).toHaveClass("text-foreground");
  });

  it("should accept custom className", () => {
    const { container } = render(
      <BulletList items={items} className="custom-class" />
    );

    const ul = container.querySelector("ul");
    expect(ul).toHaveClass("custom-class");
  });

  it("should handle empty array", () => {
    const { container } = render(<BulletList items={[]} />);

    const ul = container.querySelector("ul");
    expect(ul).toBeInTheDocument();

    const listItems = container.querySelectorAll("li");
    expect(listItems).toHaveLength(0);
  });

  it("should handle single item", () => {
    render(<BulletList items={["Single item"]} />);

    expect(screen.getByText("Single item")).toBeInTheDocument();
  });

  it("should render items in correct order", () => {
    const { container } = render(<BulletList items={items} />);

    const listItems = container.querySelectorAll("li");
    expect(listItems[0]).toHaveTextContent("First item in the list");
    expect(listItems[1]).toHaveTextContent("Second item in the list");
    expect(listItems[2]).toHaveTextContent("Third item in the list");
  });
});
