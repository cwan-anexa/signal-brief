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

// ---------------------------------------------------------------------------
// max_output_tokens budget math
// ---------------------------------------------------------------------------
// max_output_tokens caps reasoning + visible output COMBINED. At reasoning
// effort=medium, OpenRouter's published rule-of-thumb is ~50% of the budget
// is consumed by reasoning, leaving ~50% for the JSON we actually parse.
// So: budget = target_output_tokens × 2  (then add headroom).
//
// If you raise reasoning effort to high, the reasoning share rises to ~80%,
// so the same target_output requires ~5× tokens (×4 vs medium).
// Source: https://openrouter.ai/docs/guides/best-practices/reasoning-tokens
//
// Per-stage target_output is estimated from the schema caps + max counts.
// Defaults below are sized for reasoning.effort=medium + the playground's
// default fixture sizes (e.g. evidence-pack maxFacts=60, maxSources=20).
// Bump these if you crank the upstream limits.
// ---------------------------------------------------------------------------

export const EVIDENCE_PACK_CONFIG = {
  model: PLAYGROUND_MODEL,
  // ~60 facts (×120 tok) + ~20 sources (×80 tok) ≈ 9k target output → 18k cap,
  // padded for tool-call ingestion of web_search results.
  maxOutputTokens: 24000,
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
  // 7 devs × (120 headline + 4×180 bullets + ~200 factIds + ~120 sourceIds)
  // ≈ 2k target → ×2 at medium = 4k + headroom → 6k. Matches production.
  maxOutputTokens: 6000,
} as const;

export const BRIEF_OUTPUT_CONFIG = {
  model: PLAYGROUND_MODEL,
  // exec summary + 7 cards × (sig + action + 5×260 fullSum + 5×260 why)
  // ≈ 6k target → ×2 at medium = 12k + headroom → 14k. Matches production.
  maxOutputTokens: 14000,
} as const;

export const DEVELOPMENT_DETAIL_CONFIG = {
  model: PLAYGROUND_MODEL,
  // 4×180 actions + 3×220 outlook + 3×(160+80) follow-ups + 160 example
  // ≈ 650 target → ×2 at medium = 1.3k + headroom → 2.5k. Matches production.
  maxOutputTokens: 2500,
} as const;

export const QA_RESPONSE_CONFIG = {
  model: PLAYGROUND_MODEL,
  // analysis (2000) + implications + bottomLine + web queries + follow-ups
  // ≈ 1.3k target → ×5 at HIGH = 6.5k + headroom → 8.5k. Q runs high effort
  // (only stage that does) — cached by questionHash so cost amortizes.
  maxOutputTokens: 8500,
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
