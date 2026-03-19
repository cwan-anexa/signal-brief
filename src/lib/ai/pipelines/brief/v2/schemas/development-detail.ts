import { z } from "zod";

export const DevelopmentDetailOutputSchema = z.object({
  developmentId: z.string().max(40),
  actionItems: z.array(z.string().max(180)).min(2).max(4),
  outlook: z.array(z.string().max(220)).min(1).max(3),
  suggestedFollowUps: z
    .array(
      z.object({
        label: z.string().max(160),
        promptKey: z.string().max(80),
        contextAnswerable: z.boolean(),
      }),
    )
    .min(2)
    .max(3),
  freeFormExample: z.string().max(160),
});

export type DevelopmentDetailOutput = z.infer<
  typeof DevelopmentDetailOutputSchema
>;
