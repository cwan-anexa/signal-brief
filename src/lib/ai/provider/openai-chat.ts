/**
 * OpenAI Chat Completions API Provider
 *
 * Encapsulates openai.chat.completions.create() for Intelligence Assist and
 * any other chat-based operations. No built-in retry — callers add if needed.
 *
 * Server-only: NEVER import in client code.
 */

import type { ChatCompletionTool } from "openai/resources/chat/completions";
import { openai } from "../client";
import { AiError, AiErrorCode, toAiError } from "../errors";

export interface ChatConfig {
  model: string;
  maxTokens: number;
  temperature?: number;
  tools?: ChatCompletionTool[];
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/**
 * Chat completion via OpenAI Chat Completions API.
 *
 * @param messages - Conversation messages
 * @param config - Model and token configuration
 * @returns Response content string and raw API response
 * @throws {AiError} On API error or null content
 */
export async function chatCompletion(
  messages: ChatMessage[],
  config: ChatConfig,
): Promise<{ content: string; raw: unknown }> {
  const { model, maxTokens, temperature, tools } = config;

  try {
    const completion = await openai.chat.completions.create({
      model,
      messages,
      max_tokens: maxTokens,
      ...(temperature !== undefined ? { temperature } : {}),
      ...(tools ? { tools } : {}),
    });

    const content = completion.choices[0]?.message?.content;

    if (content === null || content === undefined) {
      throw new AiError("Chat completion returned null content", {
        code: AiErrorCode.BAD_REQUEST,
        retryable: false,
      });
    }

    return { content, raw: completion };
  } catch (error) {
    if (error instanceof AiError) {
      throw error;
    }
    throw toAiError(error);
  }
}
