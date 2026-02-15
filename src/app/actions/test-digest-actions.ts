"use server";

/**
 * Server Actions for Testing Digest Generation
 *
 * Development-only actions for testing different OpenAI models and configurations.
 * These actions bypass database persistence and allow direct testing of AI quality.
 */

import { generateDigestWithOptions } from "@/lib/ai/generate-digest";
import { z } from "zod";
import { randomUUID } from "crypto";

/**
 * Input schema for test digest generation
 */
const TestDigestInputSchema = z.object({
  trackerDescription: z.string().min(1, "Tracker description is required"),
  country: z.string().length(2, "Country must be 2-letter ISO code"),
  city: z.string().optional(),
  industry: z.string().optional(),
  role: z.string().optional(),
  companySize: z.string().optional(),
  model: z.string().min(1, "Model is required"),
  reasoningStrength: z.enum(["low", "medium", "high"]).optional(),
  timeframe: z.enum(["today", "24h", "7d"]),
  maxStories: z.number().int().min(1).max(10),
});

type TestDigestInput = z.infer<typeof TestDigestInputSchema>;

/**
 * Test digest generation with custom AI model and reasoning strength
 *
 * This is a development-only server action that allows testing different
 * OpenAI models and configurations without modifying production code.
 *
 * @param input - Test configuration including model and reasoning overrides
 * @returns Success response with digest data and metadata, or error response
 */
export async function testDigestGeneration(input: TestDigestInput): Promise<
  | {
      success: true;
      data: any; // DigestResponse
      duration: number;
      usage?: {
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
      };
    }
  | {
      success: false;
      error: string;
      details?: string;
    }
> {
  try {
    // Validate input
    const validationResult = TestDigestInputSchema.safeParse(input);
    if (!validationResult.success) {
      return {
        success: false,
        error: "Invalid input",
        details: validationResult.error.issues.map((e: any) => e.message).join(", "),
      };
    }

    const {
      trackerDescription,
      country,
      city,
      model,
      reasoningStrength,
      timeframe,
      maxStories,
    } = validationResult.data;

    // Generate request ID for tracing
    const requestId = `test_${randomUUID()}`;

    // Call generateDigestWithOptions
    const result = await generateDigestWithOptions({
      topics: [trackerDescription], // Convert description to topics array
      locale: {
        country: country.toUpperCase(),
        city,
      },
      timeframe,
      maxStories,
      requestId,
      model,
      reasoningStrength,
    });

    return {
      success: true,
      data: result.digest,
      duration: result.metadata.duration,
      usage: result.metadata.usage,
    };
  } catch (error) {
    console.error("Test digest generation failed:", error);

    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      details:
        error instanceof Error && "cause" in error
          ? String(error.cause)
          : undefined,
    };
  }
}
