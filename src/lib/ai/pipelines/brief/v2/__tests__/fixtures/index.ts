// Typed re-exports for V2 pipeline test fixtures.
// JSON files are the single source of truth shared between tests and the playground API.
// TypeScript "as const" casts are NOT used — JSON imports are already typed via resolveJsonModule.
// No transformations needed: all fixture values are JSON-serializable (no Dates, no undefined).

import evidencePackOutput from "./evidence-pack.output.json";
import developmentsCoreOutput from "./developments-core.output.json";
import briefOutputOutput from "./brief-output.output.json";
import userContextSample from "./user-context.sample.json";
import developmentDetailInput from "./development-detail.input.json";
import qaResponseInput from "./qa-response.input.json";

export const EVIDENCE_PACK_OUTPUT_FIXTURE = evidencePackOutput;
export const DEVELOPMENTS_CORE_OUTPUT_FIXTURE = developmentsCoreOutput;
export const BRIEF_OUTPUT_FIXTURE = briefOutputOutput;
export const USER_CONTEXT_SAMPLE = userContextSample;
export const DEVELOPMENT_DETAIL_INPUT_FIXTURE = developmentDetailInput;
export const QA_RESPONSE_INPUT_FIXTURE = qaResponseInput;
