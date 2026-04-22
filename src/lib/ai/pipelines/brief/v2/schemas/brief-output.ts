import { z } from "zod";
import { completeString } from "./_refinements";

export const BriefOutputSchemaV2 = z.object({
  executiveSummary: z.object({
    // Headline, not a paragraph — force a crisp single-sentence takeaway.
    bottomLine: completeString(60, 160),
    // 2–3 distinct-angle bullets, not a run-on sentence chopped by commas.
    whyItMatters: z.array(completeString(30, 140)).min(2).max(3),
    // One verb-led directive. Supporting steps belong in per-signal actionHint.
    actionNeeded: completeString(40, 180),
    whatToWatch: completeString(40, 180),
  }),
  developmentCards: z
    .array(
      z.object({
        developmentId: z.string().max(40),
        importanceTier: z.enum(["high", "medium", "low"]),
        significance: completeString(60, 360),
        actionHint: completeString(20, 200),
        fullSummary: z.array(completeString(30, 260)).min(3).max(4),
        whyItMatters: z.array(completeString(30, 260)).min(3).max(4),
      }),
    )
    .min(3)
    .max(7),
});

export type BriefOutputV2 = z.infer<typeof BriefOutputSchemaV2>;
