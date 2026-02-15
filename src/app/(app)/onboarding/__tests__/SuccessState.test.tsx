/**
 * SuccessState Component Tests
 * Tests for the watch creation success state with inline rename
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SuccessState, type SuccessStateProps } from "../SuccessState";

describe("SuccessState", () => {
  const mockOnRename = jest.fn(() => Promise.resolve());
  const mockOnGoToWatches = jest.fn();

  const defaultProps: SuccessStateProps = {
    watchId: "watch_123",
    title: "US Bank AI Advisory Disruption",
    watchFor: "AI-powered advisory disruption in wealth management",
    onRename: mockOnRename as () => Promise<void>,
    onGoToWatches: mockOnGoToWatches,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("has data-testid='success-state'", () => {
    render(<SuccessState {...defaultProps} />);

    expect(screen.getByTestId("success-state")).toBeInTheDocument();
  });

  it("displays watch title", () => {
    render(<SuccessState {...defaultProps} />);

    expect(screen.getByTestId("success-title")).toBeInTheDocument();
    expect(screen.getByTestId("success-title")).toHaveTextContent(
      "US Bank AI Advisory Disruption"
    );
  });

  it("displays watchFor in recipe block", () => {
    render(<SuccessState {...defaultProps} />);

    expect(
      screen.getByText("AI-powered advisory disruption in wealth management")
    ).toBeInTheDocument();
  });

  it("shows free brief message", () => {
    render(<SuccessState {...defaultProps} />);

    expect(
      screen.getByText(/your first brief is on us/i)
    ).toBeInTheDocument();
  });

  it("has data-testid='go-to-watches-button'", () => {
    render(<SuccessState {...defaultProps} />);

    expect(screen.getByTestId("go-to-watches-button")).toBeInTheDocument();
  });

  it('"Go to My Watches" button calls onGoToWatches', () => {
    render(<SuccessState {...defaultProps} />);

    const button = screen.getByTestId("go-to-watches-button");
    fireEvent.click(button);

    expect(mockOnGoToWatches).toHaveBeenCalledTimes(1);
  });

  it("Rename button toggles to input mode", async () => {
    const user = userEvent.setup();
    render(<SuccessState {...defaultProps} />);

    const renameButton = screen.getByTestId("rename-button");
    await user.click(renameButton);

    await waitFor(() => {
      expect(screen.getByTestId("title-input")).toBeInTheDocument();
    });
  });

  it("Save rename calls onRename with new title", async () => {
    const user = userEvent.setup();
    render(<SuccessState {...defaultProps} />);

    // Click rename
    const renameButton = screen.getByTestId("rename-button");
    await user.click(renameButton);

    // Edit title
    const titleInput = screen.getByTestId("title-input");
    await user.clear(titleInput);
    await user.type(titleInput, "New Watch Title");

    // Click save (Check icon)
    const saveButton = screen.getByLabelText(/save/i);
    await user.click(saveButton);

    await waitFor(() => {
      expect(mockOnRename).toHaveBeenCalledWith("New Watch Title");
    });
  });

  it("Cancel reverts to display mode", async () => {
    const user = userEvent.setup();
    render(<SuccessState {...defaultProps} />);

    // Click rename
    const renameButton = screen.getByTestId("rename-button");
    await user.click(renameButton);

    // Edit title
    const titleInput = screen.getByTestId("title-input");
    await user.clear(titleInput);
    await user.type(titleInput, "Modified Title");

    // Click cancel (X icon)
    const cancelButton = screen.getByLabelText(/cancel/i);
    await user.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByTestId("title-input")).not.toBeInTheDocument();
      expect(screen.getByTestId("success-title")).toHaveTextContent(
        "US Bank AI Advisory Disruption"
      );
    });

    // onRename should not have been called
    expect(mockOnRename).not.toHaveBeenCalled();
  });

  it("Enter key saves the new title", async () => {
    const user = userEvent.setup();
    render(<SuccessState {...defaultProps} />);

    // Click rename
    const renameButton = screen.getByTestId("rename-button");
    await user.click(renameButton);

    // Edit title and press Enter
    const titleInput = screen.getByTestId("title-input");
    await user.clear(titleInput);
    await user.type(titleInput, "New Title{Enter}");

    await waitFor(() => {
      expect(mockOnRename).toHaveBeenCalledWith("New Title");
    });
  });

  it("Escape key cancels editing", async () => {
    const user = userEvent.setup();
    render(<SuccessState {...defaultProps} />);

    // Click rename
    const renameButton = screen.getByTestId("rename-button");
    await user.click(renameButton);

    // Edit title and press Escape
    const titleInput = screen.getByTestId("title-input");
    await user.clear(titleInput);
    await user.type(titleInput, "Modified{Escape}");

    await waitFor(() => {
      expect(screen.queryByTestId("title-input")).not.toBeInTheDocument();
    });

    expect(mockOnRename).not.toHaveBeenCalled();
  });

  it("disables input and buttons while saving", async () => {
    const user = userEvent.setup();
    const slowOnRename = jest.fn(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    render(<SuccessState {...defaultProps} onRename={slowOnRename as () => Promise<void>} />);

    // Click rename
    const renameButton = screen.getByTestId("rename-button");
    await user.click(renameButton);

    // Edit and save
    const titleInput = screen.getByTestId("title-input");
    await user.clear(titleInput);
    await user.type(titleInput, "New Title");

    const saveButton = screen.getByLabelText(/save/i);
    await user.click(saveButton);

    // Input should be disabled
    expect(titleInput).toBeDisabled();
    expect(saveButton).toBeDisabled();
  });

  it("does not call onRename if title is unchanged", async () => {
    const user = userEvent.setup();
    render(<SuccessState {...defaultProps} />);

    // Click rename
    const renameButton = screen.getByTestId("rename-button");
    await user.click(renameButton);

    // Don't change the title, just click save
    const saveButton = screen.getByLabelText(/save/i);
    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.queryByTestId("title-input")).not.toBeInTheDocument();
    });

    expect(mockOnRename).not.toHaveBeenCalled();
  });

  it("does not call onRename if new title is empty", async () => {
    const user = userEvent.setup();
    render(<SuccessState {...defaultProps} />);

    // Click rename
    const renameButton = screen.getByTestId("rename-button");
    await user.click(renameButton);

    // Clear title
    const titleInput = screen.getByTestId("title-input");
    await user.clear(titleInput);

    const saveButton = screen.getByLabelText(/save/i);
    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.queryByTestId("title-input")).not.toBeInTheDocument();
    });

    expect(mockOnRename).not.toHaveBeenCalled();
  });

  it("handles rename error gracefully", async () => {
    const user = userEvent.setup();
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();

    const failingOnRename = jest.fn(() => Promise.reject(new Error("API error")));

    render(<SuccessState {...defaultProps} onRename={failingOnRename as () => Promise<void>} />);

    // Click rename
    const renameButton = screen.getByTestId("rename-button");
    await user.click(renameButton);

    // Edit and save
    const titleInput = screen.getByTestId("title-input");
    await user.clear(titleInput);
    await user.type(titleInput, "New Title");

    const saveButton = screen.getByLabelText(/save/i);
    await user.click(saveButton);

    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Failed to rename watch:",
        expect.any(Error)
      );
    });

    // Should revert input value to original title (stays in editing mode)
    await waitFor(() => {
      const inputAfterError = screen.getByTestId("title-input");
      expect(inputAfterError).toHaveValue("US Bank AI Advisory Disruption");
    });

    consoleErrorSpy.mockRestore();
  });

  it("displays success indicator", () => {
    render(<SuccessState {...defaultProps} />);

    expect(screen.getByText(/watch created/i)).toBeInTheDocument();
  });

  it("displays generate prompt message", () => {
    render(<SuccessState {...defaultProps} />);

    expect(
      screen.getByText(/generate it now from your dashboard/i)
    ).toBeInTheDocument();
  });
});
