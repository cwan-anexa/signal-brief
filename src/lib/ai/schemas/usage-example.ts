/**
 * Usage Example: How to Apply BRIEF_STRUCTURED_OUTPUT_SCHEMA
 *
 * This demonstrates the complete flow of using the JSON Schema with OpenAI's API
 * and validating the response with Zod.
 */

import OpenAI from "openai";
import { BriefDeliveryResponseSchema } from "@/contracts/digest";
import { BRIEF_STRUCTURED_OUTPUT_SCHEMA } from "./brief";

/**
 * Example: Generate a digest using structured outputs
 */
export async function generateDigestWithStructuredOutput(
  topics: string[],
  geographicFocus: string,
  timeframe: "today" | "24h" | "7d",
) {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  // Step 1: Make API call with structured output schema
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-2024-08-06", // Must use a model that supports structured outputs
    messages: [
      {
        role: "system",
        content: `You are a news aggregator that generates concise, factual news digests.

Generate a digest for topics: ${topics.join(", ")}
Geographic Focus: ${geographicFocus}
Timeframe: ${timeframe}

Requirements:
- Include 3-5 relevant stories
- Each story needs 2-3 summary bullets (what happened)
- Each story needs 1-2 "why it matters" bullets (significance)
- Include real, valid source URLs
- Use current date: ${new Date().toISOString()}`,
      },
    ],

    // THIS IS WHERE THE SCHEMA IS APPLIED
    response_format: {
      type: "json_schema",
      json_schema: BRIEF_STRUCTURED_OUTPUT_SCHEMA,
    },
  });

  // Step 2: Extract the raw JSON string from the response
  const rawContent = completion.choices[0].message.content;

  if (!rawContent) {
    throw new Error("No content in OpenAI response");
  }

  // Step 3: Parse the JSON
  const parsedOutput = JSON.parse(rawContent);

  // Step 4: Validate with Zod (runtime safety)
  // This ensures the model actually followed the schema
  const validatedDigest = BriefDeliveryResponseSchema.parse(parsedOutput);

  return validatedDigest;
}

/**
 * What happens under the hood:
 *
 * 1. OpenAI receives your schema in the `response_format` parameter
 *
 * 2. The model is CONSTRAINED to generate JSON that matches the schema exactly
 *    - It can only include fields defined in the schema
 *    - It must respect type constraints (string, array, object)
 *    - It must include all required fields
 *    - It cannot add extra fields (because of strict mode)
 *
 * 3. The response comes back as a JSON string in completion.choices[0].message.content
 *
 * 4. You parse it and validate with Zod for type safety
 */

/**
 * Example: Error handling with validation
 */
export async function generateDigestWithErrorHandling(
  topics: string[],
  geographicFocus: string,
  timeframe: "today" | "24h" | "7d",
) {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-2024-08-06",
      messages: [
        {
          role: "system",
          content: `Generate a news digest for ${topics.join(", ")}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: BRIEF_STRUCTURED_OUTPUT_SCHEMA,
      },
    });

    const rawContent = completion.choices[0].message.content;
    if (!rawContent) {
      throw new Error("Empty response from OpenAI");
    }

    const parsedOutput = JSON.parse(rawContent);

    // Validate with Zod
    const validatedDigest = BriefDeliveryResponseSchema.parse(parsedOutput);

    return {
      success: true as const,
      data: validatedDigest,
    };
  } catch (error) {
    // Handle validation errors
    if (error instanceof Error && error.name === "ZodError") {
      console.error("Schema mismatch - model output doesn't match contract:");
      console.error(error);

      return {
        success: false as const,
        error: "SCHEMA_MISMATCH",
        message: "Model output failed validation",
      };
    }

    // Handle OpenAI API errors
    console.error("OpenAI API error:", error);
    return {
      success: false as const,
      error: "UPSTREAM_ERROR",
      message: "Failed to generate digest",
    };
  }
}

/**
 * Key Benefits of Structured Outputs:
 *
 * 1. **Reliability**: Model MUST follow the schema (no more "oops, it returned markdown")
 * 2. **Type Safety**: Zod validation gives you 100% confidence in the shape
 * 3. **No Parsing Logic**: You get valid JSON, no regex/string manipulation
 * 4. **Better Prompts**: You can focus on content, not format instructions
 * 5. **Debugging**: If validation fails, you know the schema/contract is misaligned
 */

/**
 * What the response_format parameter does:
 *
 * WITHOUT structured outputs:
 * ```typescript
 * // Model might return:
 * // "Here's your digest:\n\n**Story 1**\nTitle: ..." ❌ Not JSON
 * // { "stories": [...], "extra_field": "oops" } ❌ Has extra fields
 * // { "stories": [] } ❌ Missing required fields
 * ```
 *
 * WITH structured outputs:
 * ```typescript
 * response_format: {
 *   type: "json_schema",
 *   json_schema: BRIEF_STRUCTURED_OUTPUT_SCHEMA
 * }
 * // Model MUST return valid JSON matching the schema
 * // { "id": "...", "stories": [...], ... } ✅ Always valid
 * ```
 */
