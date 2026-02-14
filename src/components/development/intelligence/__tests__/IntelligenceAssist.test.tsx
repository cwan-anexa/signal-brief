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

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
}));

// Mock fetch
global.fetch = jest.fn();

describe("IntelligenceAssist", () => {
  const mockPush = jest.fn();
  const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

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

  it("makes API call when authenticated user clicks prompt", async () => {
    const user = userEvent.setup();
    const mockResponse: IntelligenceResponse = {
      analysis: "Test analysis",
      bottomLine: "Test bottom line",
      creditsUsed: 1,
      creditsRemaining: 99,
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/development/dev-123/analyze",
        expect.objectContaining({
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query: "What are we missing?",
            tier: "instant",
            digestId: "digest-456",
          }),
        })
      );
    });
  });

  it("displays loading state during API call", async () => {
    const user = userEvent.setup();

    mockFetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(
            () =>
              resolve({
                ok: true,
                json: async () => ({
                  analysis: "Test",
                  bottomLine: "Test",
                  creditsUsed: 1,
                  creditsRemaining: 99,
                }),
              } as Response),
            100
          );
        })
    );

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    expect(screen.getByText("Analyzing...")).toBeInTheDocument();
  });

  it("displays response after successful API call", async () => {
    const user = userEvent.setup();
    const mockResponse: IntelligenceResponse = {
      analysis: "Detailed analysis content",
      implications: ["First implication", "Second implication"],
      bottomLine: "Key takeaway",
      creditsUsed: 1,
      creditsRemaining: 99,
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    await waitFor(() => {
      expect(screen.getByText("Detailed analysis content")).toBeInTheDocument();
      expect(screen.getByText("First implication")).toBeInTheDocument();
      expect(screen.getByText("Second implication")).toBeInTheDocument();
      expect(screen.getByText("Key takeaway")).toBeInTheDocument();
    });
  });

  it("displays error message when API call fails", async () => {
    const user = userEvent.setup();

    mockFetch.mockResolvedValueOnce({
      ok: false,
    } as Response);

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    await waitFor(() => {
      expect(screen.getByText(/Error:/)).toBeInTheDocument();
    });
  });

  it("handles deepen flow correctly", async () => {
    const user = userEvent.setup();
    const instantResponse: IntelligenceResponse = {
      analysis: "Instant analysis",
      bottomLine: "Instant bottom line",
      creditsUsed: 1,
      creditsRemaining: 99,
    };

    const deepResponse: IntelligenceResponse = {
      analysis: "Deep analysis",
      bottomLine: "Deep bottom line",
      webSources: [
        {
          publisher: "Test Publisher",
          title: "Test Article",
          url: "https://example.com/article",
        },
      ],
      creditsUsed: 10,
      creditsRemaining: 89,
    };

    // First call returns instant response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => instantResponse,
    } as Response);

    render(<IntelligenceAssist {...defaultProps} />);

    await user.click(screen.getByText("What are we missing?"));

    await waitFor(() => {
      expect(screen.getByText("Instant analysis")).toBeInTheDocument();
    });

    // Second call returns deep response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => deepResponse,
    } as Response);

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
    const mockResponse: IntelligenceResponse = {
      analysis: "Test analysis",
      bottomLine: "Test bottom line",
      followUps: [
        {
          label: "Follow-up question",
          promptKey: "followup",
          contextAnswerable: true,
        },
      ],
      creditsUsed: 1,
      creditsRemaining: 99,
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    } as Response);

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
    const mockResponse: IntelligenceResponse = {
      analysis: "Custom query analysis",
      bottomLine: "Custom bottom line",
      creditsUsed: 1,
      creditsRemaining: 99,
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    render(<IntelligenceAssist {...defaultProps} />);

    // Expand free-form input
    await user.click(screen.getByTestId("intelligence-freeform-toggle"));

    // Type and submit
    const input = screen.getByRole("textbox");
    await user.type(input, "Custom question");
    await user.click(screen.getByText("Analyze"));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/development/dev-123/analyze",
        expect.objectContaining({
          body: JSON.stringify({
            query: "Custom question",
            tier: "instant",
            digestId: "digest-456",
          }),
        })
      );
    });
  });

  it("limits visible responses to 5", async () => {
    const user = userEvent.setup();

    // Mock 6 successful responses
    for (let i = 0; i < 6; i++) {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          analysis: `Analysis ${i}`,
          bottomLine: `Bottom line ${i}`,
          creditsUsed: 1,
          creditsRemaining: 99 - i,
        }),
      } as Response);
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
