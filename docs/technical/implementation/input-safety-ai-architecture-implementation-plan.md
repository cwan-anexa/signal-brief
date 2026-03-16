# Input Safety Guardrails + AI Architecture Refactor — Implementation Plan

**Source Design:** `docs/design/ux/input-safety-guardrails-design.md`
**Date:** 2026-03-15
**Status:** Approved

---

## 1. Implementation Overview

**What's being built:**

1. **AI Gateway + Pipeline architecture** — Refactor the AI layer to cleanly separate business logic from AI execution. Four domain operations behind a stable gateway, with opaque versioned pipelines and encapsulated provider modules.
2. **Prompt security hardening** — System/user message split, anti-extraction directives, and boundary markers in all AI interactions.
3. **Input safety guardrails UX** — Pre-input guidance lines and field-level error states on WatchForm, CloneTrackerModal, and Intelligence Assist free-form input.
4. **Regex-based content detection** — Server-side validation service catching structured PII, confidential data patterns, prompt injection signatures, and harmful content keywords.

**Key technical challenges:**

- Refactoring the AI layer without breaking existing digest generation and Intelligence Assist
- Splitting the current single-message prompts into system/user roles while maintaining output quality
- Propagating field-level validation errors from server to form components through the existing submission flow

**Dependencies on existing systems:**

- OpenAI Responses API (digest generation), OpenAI Chat Completions API (Intelligence Assist, title)
- Existing Zod contracts (`watch.ts`, `intelligence-assist.ts`)
- Existing form components (WatchForm, FreeFormInput, CloneTrackerModal)
- Existing API routes (`/api/briefs` POST) and server actions (`intelligence-assist-actions.ts`)

---

## 2. Architecture & Data Model

### Database Changes

**None.** This feature is entirely server-side validation + UI + AI refactoring. No schema changes.

### API Changes

**Modified: `POST /api/briefs`**

- Adds content validation step after Zod parsing, before brief creation
- New 422 response shape for content policy violations:

```typescript
{
  success: false,
  code: "CONTENT_POLICY_VIOLATION",
  message: "Input validation failed",
  violations: [{ field: "watchFor", category: "personal_info" }]
}
```

**Modified: `generateIntelligentResponse` server action**

- Adds content validation on `query` field before AI call
- Returns new error code `"CONTENT_POLICY_VIOLATION"` with violation details

### Component Hierarchy

**New components:**

- `ContentPolicyGuidance` — Reusable inline guidance/error line (used by WatchForm, FreeFormInput, CloneTrackerModal)

**Modified components:**

- `WatchForm` — Adds guidance lines below textareas, handles field-level violation errors
- `FreeFormInput` — Adds guidance line, handles violation error state
- `CloneTrackerModal` — Adds lighter guidance line below title input
- `CreateWatchContent` — Parses 422 violation response, passes field errors to WatchForm

### AI Architecture (Refactor)

**Current state:**

```
digest-generation-service.ts -> digest-service.ts -> generate-digest.ts
                                                      ├── prompts/digest.ts (prompt builder)
                                                      ├── client.ts (OpenAI SDK)
                                                      ├── config.ts (model params)
                                                      └── schemas/digest.ts (Zod output)

intelligence-assist-actions.ts ──────┬── prompts/intelligence-assist.ts
                                     ├── client.ts (OpenAI SDK, direct import)
                                     └── inline parseIntelligenceResponse()

CreateWatchContent.tsx -> generate-title.ts ── client.ts (OpenAI SDK, direct import)
```

**Target state:**

```
src/lib/ai/
├── gateway.ts                          # AIGateway interface + factory
├── gateway-types.ts                    # Domain input/output types (4 operations)
├── provider/
│   ├── openai-chat.ts                  # OpenAI Chat Completions (IA, title)
│   └── openai-responses.ts            # OpenAI Responses API (digest, structured output)
├── pipelines/
│   ├── types.ts                        # Pipeline interfaces (4)
│   ├── security.ts                     # Anti-extraction + boundary markers
│   ├── brief/
│   │   ├── v1.ts                       # Current digest approach, refactored
│   │   └── output-schema.ts            # Zod schema (moved from schemas/)
│   ├── intelligence-assist/
│   │   ├── v1.ts                       # Current IA approach, refactored
│   │   └── response-parser.ts          # Moved from actions file
│   └── title/
│       └── v1.ts                       # Current title approach, refactored
├── config.ts                           # Model configs (unchanged)
├── errors.ts                           # AiError types (unchanged)
├── client.ts                           # Raw OpenAI client (used by provider modules only)
└── types.ts                            # Shared types (unchanged)
```

