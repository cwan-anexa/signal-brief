import { z } from "zod";

export const DigestOutputSchema = z.object({
  developments: z.array(
    z.object({
      id: z.string().describe("Unique development identifier (hash-based)"),
      title: z
        .string()
        .describe(
          "Development headline (60-80 chars, describes the event not an article)",
        ),
      bullets: z
        .array(z.string())
        .min(2)
        .max(4)
        .describe(
          "Preview bullets for feed card (2-4 bullets, max 15 words each)",
        ),
      fullSummary: z
        .array(z.string())
        .min(3)
        .max(6)
        .describe(
          "Full summary bullets for detail page (3-6 bullets, comprehensive)",
        ),
      whyItMatters: z
        .array(z.string())
        .min(3)
        .describe(
          "Why it matters bullets (3+ bullets, significance/implications)",
        ),
      sources: z
        .array(
          z.object({
            url: z.string().describe("Source URL"),
            title: z.string().nullable().describe("Article title (nullable)"),
            publisher: z
              .string()
              .nullable()
              .describe("Publisher name (nullable)"),
          }),
        )
        .min(1)
        .describe("All sources covering this development (1-5+ sources)"),
      sourceCount: z
        .number()
        .int()
        .min(1)
        .describe("Number of sources (must equal sources.length)"),
      publishedAt: z
        .string()
        .datetime()
        .nullable()
        .describe("Publication date (ISO 8601, nullable)"),
      imageUrl: z
        .string()
        .nullable()
        .describe("Development image URL (nullable)"),
      topics: z
        .array(z.string())
        .nullable()
        .describe("Associated topics (nullable)"),
      importance: z.enum(["high", "medium", "low"]).describe("Impact tier"),
      significance: z
        .string()
        .describe("1-2 sentence synthesis for card display"),
      actionHint: z.string().describe("1 sentence: what the reader should do"),
      actionItems: z
        .array(z.string())
        .max(4)
        .nullable()
        .describe("2-4 actionable items"),
      outlook: z
        .array(z.string())
        .max(3)
        .nullable()
        .describe("1-3 forward-looking signals"),
      suggestedFollowUps: z
        .array(
          z.object({
            label: z.string(),
            promptKey: z.string(),
            contextAnswerable: z.boolean(),
          }),
        )
        .max(3)
        .nullable()
        .describe("2-3 suggested follow-up questions"),
      freeFormExample: z
        .string()
        .nullable()
        .describe("Example question for free-form input"),
    }),
  ),
  summary: z
    .object({
      bottomLine: z.string().nullable().optional(),
      whyItMatters: z.string().nullable().optional(),
      actionNeeded: z.string().nullable().optional(),
      whatToWatch: z.string().nullable().optional(),
    })
    .nullable()
    .optional()
    .describe("Structured executive summary"),
});

export type DigestOutputType = z.infer<typeof DigestOutputSchema>;
