import { z } from "zod";
import { completeString } from "./_refinements";

export const DevelopmentDetailOutputSchema = z.object({
  developmentId: z.string().max(40),
  actionItems: z.array(completeString(20, 180)).min(2).max(4),
  outlook: z.array(completeString(20, 220)).min(1).max(3),
  suggestedFollowUps: z
    .array(
      z.object({
        label: completeString(10, 160),
        promptKey: z.string().max(80),
        contextAnswerable: z.boolean(),
      }),
    )
    .min(2)
    .max(3),
  freeFormExample: completeString(15, 160),
});

export type DevelopmentDetailOutput = z.infer<
  typeof DevelopmentDetailOutputSchema
>;
