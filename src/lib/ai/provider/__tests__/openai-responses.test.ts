jest.mock("@/lib/ai/client", () => ({
  openai: {
    responses: {
      parse: jest.fn(),
    },
  },
}));

// Mock sleep to avoid actual delays in retry tests
jest.mock("../../errors", () => {
  const actual = jest.requireActual("../../errors");
  return {
    ...actual,
    sleep: jest.fn().mockResolvedValue(undefined),
  };
});

import { z } from "zod";
import { openai } from "@/lib/ai/client";
import { structuredOutput } from "../openai-responses";
import { AiError, AiErrorCode } from "../../errors";

const mockParse = jest.mocked(openai.responses.parse);

const testSchema = z.object({ result: z.string() });
const testMessages = [{ role: "user", content: "test message" }];
const defaultConfig = {
  model: "gpt-4o-mini",
  maxOutputTokens: 1000,
  maxAttempts: 1,
};

function makeResponse(outputParsed: unknown) {
  return { output_parsed: outputParsed };
}

describe("structuredOutput", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return parsed output from a successful call", async () => {
    const parsed = { result: "success" };
    mockParse.mockResolvedValueOnce(makeResponse(parsed) as never);
    const result = await structuredOutput(
      testMessages,
      defaultConfig,
      testSchema,
      "test",
    );
    expect(result.parsed).toEqual(parsed);
  });

  it("should return the raw response alongside parsed output", async () => {
    const raw = makeResponse({ result: "raw" });
    mockParse.mockResolvedValueOnce(raw as never);
    const result = await structuredOutput(
      testMessages,
      defaultConfig,
      testSchema,
      "test",
    );
    expect(result.raw).toBe(raw);
  });

  it("should throw AiError when output_parsed is null", async () => {
    mockParse.mockResolvedValueOnce(makeResponse(null) as never);
    await expect(
      structuredOutput(testMessages, defaultConfig, testSchema, "test"),
    ).rejects.toBeInstanceOf(AiError);
  });

  it("should throw AiError with UPSTREAM_5XX when output_parsed is null", async () => {
    mockParse.mockResolvedValueOnce(makeResponse(null) as never);
    const error = await structuredOutput(
      testMessages,
      defaultConfig,
      testSchema,
      "test",
    ).catch((e) => e);
    expect(error.code).toBe(AiErrorCode.UPSTREAM_5XX);
  });

  it("should retry on retryable errors (rate limit)", async () => {
    const rateLimitError = { status: 429, message: "Rate limit" };
    const parsed = { result: "success after retry" };
    mockParse
      .mockRejectedValueOnce(rateLimitError)
      .mockResolvedValueOnce(makeResponse(parsed) as never);

    const result = await structuredOutput(
      testMessages,
      { ...defaultConfig, maxAttempts: 2 },
      testSchema,
      "test",
    );
    expect(result.parsed).toEqual(parsed);
    expect(mockParse).toHaveBeenCalledTimes(2);
  });

  it("should not retry on non-retryable errors (auth error)", async () => {
    const authError = { status: 401, message: "Unauthorized" };
    mockParse.mockRejectedValueOnce(authError);

    await expect(
      structuredOutput(
        testMessages,
        { ...defaultConfig, maxAttempts: 3 },
        testSchema,
        "test",
      ),
    ).rejects.toMatchObject({ code: AiErrorCode.AUTH });

    expect(mockParse).toHaveBeenCalledTimes(1);
  });

  it("should not retry on 400 bad request errors", async () => {
    const badRequestError = { status: 400, message: "Bad Request" };
    mockParse.mockRejectedValueOnce(badRequestError);

    await expect(
      structuredOutput(
        testMessages,
        { ...defaultConfig, maxAttempts: 3 },
        testSchema,
        "test",
      ),
    ).rejects.toMatchObject({ code: AiErrorCode.BAD_REQUEST });

    expect(mockParse).toHaveBeenCalledTimes(1);
  });

  it("should respect maxAttempts configuration and exhaust retries", async () => {
    const rateLimitError = { status: 429, message: "Rate limit" };
    mockParse.mockRejectedValue(rateLimitError);

    await expect(
      structuredOutput(
        testMessages,
        { ...defaultConfig, maxAttempts: 2 },
        testSchema,
        "test",
      ),
    ).rejects.toBeInstanceOf(AiError);

    expect(mockParse).toHaveBeenCalledTimes(2);
  });

  it("should pass model and maxOutputTokens to the OpenAI API", async () => {
    mockParse.mockResolvedValueOnce(makeResponse({ result: "ok" }) as never);
    await structuredOutput(
      testMessages,
      { model: "gpt-4o", maxOutputTokens: 2000, maxAttempts: 1 },
      testSchema,
      "test",
    );
    expect(mockParse).toHaveBeenCalledWith(
      expect.objectContaining({ model: "gpt-4o", max_output_tokens: 2000 }),
    );
  });

  it("should pass tools to the OpenAI API when provided", async () => {
    mockParse.mockResolvedValueOnce(makeResponse({ result: "ok" }) as never);
    const tools = [{ type: "web_search" }];
    await structuredOutput(
      testMessages,
      { ...defaultConfig, tools: tools as never },
      testSchema,
      "test",
    );
    expect(mockParse).toHaveBeenCalledWith(expect.objectContaining({ tools }));
  });

  it("should pass include to the OpenAI API when provided", async () => {
    mockParse.mockResolvedValueOnce(makeResponse({ result: "ok" }) as never);
    const include = ["web_search_call.action.sources" as never];
    await structuredOutput(
      testMessages,
      { ...defaultConfig, include },
      testSchema,
      "test",
    );
    expect(mockParse).toHaveBeenCalledWith(
      expect.objectContaining({ include }),
    );
  });
});
