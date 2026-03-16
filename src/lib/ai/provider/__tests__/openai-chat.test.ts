jest.mock("@/lib/ai/client", () => ({
  openai: {
    chat: {
      completions: {
        create: jest.fn(),
      },
    },
  },
}));

import { openai } from "@/lib/ai/client";
import { chatCompletion } from "../openai-chat";
import { AiError, AiErrorCode } from "../../errors";
import type { ChatMessage, ChatConfig } from "../openai-chat";

const mockCreate = jest.mocked(openai.chat.completions.create);

const defaultMessages: ChatMessage[] = [
  { role: "system", content: "You are a helpful assistant." },
  { role: "user", content: "Hello" },
];

const defaultConfig: ChatConfig = {
  model: "gpt-4o-mini",
  maxTokens: 1000,
  temperature: 0.7,
};

function makeCompletion(content: string | null) {
  return {
    choices: [{ message: { content } }],
  };
}

describe("chatCompletion", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return content string from a successful completion", async () => {
    mockCreate.mockResolvedValueOnce(makeCompletion("Hello there!") as never);
    const result = await chatCompletion(defaultMessages, defaultConfig);
    expect(result.content).toBe("Hello there!");
  });

  it("should return the raw API response alongside the content", async () => {
    const raw = makeCompletion("some response");
    mockCreate.mockResolvedValueOnce(raw as never);
    const result = await chatCompletion(defaultMessages, defaultConfig);
    expect(result.raw).toBe(raw);
  });

  it("should throw AiError with BAD_REQUEST when content is null", async () => {
    mockCreate.mockResolvedValueOnce(makeCompletion(null) as never);
    await expect(
      chatCompletion(defaultMessages, defaultConfig),
    ).rejects.toMatchObject({
      code: AiErrorCode.BAD_REQUEST,
      retryable: false,
    });
  });

  it("should throw AiError when content is undefined", async () => {
    mockCreate.mockResolvedValueOnce({ choices: [{ message: {} }] } as never);
    await expect(
      chatCompletion(defaultMessages, defaultConfig),
    ).rejects.toBeInstanceOf(AiError);
  });

  it("should pass model and maxTokens to the OpenAI API", async () => {
    mockCreate.mockResolvedValueOnce(makeCompletion("ok") as never);
    await chatCompletion(defaultMessages, { model: "gpt-4o", maxTokens: 512 });
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ model: "gpt-4o", max_tokens: 512 }),
    );
  });

  it("should pass temperature to the OpenAI API when provided", async () => {
    mockCreate.mockResolvedValueOnce(makeCompletion("ok") as never);
    await chatCompletion(defaultMessages, {
      ...defaultConfig,
      temperature: 0.3,
    });
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ temperature: 0.3 }),
    );
  });

  it("should not include temperature in the call when not provided", async () => {
    mockCreate.mockResolvedValueOnce(makeCompletion("ok") as never);
    const { temperature: _temp, ...configWithoutTemp } = defaultConfig;
    await chatCompletion(defaultMessages, configWithoutTemp);
    const callArg = mockCreate.mock.calls[0][0] as Record<string, unknown>;
    expect(callArg).not.toHaveProperty("temperature");
  });

  it("should pass tools to the OpenAI API when provided", async () => {
    mockCreate.mockResolvedValueOnce(makeCompletion("ok") as never);
    const tools = [
      {
        type: "function" as const,
        function: {
          name: "search",
          description: "Search the web",
          parameters: { type: "object", properties: {}, required: [] },
        },
      },
    ];
    await chatCompletion(defaultMessages, { ...defaultConfig, tools });
    expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ tools }));
  });

  it("should convert OpenAI errors to AiError via toAiError", async () => {
    const openAIError = { status: 429, message: "Rate limit exceeded" };
    mockCreate.mockRejectedValueOnce(openAIError);
    const error = await chatCompletion(defaultMessages, defaultConfig).catch(
      (e) => e,
    );
    expect(error).toBeInstanceOf(AiError);
    expect(error.code).toBe(AiErrorCode.RATE_LIMITED);
  });

  it("should convert 401 OpenAI errors to AUTH AiError", async () => {
    mockCreate.mockRejectedValueOnce({ status: 401, message: "Unauthorized" });
    const error = await chatCompletion(defaultMessages, defaultConfig).catch(
      (e) => e,
    );
    expect(error).toBeInstanceOf(AiError);
    expect(error.code).toBe(AiErrorCode.AUTH);
  });

  it("should re-throw AiError instances without wrapping", async () => {
    const originalError = new AiError("already classified", {
      code: AiErrorCode.TIMEOUT,
      retryable: true,
    });
    mockCreate.mockRejectedValueOnce(originalError);
    const error = await chatCompletion(defaultMessages, defaultConfig).catch(
      (e) => e,
    );
    expect(error).toBe(originalError);
  });
});
