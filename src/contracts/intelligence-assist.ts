import { z } from "zod";

/**
 * Intelligence Assist API Contract
 *
 * This file defines strict API contracts for the Intelligence Assist feature:
 * - Request validation (POST /api/development/[id]/analyze)
 * - Response validation (success and error cases)
 * - Type inference for TypeScript
 *
 * Design decisions:
 * - Use .strict() to reject unknown keys (contract-first approach)
 * - Two tiers: "instant" (context-only, 1 credit) and "deep" (with live web search, 10 credits)
 * - Optional conversation history for multi-turn interactions
 */

// ============================================================================
// REQUEST SCHEMAS
// ============================================================================

/**
 * Tier enum for Intelligence Assist queries
 * - instant: Context-only analysis using cached digest data (1 credit, gpt-4o-mini)
 * - deep: Live web research with real-time information (10 credits, gpt-4o with web_search)
 */
const IntelligenceAssistTierSchema = z.enum(["instant", "deep"], {
  message: "Tier must be 'instant' or 'deep'",
});

/**
 * Conversation message schema for multi-turn interactions
 */
const ConversationMessageSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: z.string().min(1),
  })
  .strict();

/**
 * Intelligence Assist request schema
 * Validates user queries with optional conversation history
 */
export const IntelligenceAssistRequestSchema = z
  .object({
    developmentId: z.string().min(1, "Development ID is required"),
    digestId: z.string().min(1, "Digest ID is required"),
    promptKey: z
      .string()
      .min(1, "Prompt key is required (e.g., 'impact', 'timeline', 'custom')"),
    query: z.string().min(1, "Query cannot be empty"),
    tier: IntelligenceAssistTierSchema,
    conversationHistory: z.array(ConversationMessageSchema).optional(),
  })
  .strict();

export type IntelligenceAssistRequest = z.infer<
  typeof IntelligenceAssistRequestSchema
>;

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

/**
 * Web source schema for deep research tier
 * Only included when tier === "deep"
 */
const WebSourceSchema = z
  .object({
    url: z.string().url("Web source URL must be valid"),
    title: z.string().min(1),
    publisher: z.string().min(1).optional(),
  })
  .strict();

/**
 * Follow-up suggestion schema
 * Helps users continue the conversation
 */
const FollowUpSchema = z
  .object({
    question: z.string().min(1, "Follow-up question cannot be empty"),
    contextAnswerable: z
      .boolean()
      .describe(
        "True if answerable from cached context (instant tier), false if requires web search (deep tier)"
      ),
  })
  .strict();

/**
 * Intelligence Assist response schema
 * Structured intelligence brief with sections
 */
export const IntelligenceAssistResponseSchema = z
  .object({
    // Core analysis sections
    analysis: z
      .string()
      .min(1, "Analysis section is required (2-4 sentences synthesizing core insight)"),
    implications: z
      .array(z.string().min(1))
      .optional()
      .describe("Optional bullet points with specific, quantified impacts (2-4 bullets)"),
    bottomLine: z
      .string()
      .min(1, "Bottom line is required (1-2 sentences, single most important takeaway)"),

    // Deep tier only: web sources
    webSources: z
      .array(WebSourceSchema)
      .optional()
      .describe("Web sources used for deep research (only included when tier === 'deep')"),

    // Follow-up suggestions
    followUps: z
      .array(FollowUpSchema)
      .optional()
      .describe("Suggested follow-up questions (2-3 suggestions)"),

    // Credit tracking
    creditsUsed: z.number().int().min(0),
    creditsRemaining: z.number().int().min(0),
  })
  .strict();

export type IntelligenceAssistResponse = z.infer<
  typeof IntelligenceAssistResponseSchema
>;

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type IntelligenceAssistTier = z.infer<typeof IntelligenceAssistTierSchema>;
export type ConversationMessage = z.infer<typeof ConversationMessageSchema>;
export type WebSource = z.infer<typeof WebSourceSchema>;
export type FollowUp = z.infer<typeof FollowUpSchema>;