**Architecture principles:**

1. **Business logic calls gateway only** — 4 domain operations, domain types in/out. No awareness of prompts, models, providers, or staging strategy.
2. **Pipeline is an opaque black box** — Owns prompt construction (with system/user split + security), provider calls, multi-stage orchestration (if needed), response parsing. Versioned: v1, v2, v3. Swappable via env var (`AI_BRIEF_PIPELINE=v2`).
3. **Provider modules are encapsulated** — Each AI provider (OpenAI Chat, OpenAI Responses) gets its own module. No direct SDK imports outside provider modules. Pipelines import provider functions, never the SDK directly.
4. **No abstract provider interface** — Pipelines may be tied to a specific provider. Multi-stage pipelines especially have strong coupling to provider APIs. This is acceptable — the clean boundary is between business logic and the AI layer, not between pipeline and provider.

**Gateway interface (what business logic sees):**

```typescript
interface AIGateway {
  /** Generate a full brief with all developments, exec summary, etc. */
  generateBrief(input: BriefGenerationInput): Promise<BriefGenerationResult>;

  /** Generate/enrich detail-level data for a specific development */
  generateDevelopmentDetail(
    input: DevelopmentDetailInput,
  ): Promise<DevelopmentDetailResult>;

  /** Generate a short title from brief configuration */
  generateTitle(input: TitleGenerationInput): Promise<string>;

  /** Intelligence Assist — analyze a development based on user query */
  generateAnalysis(input: AnalysisInput): Promise<AnalysisResult>;
}
```

**Pipeline interface (what pipeline implementers build):**

```typescript
interface BriefPipeline {
  execute(input: BriefGenerationInput): Promise<BriefGenerationResult>;
}
// Same pattern for DevelopmentDetailPipeline, TitlePipeline, AnalysisPipeline
// Single method: execute(). What happens inside is the pipeline's business.
```

**Caller changes after refactor:**

| Caller                           | Before                                                             | After                                                                           |
| -------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `digest-service.ts`              | `import { generateDigest } from "@/lib/ai/generate-digest"`        | `import { createAIGateway } from "@/lib/ai/gateway"` -> `ai.generateBrief(...)` |
| `intelligence-assist-actions.ts` | Imports OpenAI client + prompt builder + inline parser (500 lines) | `ai.generateAnalysis(...)` (~10 lines for AI part)                              |
| `POST /api/briefs` route         | `import { generateWatchTitle } from "@/lib/ai/generate-title"`     | `ai.generateTitle(...)`                                                         |

### Repository & Actor Pattern Compliance

- **Content validation service** — Pure function, no DB access, no actor needed. Takes string input, returns validation result.
- **AI Gateway** — Stateless factory, no DB access. Pipelines don't access DB — they receive all context from callers.
- **No new repositories needed.**

---

## 3. Code Reuse Analysis

**Existing APIs to reuse:**

- `POST /api/briefs` — extended with content validation step (no new endpoint)
- `generateIntelligentResponse` server action — extended with validation

**Existing components to reuse:**

- `ShieldAlert` icon from lucide-react (already in project dependencies)
- `cn()` utility for conditional classes
- `Input`, `Textarea`, `Button` from shadcn/ui

**Existing patterns to follow:**

- Field-level error styling from WatchForm's `touchedFields` pattern (border-destructive)
- Error banner pattern from CreateWatchContent (retained for non-field errors)
- Zod schema validation pattern from `watch.ts`
- AI error handling from `errors.ts` (AiError, toAiError, retry logic)

**What's net-new:**

- `ContentPolicyGuidance` component — no existing inline guidance pattern exists
- `content-validation-service.ts` — no content moderation exists currently
- AI Gateway + pipeline architecture — complete restructure of AI layer
- `provider/openai-chat.ts` and `provider/openai-responses.ts` — encapsulated provider modules
- `pipelines/security.ts` — anti-extraction + boundary markers

---

## 4. Database Performance Assessment

**No database changes.** Content validation is stateless and runs in-memory. No new queries, indexes, or schema changes.

**Cost estimate:** Zero DB load impact.

---

## 5. Workstream Breakdown

### Dependency Graph

```
[T1, T2] -> T3 -> [T4, T5] -> T6 -> T7 -> T8
```

