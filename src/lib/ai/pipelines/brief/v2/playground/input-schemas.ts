/**
 * Zod schemas for each stage's dev playground input JSON shape.
 * API routes validate request bodies against these before calling OpenAI.
 *
 * Schemas match the argument signatures of the prompt builders in prompts/*.ts,
 * with upstream stage outputs inlined for stages that consume them.
 * We reuse existing output schemas where the stage takes an upstream artifact as input.
 */

import { z } from "zod";
import { EvidencePackOutputSchema } from "../schemas/evidence-pack";
import { DevelopmentsCoreOutputSchema } from "../schemas/developments-core";

// ---------------------------------------------------------------------------
// evidence-pack
// Matches buildEvidencePackUserMessage(trackerDescription, geographicFocus, timeframe, minSources, maxSources, maxFacts)
// ---------------------------------------------------------------------------
export const EvidencePackInputSchema = z.object({
  trackerDescription: z.string().min(1),
  geographicFocus: z.string().min(1),
  timeframe: z.string().min(1),
  minSources: z.number().int().positive().optional().default(8),
  maxSources: z.number().int().positive().optional().default(20),
  maxFacts: z.number().int().positive().optional().default(60),
});

export type EvidencePackInput = z.infer<typeof EvidencePackInputSchema>;

// ---------------------------------------------------------------------------
// developments-core
// Matches buildDevelopmentsCoreUserMessage(evidence: EvidencePackOutput)
// ---------------------------------------------------------------------------
export const DevelopmentsCoreInputSchema = z.object({
  evidence: EvidencePackOutputSchema,
});

export type DevelopmentsCoreInput = z.infer<typeof DevelopmentsCoreInputSchema>;

// ---------------------------------------------------------------------------
// brief-output
// Matches buildBriefOutputUserMessage(developments, topFacts, userContext?)
// topFacts is EvidencePackOutput["facts"] — an array of the fact object shape
// ---------------------------------------------------------------------------
const UserContextSchema = z
  .object({
    industry: z.string().optional(),
    role: z.string().optional(),
    companySize: z.string().optional(),
    interests: z.array(z.string()).optional(),
  })
  .optional();

export const BriefOutputInputSchema = z.object({
  developments: DevelopmentsCoreOutputSchema,
  topFacts: EvidencePackOutputSchema.shape.facts,
  userContext: UserContextSchema,
});

export type BriefOutputInput = z.infer<typeof BriefOutputInputSchema>;

// ---------------------------------------------------------------------------
// development-detail
// Matches buildDevelopmentDetailUserMessage(headline, bullets, facts, sources, userContext?)
// Shape matches DEVELOPMENT_DETAIL_INPUT_FIXTURE
// ---------------------------------------------------------------------------
const FactSchema = z.object({
  factId: z.string(),
  text: z.string(),
  sourceIds: z.array(z.string()),
  entities: z.array(z.string()),
  tags: z.array(z.string()),
  eventDate: z.string().nullable(),
  numbers: z.array(z.string()).nullable(),
  confidence: z.enum(["high", "medium", "low"]),
});

const SourceSchema = z.object({
  sourceId: z.string(),
  url: z.string(),
  title: z.string(),
  publisher: z.string(),
  publishedAt: z.string().nullable(),
});

export const DevelopmentDetailInputSchema = z.object({
  headline: z.string().min(1),
  bullets: z.array(z.string()).min(1),
  facts: z.array(FactSchema),
  sources: z.array(SourceSchema),
  userContext: z
    .object({
      industry: z.string().optional(),
      role: z.string().optional(),
      companySize: z.string().optional(),
    })
    .optional(),
});

export type DevelopmentDetailInput = z.infer<
  typeof DevelopmentDetailInputSchema
>;

// ---------------------------------------------------------------------------
// qa-response
// Matches buildQAResponseUserMessage(question, retrievedFacts, digestContext?, conversationHistory?)
// Shape matches QA_RESPONSE_INPUT_FIXTURE
// ---------------------------------------------------------------------------
export const QAResponseInputSchema = z.object({
  question: z.string().min(1),
  facts: z.array(
    z.object({
      factId: z.string(),
      text: z.string(),
      score: z.number(),
    }),
  ),
  digestContext: z
    .object({
      executiveSummary: z.record(z.string(), z.string()).optional(),
      developmentHeadline: z.string().optional(),
    })
    .optional(),
  conversationHistory: z
    .array(
      z.object({
        role: z.string(),
        content: z.string(),
      }),
    )
    .optional(),
});

export type QAResponseInput = z.infer<typeof QAResponseInputSchema>;

// ---------------------------------------------------------------------------
// Registry — keyed by stage name, consumed by runStageDry and API routes
// ---------------------------------------------------------------------------
export const PlaygroundStageInputSchemas = {
  "evidence-pack": EvidencePackInputSchema,
  "developments-core": DevelopmentsCoreInputSchema,
  "brief-output": BriefOutputInputSchema,
  "development-detail": DevelopmentDetailInputSchema,
  "qa-response": QAResponseInputSchema,
} as const;
