/**
 * FreeFormInput Component Tests
 * Tests for the Intelligence Assist free-form input component
 *
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FreeFormInput } from "../FreeFormInput";

describe("FreeFormInput", () => {
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
  });

  it("renders collapsed state by default", () => {
    render(<FreeFormInput onSubmit={mockOnSubmit} />);

    expect(
      screen.getByTestId("intelligence-freeform-toggle")
    ).toBeInTheDocument();
    expect(screen.getByText("Ask something specific ›")).toBeInTheDocument();
    expect(
      screen.queryByTestId("intelligence-freeform-input")
    ).not.toBeInTheDocument();
  });

  it("expands when toggle is clicked", async () => {
    const user = userEvent.setup();

    render(<FreeFormInput onSubmit={mockOnSubmit} />);

    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    expect(screen.getByTestId("intelligence-freeform-input")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
    expect(screen.getByText("Analyze")).toBeInTheDocument();
  });

  it("uses custom placeholder when provided", async () => {
    const user = userEvent.setup();

    render(
      <FreeFormInput
        freeFormExample="Custom example question?"
        onSubmit={mockOnSubmit}
      />
    );

    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    expect(
      screen.getByPlaceholderText("Custom example question?")
    ).toBeInTheDocument();
  });

  it("calls onSubmit with trimmed query when analyze button is clicked", async () => {
    const user = userEvent.setup();

    render(<FreeFormInput onSubmit={mockOnSubmit} />);

    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    const input = screen.getByRole("textbox");
    await user.type(input, "  Test query  ");
    await user.click(screen.getByText("Analyze"));

    expect(mockOnSubmit).toHaveBeenCalledWith("Test query");
  });

  it("calls onSubmit when Enter key is pressed", async () => {
    const user = userEvent.setup();

    render(<FreeFormInput onSubmit={mockOnSubmit} />);

    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    const input = screen.getByRole("textbox");
    await user.type(input, "Test query{Enter}");

    expect(mockOnSubmit).toHaveBeenCalledWith("Test query");
  });

  it("clears input and collapses after submission", async () => {
    const user = userEvent.setup();

    render(<FreeFormInput onSubmit={mockOnSubmit} />);

    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    const input = screen.getByRole("textbox");
    await user.type(input, "Test query");
    await user.click(screen.getByText("Analyze"));

    expect(
      screen.queryByTestId("intelligence-freeform-input")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("intelligence-freeform-toggle")).toBeInTheDocument();
  });

  it("disables Analyze button when input is empty", async () => {
    const user = userEvent.setup();

    render(<FreeFormInput onSubmit={mockOnSubmit} />);

    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    const analyzeButton = screen.getByText("Analyze");
    expect(analyzeButton).toBeDisabled();

    const input = screen.getByRole("textbox");
    await user.type(input, "Test");

    expect(analyzeButton).not.toBeDisabled();
  });

  it("closes when X button is clicked", async () => {
    const user = userEvent.setup();

    render(<FreeFormInput onSubmit={mockOnSubmit} />);

    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    const input = screen.getByRole("textbox");
    await user.type(input, "Test query");

    const closeButton = screen.getByLabelText("Close");
    await user.click(closeButton);

    expect(
      screen.queryByTestId("intelligence-freeform-input")
    ).not.toBeInTheDocument();
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it("does not submit when query is whitespace only", async () => {
    const user = userEvent.setup();

    render(<FreeFormInput onSubmit={mockOnSubmit} />);

    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    const input = screen.getByRole("textbox");
    await user.type(input, "   ");

    const analyzeButton = screen.getByText("Analyze");
    expect(analyzeButton).toBeDisabled();
  });
});