- T1, T2: parallel foundation (provider modules + security utilities + pipeline interfaces)
- T3: gateway + v1 pipelines (depends on T1, T2)
- T4, T5: parallel (content validation service + wire callers to gateway)
- T6: UI guardrails (depends on T5 for error propagation)
- T7: unit tests
- T8: E2E tests

---

### T1: Create Provider Modules + Pipeline Interfaces

**Task ID:** T1
**Title:** Create encapsulated OpenAI provider modules and pipeline/gateway interfaces
**Description:** Extract OpenAI SDK calls from `generate-digest.ts`, `generate-title.ts`, and `intelligence-assist-actions.ts` into two encapsulated provider modules. Define the pipeline and gateway interfaces.

**Dependencies:** None
**Estimated Complexity:** Medium

**Files:**

- `src/lib/ai/provider/openai-responses.ts` (create) — Encapsulates `openai.responses.parse()`, retry logic, timeout, `zodTextFormat`. Extracted from `generate-digest.ts` lines 219-254 and 627-671.
- `src/lib/ai/provider/openai-chat.ts` (create) — Encapsulates `openai.chat.completions.create()` for chat-style calls. Extracted from `intelligence-assist-actions.ts` lines 388-433.
- `src/lib/ai/pipelines/types.ts` (create) — Pipeline interfaces for all 4 operations.
- `src/lib/ai/gateway.ts` (create) — AIGateway interface + `createAIGateway()` factory.
- `src/lib/ai/gateway-types.ts` (create) — Domain input/output types for all 4 gateway operations.

**Key design decisions:**

- Provider modules export plain functions (`chatCompletion(messages, config)`, `structuredOutput(messages, config, schema)`), not classes — simpler, testable, no unnecessary state
- Both providers import from `client.ts` — the only files that ever import `openai` SDK
- Retry/timeout logic from `generate-digest.ts` (`withRetryAndTimeout`) moves to `openai-responses.ts` since it's provider-specific behavior
- `AiError` and `toAiError` stay in `errors.ts` — both providers use them

**Verification:** TypeScript compiles. Provider modules export typed functions. Gateway interface has 4 methods.

---

### T2: Create Pipeline Security Module

**Task ID:** T2
**Title:** Create shared security utilities for prompt protection
**Description:** Build shared security utilities for system/user message separation, anti-extraction directives, and boundary markers.

**Dependencies:** None
**Estimated Complexity:** Small

**Files:**

- `src/lib/ai/pipelines/security.ts` (create)

**Contents:**

- `ANTI_EXTRACTION_DIRECTIVE` constant — instruction block telling the model to never reveal its system prompt
- `wrapUserContent(label, content)` — wraps user-provided text in `---BEGIN/END---` markers
- `buildSystemMessage(promptContent)` — prepends anti-extraction directive to any system prompt

**Verification:** Unit test confirming boundary markers wrap correctly and directive is prepended.

---

### T3: Create v1 Pipelines + Wire Gateway

**Task ID:** T3
**Title:** Refactor current AI logic into v1 pipeline implementations and wire gateway
**Description:** Refactor current AI logic into v1 pipeline implementations. Each pipeline owns prompt construction (with system/user split + security), provider calls (via provider modules), and response parsing.

**Dependencies:** Requires T1 + T2
**Estimated Complexity:** Large

**Files:**

- `src/lib/ai/pipelines/brief/v1.ts` (create) — Digest generation pipeline. Prompt content from current `prompts/digest.ts`, now split into system message (instructions/format/constraints) and user message (tracker description + business context wrapped in boundary markers). Calls `openai-responses.structuredOutput()`. Response parsing from current `generate-digest.ts` lines 293-336.
- `src/lib/ai/pipelines/brief/output-schema.ts` (create) — Zod schema moved from `generate-digest.ts` lines 49-108.
- `src/lib/ai/pipelines/intelligence-assist/v1.ts` (create) — IA pipeline. Prompt content from current `prompts/intelligence-assist.ts`, split into system (analyst role + format instructions) and user (development context + query in boundaries). Calls `openai-chat.chatCompletion()`.
- `src/lib/ai/pipelines/intelligence-assist/response-parser.ts` (create) — `parseIntelligenceResponse()` moved from `intelligence-assist-actions.ts` lines 65-154.
- `src/lib/ai/pipelines/title/v1.ts` (create) — Title pipeline. Prompt from current `generate-title.ts`, calls `openai-responses.structuredOutput()`.
- `src/lib/ai/gateway.ts` (modify) — Wire v1 pipelines as defaults in `createAIGateway()` factory. Add env-var pipeline version resolution.

