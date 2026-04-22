import { z } from "zod";

export const EvidencePackOutputSchema = z.object({
  sources: z
    .array(
      z.object({
        sourceId: z.string().max(200),
        url: z.string().max(500),
        title: z.string().max(200),
        publisher: z.string().max(80),
        publishedAt: z.string().max(30).nullable(),
      }),
    )
    .min(3)
    .max(25),
  facts: z
    .array(
      z.object({
        factId: z.string().max(200),
        text: z.string().max(600),
        sourceIds: z.array(z.string()).min(1).max(5),
        entities: z.array(z.string().max(60)).max(10),
        tags: z.array(z.string().max(40)).max(8),
        eventDate: z.string().max(20).nullable(),
        numbers: z.array(z.string().max(60)).max(5).nullable(),
        confidence: z.enum(["high", "medium", "low"]),
      }),
    )
    .min(10)
    .max(120),
});

export type EvidencePackOutput = z.infer<typeof EvidencePackOutputSchema>;
