/**
 * AnonymousOverlay Component Tests
 * Tests for the Intelligence Assist anonymous user overlay component
 *
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AnonymousOverlay } from "../AnonymousOverlay";

describe("AnonymousOverlay", () => {
  const mockOnSignUp = jest.fn();

  beforeEach(() => {
    mockOnSignUp.mockClear();
  });

  it("renders sign-up prompt", () => {
    render(<AnonymousOverlay onSignUp={mockOnSignUp} />);

    expect(
      screen.getByText("Sign up to get Intelligence Assist")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Get deeper analysis, quantified impacts/)
    ).toBeInTheDocument();
  });

  it("renders sign-up button", () => {
    render(<AnonymousOverlay onSignUp={mockOnSignUp} />);

    expect(screen.getByText("Sign Up Free")).toBeInTheDocument();
  });

  it("calls onSignUp when button is clicked", async () => {
    const user = userEvent.setup();

    render(<AnonymousOverlay onSignUp={mockOnSignUp} />);

    await user.click(screen.getByText("Sign Up Free"));
    expect(mockOnSignUp).toHaveBeenCalledTimes(1);
  });

  it("has correct data-testid", () => {
    render(<AnonymousOverlay onSignUp={mockOnSignUp} />);

    expect(
      screen.getByTestId("intelligence-anonymous-overlay")
    ).toBeInTheDocument();
  });
});