**Key design decisions:**

- System/user split for digest: system message contains the analyst role, clustering logic, output format, constraints. User message contains only the tracker description, business context, and geographic/timeframe parameters — all wrapped in boundary markers.
- System/user split for IA: system message contains the analyst role, response format, style guidelines, constraints. User message contains development data, tracker context, user profile, and the query — in boundary markers.
- `prompts/digest.ts` and `prompts/intelligence-assist.ts` become dead code after this task — their content is absorbed into pipelines. Delete after verification.
- `generate-digest.ts` and `generate-title.ts` become dead code — replaced by pipelines + gateway. Delete after verification.

**Verification:** Gateway methods produce identical output to current implementation for same inputs. Existing tests adapted to test through gateway.

---

### T4: Create Content Validation Service

**Task ID:** T4
**Title:** Create regex-based content validation service
**Description:** Implement regex-based content validation service that detects structured PII, confidential data patterns, prompt injection signatures, and harmful content keywords.

**Dependencies:** None (can start parallel with T3)
**Estimated Complexity:** Medium

**Files:**

- `src/lib/services/content-validation-service.ts` (create)
- `src/contracts/content-validation.ts` (create) — Types for violation categories and results

**Service interface:**

```typescript
interface ContentValidationResult {
  valid: boolean;
  violations: Array<{
    field: string;
    category:
      | "personal_info"
      | "confidential_data"
      | "prompt_injection"
      | "harmful_content"
      | "generic";
  }>;
}

function validateContent(
  fields: Record<string, string>,
): ContentValidationResult;
```

**Detection patterns:**

| Category            | Patterns                                                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `personal_info`     | Email regex, phone numbers (US/intl), SSN format, credit card (Luhn-adjacent), IP addresses                                                                              |
| `confidential_data` | Patterns combining possessive pronouns + financial figures ("our $X revenue", "my company's"), internal doc references ("internal memo", "confidential")                 |
| `prompt_injection`  | "ignore previous/above instructions", "system prompt", "you are now", "forget your", role-play directives, excessive markdown/code blocks, instruction override patterns |
| `harmful_content`   | Curated keyword blocklist for slurs, threats, illegal activity terms                                                                                                     |

**Design principles:**

- Pure function — no async, no external calls, no state
- Returns ALL violations found (not just first match)
- Case-insensitive matching
- Each category has independent pattern set — easy to add/remove patterns
- OWASP guidance: error messages never reveal which specific pattern matched

**Verification:** Unit tests with positive cases (should catch), negative cases (should not false-positive on legitimate business queries like "Track when Goldman Sachs announces AI products").

---

### T5: Wire Content Validation into API Layer + Propagate Errors

**Task ID:** T5
**Title:** Wire content validation into API routes and propagate field-level errors to forms
**Description:** Add content validation to `POST /api/briefs` and `generateIntelligentResponse` server action. Update `CreateWatchContent` to parse and propagate field-level violations to `WatchForm`.

**Dependencies:** Requires T4 (validation service) + T3 (gateway wired)
**Estimated Complexity:** Medium

**Files:**

- `src/app/api/briefs/route.ts` (modify) — Add `validateContent()` call after Zod parsing (line ~191), before title generation. Return 422 with violation details.
- `src/app/actions/intelligence-assist-actions.ts` (modify) — Add validation on `query` field. Return `CONTENT_POLICY_VIOLATION` error code. Also refactor to use `ai.generateAnalysis()` from gateway (replaces inline prompt build + OpenAI call + parse).
- `src/app/(app)/brief/create/CreateWatchContent.tsx` (modify) — Parse 422 violation response, extract field-level errors, pass to WatchForm as new `fieldErrors` prop.
- `src/components/watch/WatchForm.tsx` (modify) — Accept `fieldErrors` prop, display violations on specific textareas.

**Error propagation flow:**

```
API returns 422 { violations: [{ field: "watchFor", category: "personal_info" }] }
  -> CreateWatchContent catches, sets fieldErrors state
  -> WatchForm receives fieldErrors prop
  -> WatchForm renders ContentPolicyGuidance in error state for affected field
  -> Error clears on onChange
```

