/**
 * Per-stage AI config constants for the dev playground.
 *
 * Values are copied from each stage's execute() method.
 * The stages for developments-core, brief-output, development-detail, and qa-response
 * hardcode the string "gpt-4o-mini" directly rather than importing AI_MODEL —
 * since AI_MODEL === "gpt-4o-mini", both resolve to the same value.
 * We use AI_MODEL here for a single source of truth.
 */

import { AI_MODEL } from "@/lib/ai/config";

export const EVIDENCE_PACK_CONFIG = {
  model: AI_MODEL,
  maxOutputTokens: 6000,
  tools: [{ type: "web_search" as const }] as { type: "web_search" }[],
  include: [
    "web_search_call.action.sources" as const,
  ] as import("openai/resources/responses/responses").ResponseIncludable[],
};

export const DEVELOPMENTS_CORE_CONFIG = {
  model: AI_MODEL,
  maxOutputTokens: 3000,
} as const;

export const BRIEF_OUTPUT_CONFIG = {
  model: AI_MODEL,
  maxOutputTokens: 5000,
} as const;

export const DEVELOPMENT_DETAIL_CONFIG = {
  model: AI_MODEL,
  maxOutputTokens: 2500,
} as const;

export const QA_RESPONSE_CONFIG = {
  model: AI_MODEL,
  maxOutputTokens: 2000,
} as const;
