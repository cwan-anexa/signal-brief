import { z } from "zod";

export const DevelopmentsCoreOutputSchema = z.object({
  developments: z
    .array(
      z.object({
        developmentId: z.string().max(40),
        headlineNeutral: z.string().max(120),
        previewBulletsNeutral: z.array(z.string().max(180)).min(2).max(4),
        evidenceFactIds: z.array(z.string()).min(4).max(20),
        sourceIds: z.array(z.string()).min(1).max(15),
        sourceCount: z.number().int().min(1),
      }),
    )
    .min(3)
    .max(7),
});

export type DevelopmentsCoreOutput = z.infer<
  typeof DevelopmentsCoreOutputSchema
>;