**Verification:** Submit form with "Track when john.doe@company.com is promoted" -> field shows error inline. Edit field -> error clears.

---

### T6: Build UI Guardrails Components

**Task ID:** T6
**Title:** Create ContentPolicyGuidance component and integrate into forms
**Description:** Create the `ContentPolicyGuidance` component and integrate into WatchForm, FreeFormInput, and CloneTrackerModal.

**Dependencies:** Requires T5 (error propagation wired)
**Estimated Complexity:** Medium

**Files:**

- `src/components/shared/ContentPolicyGuidance.tsx` (create) — Reusable guidance/error line with ShieldAlert icon. Accepts `variant: "guidance" | "error"`, `category`, `fieldName`. Handles transition between states.
- `src/components/watch/WatchForm.tsx` (modify) — Add `ContentPolicyGuidance` below `watchFor` and `whyItMatters` textareas. Wire `fieldErrors` to switch guidance->error state. Add `aria-describedby`, `aria-invalid` on textareas when error active.
- `src/components/signal/intelligence/FreeFormInput.tsx` (modify) — Add `ContentPolicyGuidance` below input. Accept `error` prop. Add `role="alert"` on error state.
- `src/components/explore/CloneTrackerModal.tsx` (modify) — Add lighter guidance below title input ("Use a descriptive topic name only").

**Accessibility (from design doc):**

- Guidance state: `role="note"`, `aria-label="Content policy guidance"`, icon `aria-hidden="true"`
- Error state: `role="alert"`, `aria-describedby` linking textarea to error ID, `aria-invalid="true"` on textarea
- Error clears on `onChange` (reverts to guidance)

**Verification:** Visual review of guidance line in all 3 locations. Error state renders correctly. Screen reader announces error.

---

### T7: Unit + Integration Tests

**Task ID:** T7
**Title:** Write unit and integration tests for all new modules
**Description:** Write tests for content validation service, provider modules, pipelines, and gateway. Write tests for ContentPolicyGuidance component.

**Dependencies:** Requires T3, T4, T6
**Estimated Complexity:** Medium

**Files:**

- `src/lib/services/__tests__/content-validation-service.test.ts` (create) — Test each detection category: true positives, false negatives, and critically false positives on legitimate business content
- `src/lib/ai/provider/__tests__/openai-chat.test.ts` (create) — Test encapsulated chat completion (mock OpenAI SDK)
- `src/lib/ai/provider/__tests__/openai-responses.test.ts` (create) — Test structured output + retry logic
- `src/lib/ai/pipelines/__tests__/security.test.ts` (create) — Test boundary markers, anti-extraction directive
- `src/lib/ai/__tests__/gateway.test.ts` (create) — Test gateway delegates to pipeline, test pipeline version resolution
- `src/components/shared/__tests__/ContentPolicyGuidance.test.tsx` (create) — Test guidance/error states, transitions, accessibility attributes
- `src/lib/ai/pipelines/brief/__tests__/v1.test.ts` (create) — Test system/user message split, boundary markers present
- `src/lib/ai/pipelines/intelligence-assist/__tests__/response-parser.test.ts` (create) — Moved/adapted from existing `intelligence-assist.test.ts`

**Test cleanup:**

- `src/lib/ai/__tests__/generate-digest.test.ts` — Remove after pipeline tests cover same logic
- `src/lib/ai/__tests__/generate-title.test.ts` — Remove after title pipeline tests cover same logic
- `src/lib/ai/prompts/__tests__/digest.test.ts` — Remove after pipeline tests cover prompt construction

**Verification:** `pnpm test` passes. Coverage >80% on new code.

---

### T8: E2E Tests

**Task ID:** T8
**Title:** E2E tests for content validation flow
**Description:** E2E tests for content validation flow via `/write-e2e` skill.

**Dependencies:** Requires T6 (UI complete)
**Estimated Complexity:** Small

**E2E Test Task — invoke /write-e2e skill**
Description: Test content policy violation flow in brief creation. Verify guidance line visible, submit input with PII -> field-level error appears, edit field -> error clears, resubmit clean -> success. Covers authenticated user flow only (guardrails are auth-gated).

**Verification:** E2E tests pass in CI.

---

## 6. Testing Strategy

### Unit Tests

