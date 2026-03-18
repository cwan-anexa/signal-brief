import { z } from "zod";

export const DigestOutputSchemaV2 = z.object({
  executiveSummary: z.object({
    bottomLine: z.string().max(320),
    whyItMatters: z.string().max(320),
    actionNeeded: z.string().max(240),
    whatToWatch: z.string().max(240),
  }),
  developmentCards: z
    .array(
      z.object({
        developmentId: z.string().max(40),
        importanceTier: z.enum(["high", "medium", "low"]),
        significance: z.string().max(360),
        actionHint: z.string().max(200),
        fullSummary: z.array(z.string().max(260)).min(3).max(5),
        whyItMatters: z.array(z.string().max(260)).min(3).max(5),
      }),
    )
    .min(3)
    .max(7),
});

export type DigestOutputV2 = z.infer<typeof DigestOutputSchemaV2>;
