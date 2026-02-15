/**
 * AI Watch Title Generation
 *
 * Generates concise, professional watch titles using GPT-4o-mini.
 * Follows the pattern from generate-digest.ts with lightweight prompting.
 *
 * Key Design Principles:
 * 1. Lightweight: Uses gpt-4o-mini for cost efficiency
 * 2. Structured output: Zod schema validation via zodTextFormat
 * 3. Graceful fallback: Falls back to truncated watchFor on error
 * 4. Server-only: NEVER import in client code (contains API keys)
 *
 * @see /Users/tszfungwan/Repo/signal-brief/news-aggregator/src/lib/ai/generate-digest.ts
 */

import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import { openai } from "@/lib/ai/client";

/**
 * Zod schema for title generation output
 * Must be JSON-friendly for OpenAI structured outputs
 */
const TitleOutputSchema = z.object({
  title: z
    .string()
    .describe(
      "3-6 word watch title. No articles (a/the). No verbs (track/monitor/watch). Format: [Geo?] [Industry?] [Core Topic] [Angle]"
    ),
});

type TitleOutputType = z.infer<typeof TitleOutputSchema>;

/**
 * Generate a concise watch title using AI
 *
 * This function:
 * 1. Builds a prompt from watch parameters
 * 2. Calls OpenAI Responses API with gpt-4o-mini
 * 3. Enforces structured output using Zod schema
 * 4. Falls back to truncated watchFor on error
 *
 * @param params - Watch configuration parameters
 * @returns Generated title (3-6 words) or fallback
 *
 * @example
 * ```ts
 * const title = await generateWatchTitle({
 *   watchFor: "AI-powered advisory disruption in wealth management",
 *   industry: "financial_services",
 *   geographicFocus: "us",
 * });
 * // Returns: "US Wealth AI Advisory Disruption"
 * ```
 */
export async function generateWatchTitle(params: {
  watchFor: string;
  industry: string | null;
  geographicFocus: string | null;
}): Promise<string> {
  try {
    // Build prompt with watch context
    const prompt = buildTitlePrompt(params);

    // Call OpenAI Responses API with structured output
    const response = await openai.responses.parse({
      model: "gpt-4o-mini",
      max_output_tokens: 50, // Very short output - just a title
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: prompt,
            },
          ],
        },
      ],
      text: {
        format: zodTextFormat(TitleOutputSchema, "title"),
      },
    });

    // Extract and validate output
    const parsedOutput = response.output_parsed as TitleOutputType;

    if (!parsedOutput?.title) {
      throw new Error("No title in OpenAI response");
    }

    return parsedOutput.title;
  } catch (error) {
    // Graceful fallback to truncated watchFor
    console.error("Title generation failed, using fallback:", error);
    return params.watchFor.slice(0, 50);
  }
}

/**
 * Sanitize user input to prevent prompt injection
 * Escapes quotes, removes newlines, and limits length
 */
function sanitizeInput(input: string, maxLength: number = 200): string {
  return input
    .replace(/"/g, '\\"') // Escape double quotes
    .replace(/\n/g, ' ')  // Replace newlines with spaces
    .replace(/\r/g, '')   // Remove carriage returns
    .substring(0, maxLength); // Limit length
}

/**
 * Build title generation prompt from watch parameters
 * Provides context and examples for AI title generation
 */
function buildTitlePrompt(params: {
  watchFor: string;
  industry: string | null;
  geographicFocus: string | null;
}): string {
  const { watchFor, industry, geographicFocus } = params;

  // Sanitize user input to prevent prompt injection
  const sanitizedWatchFor = sanitizeInput(watchFor, 200);

  // Map geographic codes to readable names
  const geoMap: Record<string, string> = {
    us: "US",
    ca: "Canada",
    uk: "UK",
    eu: "EU",
    apac: "APAC",
    latam: "LATAM",
    mena: "MENA",
    global: "", // Omit for global
  };

  // Map industry codes to readable names
  const industryMap: Record<string, string> = {
    financial_services: "Fintech",
    healthcare: "Healthcare",
    technology: "Tech",
    retail: "Retail",
    manufacturing: "Manufacturing",
    energy: "Energy",
    real_estate: "Real Estate",
    professional_services: "Professional Services",
  };

  const geo = geographicFocus ? geoMap[geographicFocus] || "" : "";
  const ind = industry ? industryMap[industry] || "" : "General";

  return `Generate a 3-6 word title for a business watch tracker.

Rules:
- No articles (a/the)
- No verbs (track/monitor/watch)
- Format: [Geo?] [Industry?] [Core Topic] [Angle]
- Professional tone, suitable for executives

Watch description: "${sanitizedWatchFor}"
Industry: ${ind}
Geographic focus: ${geo || "Global"}

Examples:
- "US Bank AI Advisory Disruption"
- "APAC Fintech Regulation Shifts"
- "Healthcare Supply Chain Risk"
- "EU Tech Policy Changes"

Generate the title:`;
}
