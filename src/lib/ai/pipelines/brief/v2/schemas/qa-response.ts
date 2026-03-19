import { z } from "zod";

export const QAResponseSchema = z.object({
  analysis: z.string().max(2000),
  implications: z.array(z.string().max(260)).max(4).nullable(),
  bottomLine: z.string().max(320),
  usedFactIds: z.array(z.string()).max(20),
  needsWeb: z.boolean(),
  suggestedWebQueries: z.array(z.string().max(200)).max(3).nullable(),
  followUps: z
    .array(
      z.object({
        question: z.string().max(200),
        contextAnswerable: z.boolean(),
      }),
    )
    .min(2)
    .max(3),
});

export type QAResponse = z.infer<typeof QAResponseSchema>;
