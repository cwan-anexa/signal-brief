import { z } from "zod";
import { structuredOutput } from "../../provider/openai-responses";
import { buildSystemMessage, wrapUserContent } from "../security";
import type { TitlePipeline } from "../types";
import type { TitleGenerationInput } from "../../gateway-types";

const TitleOutputSchema = z.object({
  title: z
    .string()
    .describe(
      "3-6 word watch title. No articles (a/the). No verbs (track/monitor/watch). Format: [Geo?] [Industry?] [Core Topic] [Angle]",
    ),
});

export class TitlePipelineV1 implements TitlePipeline {
  async execute(input: TitleGenerationInput): Promise<string> {
    try {
      const systemPrompt = buildTitleSystemPrompt();
      const systemMessage = buildSystemMessage(systemPrompt);
      const userMessage = buildTitleUserMessage(input);

      const { parsed } = await structuredOutput(
        [
          { role: "system", content: systemMessage },
          {
            role: "user",
            content: [{ type: "input_text", text: userMessage }],
          },
        ],
        { model: "gpt-4o-mini", maxOutputTokens: 50 },
        TitleOutputSchema,
        "title",
      );

      if (!parsed?.title) throw new Error("No title");
      return parsed.title;
    } catch {
      // Graceful fallback — matches existing generate-title.ts behavior
      return input.watchFor.slice(0, 50);
    }
  }
}

// ---------------------------------------------------------------------------
// Prompt builders
// ---------------------------------------------------------------------------

function buildTitleSystemPrompt(): string {
  return `Generate a 3-6 word title for a business watch tracker.

Rules:
- No articles (a/the)
- No verbs (track/monitor/watch)
- Format: [Geo?] [Industry?] [Core Topic] [Angle]
- Professional tone, suitable for executives

Examples:
- "US Bank AI Advisory Disruption"
- "APAC Fintech Regulation Shifts"
- "Healthcare Supply Chain Risk"
- "EU Tech Policy Changes"`;
}

function buildTitleUserMessage(input: TitleGenerationInput): string {
  const sanitized = sanitizeInput(input.watchFor, 200);
  const geo = input.geographicFocus
    ? (geoMap[input.geographicFocus] ?? "")
    : "";
  const ind = input.industry ? (industryMap[input.industry] ?? "") : "General";

  const parts = [
    wrapUserContent("WATCH_DESCRIPTION", sanitized),
    `\nIndustry: ${ind}`,
    `\nGeographic focus: ${geo || "Global"}`,
  ];

  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Private helpers (preserved from generate-title.ts)
// ---------------------------------------------------------------------------

function sanitizeInput(input: string, maxLength = 200): string {
  return input
    .replace(/"/g, '\\"')
    .replace(/\n/g, " ")
    .replace(/\r/g, "")
    .substring(0, maxLength);
}

const geoMap: Record<string, string> = {
  us: "US",
  ca: "Canada",
  uk: "UK",
  eu: "EU",
  apac: "APAC",
  latam: "LATAM",
  mena: "MENA",
  global: "",
};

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
