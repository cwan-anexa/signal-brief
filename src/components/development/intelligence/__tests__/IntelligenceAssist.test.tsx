/**
 * IntelligenceAssist Component Tests
 * Integration tests for the main Intelligence Assist container component
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { IntelligenceAssist } from "../IntelligenceAssist";
import type { IntelligenceResponse, FollowUp } from "../types";
import type { IntelligenceAssistResult } from "@/app/actions/intelligence-assist-actions";

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
}));

// Mock server action
jest.mock("@/app/actions/intelligence-assist-actions", () => ({
  generateIntelligentResponse: jest.fn(),
}));

import { generateIntelligentResponse } from "@/app/actions/intelligence-assist-actions";

describe("IntelligenceAssist", () => {
  const mockPush = jest.fn();
  const mockGenerateIntelligentResponse = generateIntelligentResponse as jest.MockedFunction<
    typeof generateIntelligentResponse
  >;

  const defaultProps = {
    developmentId: "dev-123",
    digestId: "digest-456",
    isCuratedTracker: true,
    isAuthenticated: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    });
  });

  it("renders all initial components", () => {
    render(<IntelligenceAssist {...defaultProps} />);

    expect(screen.getByText("Intelligence Assist")).toBeInTheDocument();
    expect(
      screen.getByText("Get deeper analysis on this development.")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("intelligence-prompt-buttons")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("intelligence-freeform-toggle")
    ).toBeInTheDocument();
  });

  it("shows anonymous overlay when not authenticated and prompt is clicked", async () => {
    const user = userEvent.setup();

    render(<IntelligenceAssist {...defaultProps} isAuthenticated={false} />);

    await user.click(screen.getByText("What are we missing?"));

    expect(
      screen.getByTestId("intelligence-anonymous-overlay")
    ).toBeInTheDocument();
  });

  it("redirects to sign-up when overlay sign-up button is clicked", async () => {
    const user = userEvent.setup();

    render(<IntelligenceAssist {...defaultProps} isAuthenticated={false} />);

    await user.click(screen.getByText("What are we missing?"));
    await user.click(screen.getByText("Sign Up Free"));

    expect(mockPush).toHaveBeenCalledWith("/sign-up");
  });

  it("calls server action when authenticated user clicks prompt", async () => {
    const user = userEvent.setup();
    const mockResult: IntelligenceAssistResult = {
      success: true,
      data: {
        analysis: "Test analysis",
        bottomLine: "Test bottom line",
        creditsUsed: 1,
        creditsRemaining: 99,
      },
      requestId: "test-request-id",
    };

    mockGenerateIntelligentResponse.mockResolvedValueOnce(mockResult);

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    await waitFor(() => {
      expect(mockGenerateIntelligentResponse).toHaveBeenCalledWith({
        developmentId: "dev-123",
        digestId: "digest-456",
        promptKey: "What are we missing?",
        query: "What are we missing?",
        tier: "instant",
        conversationHistory: undefined,
      });
    });
  });

  it("displays loading state during server action call", async () => {
    const user = userEvent.setup();

    mockGenerateIntelligentResponse.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(
            () =>
              resolve({
                success: true,
                data: {
                  analysis: "Test",
                  bottomLine: "Test",
                  creditsUsed: 1,
                  creditsRemaining: 99,
                },
                requestId: "test-request-id",
              }),
            100
          );
        })
    );

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    expect(screen.getByText("Analyzing...")).toBeInTheDocument();
  });

  it("displays response after successful server action call", async () => {
    const user = userEvent.setup();
    const mockResult: IntelligenceAssistResult = {
      success: true,
      data: {
        analysis: "Detailed analysis content",
        implications: ["First implication", "Second implication"],
        bottomLine: "Key takeaway",
        creditsUsed: 1,
        creditsRemaining: 99,
      },
      requestId: "test-request-id",
    };

    mockGenerateIntelligentResponse.mockResolvedValueOnce(mockResult);

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    await waitFor(() => {
      expect(screen.getByText("Detailed analysis content")).toBeInTheDocument();
      expect(screen.getByText("First implication")).toBeInTheDocument();
      expect(screen.getByText("Second implication")).toBeInTheDocument();
      expect(screen.getByText("Key takeaway")).toBeInTheDocument();
    });
  });

  it("displays error message when server action fails", async () => {
    const user = userEvent.setup();

    const mockResult: IntelligenceAssistResult = {
      success: false,
      error: "Failed to generate response",
      code: "INTERNAL_ERROR",
      requestId: "test-request-id",
    };

    mockGenerateIntelligentResponse.mockResolvedValueOnce(mockResult);

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    await waitFor(() => {
      expect(screen.getByText(/Error:/)).toBeInTheDocument();
    });
  });

  it("handles deepen flow correctly", async () => {
    const user = userEvent.setup();
    const instantResult: IntelligenceAssistResult = {
      success: true,
      data: {
        analysis: "Instant analysis",
        bottomLine: "Instant bottom line",
        creditsUsed: 1,
        creditsRemaining: 99,
      },
      requestId: "test-request-id-1",
    };

    const deepResult: IntelligenceAssistResult = {
      success: true,
      data: {
        analysis: "Deep analysis",
        bottomLine: "Deep bottom line",
        webSources: [
          {
            url: "https://example.com/article",
            title: "Test Article",
            publisher: "Test Publisher",
          },
        ],
        creditsUsed: 10,
        creditsRemaining: 89,
      },
      requestId: "test-request-id-2",
    };

    // First call returns instant response
    mockGenerateIntelligentResponse.mockResolvedValueOnce(instantResult);

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    await waitFor(() => {
      expect(screen.getByText("Instant analysis")).toBeInTheDocument();
    });

    // Second call returns deep response
    mockGenerateIntelligentResponse.mockResolvedValueOnce(deepResult);

    await user.click(screen.getByText(/Deepen with web research/));

    await waitFor(() => {
      expect(screen.getByText("Deep analysis")).toBeInTheDocument();
      expect(screen.getByText("WEB SOURCES")).toBeInTheDocument();
      // Instant response should be replaced, not duplicated
      expect(screen.queryByText("Instant analysis")).not.toBeInTheDocument();
    });
  });

  it("displays follow-up buttons after response", async () => {
    const user = userEvent.setup();
    const mockResult: IntelligenceAssistResult = {
      success: true,
      data: {
        analysis: "Test analysis",
        bottomLine: "Test bottom line",
        followUps: [
          {
            question: "Follow-up question",
            contextAnswerable: true,
          },
        ],
        creditsUsed: 1,
        creditsRemaining: 99,
      },
      requestId: "test-request-id",
    };

    mockGenerateIntelligentResponse.mockResolvedValueOnce(mockResult);

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    await waitFor(() => {
      expect(
        screen.getByTestId("intelligence-followup-buttons")
      ).toBeInTheDocument();
      expect(screen.getByText("Follow-up question")).toBeInTheDocument();
    });
  });

  it("handles free-form query submission", async () => {
    const user = userEvent.setup();
    const mockResult: IntelligenceAssistResult = {
      success: true,
      data: {
        analysis: "Custom query analysis",
        bottomLine: "Custom bottom line",
        creditsUsed: 1,
        creditsRemaining: 99,
      },
      requestId: "test-request-id",
    };

    mockGenerateIntelligentResponse.mockResolvedValueOnce(mockResult);

    render(<IntelligenceAssist {...defaultProps} />);

    // Expand free-form input
    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    // Type and submit
    const input = screen.getByRole("textbox");
    await user.type(input, "Custom question");
    await user.click(screen.getByText("Analyze"));

    await waitFor(() => {
      expect(mockGenerateIntelligentResponse).toHaveBeenCalledWith({
        developmentId: "dev-123",
        digestId: "digest-456",
        promptKey: "Custom question",
        query: "Custom question",
        tier: "instant",
        conversationHistory: undefined,
      });
    });
  });

  it("limits visible responses to 5", async () => {
    const user = userEvent.setup();

    // Mock 6 successful responses
    for (let i = 0; i < 6; i++) {
      mockGenerateIntelligentResponse.mockResolvedValueOnce({
        success: true,
        data: {
          analysis: `Analysis ${i}`,
          bottomLine: `Bottom line ${i}`,
          creditsUsed: 1,
          creditsRemaining: 99 - i,
        },
        requestId: `test-request-id-${i}`,
      });
    }

    render(<IntelligenceAssist {...defaultProps} />);

    // Click prompt 6 times using getAllByText to handle duplicates
    for (let i = 0; i < 6; i++) {
      const buttons = screen.getAllByText("What are we missing?");
      // Click the first button element (not the text in response)
      await user.click(buttons[0]);
      await waitFor(() => {
        expect(screen.getByText(`Analysis ${i}`)).toBeInTheDocument();
      });
    }

    // Should only show the last 5 responses
    expect(screen.queryByText("Analysis 0")).not.toBeInTheDocument();
    expect(screen.getByText("Analysis 1")).toBeInTheDocument();
    expect(screen.getByText("Analysis 5")).toBeInTheDocument();
  });

  it("has correct data-testid", () => {
    render(<IntelligenceAssist {...defaultProps} />);

    expect(
      screen.getByTestId("intelligence-assist-section")
    ).toBeInTheDocument();
  });
});
