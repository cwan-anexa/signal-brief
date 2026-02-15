/**
 * AI Title Generation Tests
 * Tests for watch title generation with AI fallback
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { generateWatchTitle } from "../generate-title";

// Mock the OpenAI client
jest.mock("@/lib/ai/client", () => ({
  openai: {
    responses: {
      parse: jest.fn(),
    },
  },
}));

const { openai } = require("@/lib/ai/client");

describe("generateWatchTitle", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns generated title on success", async () => {
    const mockResponse = {
      output_parsed: {
        title: "US Wealth AI Advisory Disruption",
      },
    };

    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockResolvedValue(mockResponse);

    const result = await generateWatchTitle({
      watchFor: "AI-powered advisory disruption in wealth management",
      industry: "financial_services",
      geographicFocus: "us",
    });

    expect(result).toBe("US Wealth AI Advisory Disruption");
    expect(openai.responses.parse).toHaveBeenCalledTimes(1);
  });

  it("falls back to truncated watchFor (first 50 chars) on API error", async () => {
    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockRejectedValue(
      new Error("API error")
    );

    const longWatchFor =
      "This is a very long watch description that exceeds fifty characters and should be truncated";

    const result = await generateWatchTitle({
      watchFor: longWatchFor,
      industry: "technology",
      geographicFocus: "global",
    });

    expect(result).toBe(longWatchFor.slice(0, 50));
    expect(result.length).toBe(50);
  });

  it("falls back when response has no title", async () => {
    const mockResponse = {
      output_parsed: {},
    };

    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockResolvedValue(mockResponse);

    const watchFor = "Track AI developments in healthcare";

    const result = await generateWatchTitle({
      watchFor,
      industry: "healthcare",
      geographicFocus: "us",
    });

    expect(result).toBe(watchFor.slice(0, 50));
  });

  it("prompt includes industry and geographic focus when provided", async () => {
    const mockResponse = {
      output_parsed: {
        title: "EU Tech Policy Changes",
      },
    };

    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockResolvedValue(mockResponse);

    await generateWatchTitle({
      watchFor: "New AI regulations in Europe",
      industry: "technology",
      geographicFocus: "eu",
    });

    const callArgs = (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mock.calls[0][0];
    const prompt = callArgs.input[0].content[0].text;

    // The buildTitlePrompt function maps "technology" to "Tech"
    expect(prompt).toContain("Industry: Tech");
    expect(prompt).toContain("Geographic focus: EU");
  });

  it("prompt handles null industry/geographicFocus", async () => {
    const mockResponse = {
      output_parsed: {
        title: "Healthcare Supply Chain Risk",
      },
    };

    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockResolvedValue(mockResponse);

    await generateWatchTitle({
      watchFor: "Supply chain disruptions in healthcare",
      industry: null,
      geographicFocus: null,
    });

    const callArgs = (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mock.calls[0][0];
    const prompt = callArgs.input[0].content[0].text;

    // Should use defaults for null values
    expect(prompt).toContain("Industry: General");
    expect(prompt).toContain("Geographic focus: Global");
  });

  it("uses gpt-4o-mini model", async () => {
    const mockResponse = {
      output_parsed: {
        title: "Test Title",
      },
    };

    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockResolvedValue(mockResponse);

    await generateWatchTitle({
      watchFor: "Test watch description",
      industry: null,
      geographicFocus: null,
    });

    const callArgs = (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mock.calls[0][0];
    expect(callArgs.model).toBe("gpt-4o-mini");
  });

  it("sets max_output_tokens to 50", async () => {
    const mockResponse = {
      output_parsed: {
        title: "Test Title",
      },
    };

    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockResolvedValue(mockResponse);

    await generateWatchTitle({
      watchFor: "Test watch description",
      industry: null,
      geographicFocus: null,
    });

    const callArgs = (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mock.calls[0][0];
    expect(callArgs.max_output_tokens).toBe(50);
  });

  it("handles empty watchFor gracefully", async () => {
    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockRejectedValue(
      new Error("API error")
    );

    const result = await generateWatchTitle({
      watchFor: "",
      industry: null,
      geographicFocus: null,
    });

    expect(result).toBe("");
  });

  it("truncates exactly at 50 characters", async () => {
    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockRejectedValue(
      new Error("API error")
    );

    const watchFor = "A".repeat(100);

    const result = await generateWatchTitle({
      watchFor,
      industry: null,
      geographicFocus: null,
    });

    expect(result.length).toBe(50);
    expect(result).toBe("A".repeat(50));
  });

  it("logs error to console on failure", async () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();

    (openai.responses.parse as jest.MockedFunction<typeof openai.responses.parse>).mockRejectedValue(
      new Error("API error")
    );

    await generateWatchTitle({
      watchFor: "Test",
      industry: null,
      geographicFocus: null,
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Title generation failed, using fallback:",
      expect.any(Error)
    );

    consoleErrorSpy.mockRestore();
  });
});