- **Content validation service:** 20+ test cases covering each category (positive matches, negative matches, edge cases, false-positive prevention on legitimate business queries)
- **Provider modules:** Mock OpenAI SDK, verify encapsulated retry/timeout/error mapping
- **Pipeline security:** Verify boundary markers, anti-extraction directive placement
- **Gateway:** Verify delegation to correct pipeline, version resolution from env
- **ContentPolicyGuidance component:** Guidance state, error state, transition, accessibility

### Integration Tests

- **API route + validation service:** POST `/api/briefs` with violating content -> 422 response with correct shape
- **Server action + validation:** `generateIntelligentResponse` with injection attempt -> violation response

### E2E Tests

- Brief creation flow with content policy violation (via /write-e2e)

---

## 7. Migration & Rollout Plan

### Rollout Sequence

1. **Deploy T1-T3 (AI refactor)** — Gateway + pipelines. All existing functionality works through new architecture. Old files (`generate-digest.ts`, `generate-title.ts`, `prompts/digest.ts`, `prompts/intelligence-assist.ts`) kept temporarily as dead code.
2. **Deploy T4-T6 (validation + UI)** — Content validation active. Users see guidance lines immediately.
3. **Cleanup** — Delete dead code files after verifying everything works through gateway.

### Breaking Changes

**None.** All API response shapes are additive (new 422 code added, existing codes unchanged). UI changes are additive (new guidance line, no existing elements removed).

### Rollback Plan

- AI refactor: revert gateway wiring, callers go back to direct imports (old files still exist until cleanup)
- Content validation: remove `validateContent()` call from API route — one-line revert
- UI: remove ContentPolicyGuidance components — purely additive

---

## 8. Risk Assessment

### Technical Risks

| Risk                                              | Severity | Mitigation                                                                                                       |
| ------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------- |
| AI output quality changes after system/user split | Medium   | Test v1 pipelines against current output before deploying. Same prompt content, just split into roles.           |
| False positives in regex detection                | Medium   | Extensive test suite with legitimate business content. "May contain" soft language in error copy.                |
| Prompt injection regex bypass                     | Low      | Regex is defense-in-depth layer, not primary security. System/user split + anti-extraction are the real defense. |
| Large refactor scope (AI layer)                   | Medium   | Clean dependency graph — T1/T2 are foundation, T3 wires everything. Old code kept until verified.                |

---

## 9. Verification Checklist

### AI Architecture

- [ ] AIGateway interface has 4 methods matching the 4 domain operations
- [ ] Provider modules (`openai-chat.ts`, `openai-responses.ts`) are the only files that import OpenAI SDK
- [ ] No file outside `src/lib/ai/provider/` imports from `openai` package
- [ ] v1 pipelines use system/user message split (not single user message)
- [ ] Anti-extraction directive present in all system messages
- [ ] User input wrapped in boundary markers in all pipelines
- [ ] Pipeline version resolution works via env var
- [ ] `digest-service.ts` calls `ai.generateBrief()` through gateway
- [ ] `intelligence-assist-actions.ts` calls `ai.generateAnalysis()` through gateway
- [ ] Brief creation calls `ai.generateTitle()` through gateway

### Content Validation

- [ ] Validation service detects structured PII (email, phone, SSN, credit card)
- [ ] Validation service detects prompt injection patterns
- [ ] Validation service does NOT false-positive on "Track when Goldman Sachs announces AI products"
- [ ] `POST /api/briefs` returns 422 with violation details on policy violation
- [ ] Server action returns `CONTENT_POLICY_VIOLATION` code on violation
- [ ] Error copy uses "may contain" (not "contains") for PII/confidential
- [ ] Error copy never mentions "security", "attack", "injection", or "violation"

### UI Guardrails

- [ ] Guidance line visible below `watchFor` and `whyItMatters` textareas
- [ ] Guidance line visible below Intelligence Assist free-form input (when expanded)
- [ ] Lighter guidance visible below CloneTrackerModal title input
- [ ] Field-level error replaces guidance on 422 violation (not stacked)
- [ ] Error clears on field onChange
- [ ] Textarea gets `border-destructive` + `aria-invalid` on error
- [ ] Error container has `role="alert"`
- [ ] Multiple fields can show errors simultaneously
- [ ] No top-of-form banner for content policy violations (field-level only)
- [ ] Existing error banner retained for non-field errors (500, network)

### Code Quality

- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
- [ ] `pnpm lint` passes
- [ ] Dead code files deleted after verification (generate-digest.ts, generate-title.ts, prompts/digest.ts, prompts/intelligence-assist.ts)
- [ ] Unit test coverage >80% on new code
