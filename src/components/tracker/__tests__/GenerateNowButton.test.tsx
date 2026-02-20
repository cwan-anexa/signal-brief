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

// Mock Server Action
const mockGenerateDigestAction = jest.fn();

jest.mock("@/app/actions/digest-actions", () => ({
  generateDigestAction: (...args: any[]) => mockGenerateDigestAction(...args),
}));

describe("GenerateNowButton", () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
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
    mockGenerateDigestAction.mockResolvedValueOnce({
      success: true,
      data: { id: "digest_123", developments: [] },
      cache_hit: false,
      credits_deducted: 8,
      credits_remaining: 42,
      requestId: "req_123",
    });

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.queryByText("Not Enough Credits")).not.toBeInTheDocument();
    });
  });

  it("calls action with correct tracker ID when generating", async () => {
    mockGenerateDigestAction.mockResolvedValueOnce({
      success: true,
      data: { id: "digest_123", developments: [] },
      cache_hit: false,
      credits_deducted: 8,
      credits_remaining: 42,
      requestId: "req_123",
    });

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(mockGenerateDigestAction).toHaveBeenCalledWith("test-123");
    });
  });

  it("shows loading state while generating", async () => {
    mockGenerateDigestAction.mockImplementation(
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
    mockGenerateDigestAction.mockResolvedValueOnce({
      success: true,
      data: { id: "digest_123", developments: [] },
      cache_hit: false,
      credits_deducted: 8,
      credits_remaining: 42,
      requestId: "req_123",
    });

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it("shows error message on action failure", async () => {
    mockGenerateDigestAction.mockResolvedValueOnce({
      success: false,
      error: "Digest generation failed",
      code: "INTERNAL_ERROR",
      requestId: "req_123",
    });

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

  it("shows generic error message when action returns no error", async () => {
    mockGenerateDigestAction.mockResolvedValueOnce({
      success: false,
      error: null,
      code: "INTERNAL_ERROR",
      requestId: "req_123",
    });

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(
        screen.getByText(/Failed to generate digest/i)
      ).toBeInTheDocument();
    });
  });

  it("handles action errors gracefully", async () => {
    mockGenerateDigestAction.mockRejectedValueOnce(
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
    expect(pricingLink).toHaveAttribute("href", "/pricing?returnUrl=/trackers");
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

  // --- T2: digestStatus prop initialises isGenerating state ---

  it("shows Generating... on mount when digestStatus is processing", () => {
    render(
      <GenerateNowButton
        trackerId="test-123"
        availableCredits={50}
        digestStatus="processing"
      />
    );

    expect(screen.getByText("Generating...")).toBeInTheDocument();
  });

  it("shows Generating... on mount when digestStatus is pending", () => {
    render(
      <GenerateNowButton
        trackerId="test-123"
        availableCredits={50}
        digestStatus="pending"
      />
    );

    expect(screen.getByText("Generating...")).toBeInTheDocument();
  });

  it("shows normal generate state when digestStatus is null", () => {
    render(
      <GenerateNowButton
        trackerId="test-123"
        availableCredits={50}
        digestStatus={null}
      />
    );

    expect(screen.getByRole("button", { name: /generate now/i })).toBeInTheDocument();
    expect(screen.queryByText("Generating...")).not.toBeInTheDocument();
  });

  it("shows normal generate state when digestStatus is completed", () => {
    render(
      <GenerateNowButton
        trackerId="test-123"
        availableCredits={50}
        digestStatus="completed"
      />
    );

    expect(screen.getByRole("button", { name: /generate now/i })).toBeInTheDocument();
    expect(screen.queryByText("Generating...")).not.toBeInTheDocument();
  });

  it("keeps spinner and does not show error when action returns GENERATION_IN_PROGRESS", async () => {
    mockGenerateDigestAction.mockResolvedValueOnce({
      success: false,
      error: "A brief is already being generated for this watch",
      code: "GENERATION_IN_PROGRESS",
      requestId: "req_123",
    });

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("Generating...")).toBeInTheDocument();
    });

    // No error should be displayed
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("clears error when attempting new generation", async () => {
    // First attempt fails
    mockGenerateDigestAction.mockResolvedValueOnce({
      success: false,
      error: "First error",
      code: "INTERNAL_ERROR",
      requestId: "req_123",
    });

    render(<GenerateNowButton trackerId="test-123" availableCredits={50} />);

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("First error")).toBeInTheDocument();
    });

    // Second attempt
    mockGenerateDigestAction.mockResolvedValueOnce({
      success: true,
      data: { id: "digest_123", developments: [] },
      cache_hit: false,
      credits_deducted: 8,
      credits_remaining: 42,
      requestId: "req_123",
    });

    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.queryByText("First error")).not.toBeInTheDocument();
    });
  });

  it("calls onGenerateComplete callback when provided", async () => {
    const mockOnComplete = jest.fn();

    mockGenerateDigestAction.mockResolvedValueOnce({
      success: true,
      data: { id: "digest_123", developments: [] },
      cache_hit: false,
      credits_deducted: 8,
      credits_remaining: 42,
      requestId: "req_123",
    });

    render(
      <GenerateNowButton
        trackerId="test-123"
        availableCredits={50}
        onGenerateComplete={mockOnComplete}
      />
    );

    const button = screen.getByRole("button", { name: /generate now/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(mockOnComplete).toHaveBeenCalled();
    });

    // Should not call router.refresh when callback is provided
    expect(mockRefresh).not.toHaveBeenCalled();
  });
});
