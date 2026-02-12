/**
 * GenerateNowButton Component Tests
 * Tests for the manual digest generation button
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { GenerateNowButton } from "../GenerateNowButton";

// Mock Next.js router
const mockRefresh = jest.fn();
const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: mockRefresh,
    push: mockPush,
  }),
}));

describe("GenerateNowButton", () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    global.fetch = jest.fn() as jest.MockedFunction<typeof fetch>;
  });

  it("renders generate button with correct text", () => {
    render(
      <GenerateNowButton trackerId="test-123" availableCredits={50} />
    );

    const button = screen.getByRole("button", { name: /generate now/i });
    expect(button).toBeInTheDocument();
  });

  it("shows upgrade dialog when credits are insufficient", async () => {
    render(<GenerateNowButton trackerId="test-123" availableCredits={5} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("Not Enough Credits")).toBeInTheDocument();
    });

    expect(
      screen.getByText(/you need 8 Flex Credits/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/you only have 5 remaining/i)).toBeInTheDocument();
  });

  it("does not show dialog when credits are sufficient", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.queryByText("Not Enough Credits")).not.toBeInTheDocument();
    });
  });

  it("calls API with correct payload when generating", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/digest/generate-manual",
        expect.objectContaining({
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ tracker_id: "test-123" }),
        })
      );
    });
  });

  it("shows loading state while generating", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("Generating...")).toBeInTheDocument();
    });

    expect(button).toBeDisabled();
  });

  it("refreshes page on successful generation", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it("shows error message on API failure", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        message: "Digest generation failed",
      }),
    } as Response);

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("Digest generation failed")).toBeInTheDocument();
    });

    // Should have error role for accessibility
    const error = screen.getByRole("alert");
    expect(error).toHaveTextContent("Digest generation failed");
  });

  it("shows generic error message when API returns no message", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: false,
      json: async () => ({}),
    } as Response);

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(
        screen.getByText(/Failed to generate digest/i)
      ).toBeInTheDocument();
    });
  });

  it("handles network errors gracefully", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockRejectedValueOnce(
      new Error("Network error")
    );

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });
  });

  it("closes upgrade dialog when cancel is clicked", async () => {
    render(<GenerateNowButton trackerId="test-123" availableCredits={5} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("Not Enough Credits")).toBeInTheDocument();
    });

    const cancelButton = screen.getByRole("button", { name: /cancel/i });
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(
        screen.queryByText("Not Enough Credits")
      ).not.toBeInTheDocument();
    });
  });

  it("upgrade dialog has link to pricing page", async () => {
    render(<GenerateNowButton trackerId="test-123" availableCredits={5} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("Not Enough Credits")).toBeInTheDocument();
    });

    const pricingLink = screen.getByRole("link");
    expect(pricingLink).toHaveAttribute("href", "/pricing");
  });

  it("accepts custom className prop", () => {
    render(
      <GenerateNowButton
        trackerId="test-123"
        availableCredits={50}
        className="custom-class"
      />
    );

    const button = screen.getByRole("button", { name: /generate now/i });
    expect(button).toHaveClass("custom-class");
  });

  it("clears error when attempting new generation", async () => {
    // First attempt fails
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: "First error" }),
    } as Response);

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("First error")).toBeInTheDocument();
    });

    // Second attempt
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);

    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.queryByText("First error")).not.toBeInTheDocument();
    });
  });
});
