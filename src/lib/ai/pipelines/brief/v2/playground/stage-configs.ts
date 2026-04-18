/**
 * Per-stage AI config constants for the dev playground.
 *
 * Values are copied from each stage's execute() method.
 * Production stages either import AI_MODEL ("gpt-4o-mini") or hardcode the
 * same string. The playground overrides via PLAYGROUND_MODEL so we can swap
 * models for experimentation without touching production code.
 *
 * runStageDry() also accepts an explicit per-call model override, which the
 * playground UI uses to let the developer type any model name into a text
 * field and try it without redeploying.
 */

// Default model used by the playground when no per-call override is supplied.
// Production stages still use AI_MODEL ("gpt-4o-mini") via their own configs.
export const PLAYGROUND_MODEL = "gpt-5.4-nano";

export const EVIDENCE_PACK_CONFIG = {
  model: PLAYGROUND_MODEL,
  maxOutputTokens: 6000,
  // Tool is shaped here without options; resolveTools() in run-stage.ts
  // applies search_context_size from the per-call playground knob.
  tools: [
    { type: "web_search" as const },
  ] as import("openai/resources/responses/responses").Tool[],
  include: [
    "web_search_call.action.sources" as const,
  ] as import("openai/resources/responses/responses").ResponseIncludable[],
};

export const DEVELOPMENTS_CORE_CONFIG = {
  model: PLAYGROUND_MODEL,
  maxOutputTokens: 3000,
} as const;

export const BRIEF_OUTPUT_CONFIG = {
  model: PLAYGROUND_MODEL,
  maxOutputTokens: 5000,
} as const;

export const DEVELOPMENT_DETAIL_CONFIG = {
  model: PLAYGROUND_MODEL,
  maxOutputTokens: 2500,
} as const;

export const QA_RESPONSE_CONFIG = {
  model: PLAYGROUND_MODEL,
  maxOutputTokens: 2000,
} as const;

import type { PlaygroundStage } from "./run-stage";

/** Default maxOutputTokens per stage — exposed for the playground UI placeholder. */
export const STAGE_MAX_OUTPUT_TOKENS: Record<PlaygroundStage, number> = {
  "evidence-pack": EVIDENCE_PACK_CONFIG.maxOutputTokens,
  "developments-core": DEVELOPMENTS_CORE_CONFIG.maxOutputTokens,
  "brief-output": BRIEF_OUTPUT_CONFIG.maxOutputTokens,
  "development-detail": DEVELOPMENT_DETAIL_CONFIG.maxOutputTokens,
  "qa-response": QA_RESPONSE_CONFIG.maxOutputTokens,
};
