# Engineering Plan: V2 Pipeline Playground (Dev-Only)

**Source description:** `/Users/tszfungwan/.claude/plans/what-i-need-to-silly-globe.md`
**Scope:** Dev-only internal tool. No production users, no DB writes, no repository/actor layer (N/A — playground bypasses persistence entirely).
**Date:** 2026-04-17

---

## 1. Context

Iterating on V2 pipeline prompts today requires: sign in → create a brief config → trigger generation → wait minutes → scrape logs. The feedback loop is 2–5 minutes per prompt edit, it hits real OpenAI (real cost), and each run persists rows to `pipeline_runs` / `evidence_facts` / `digest_outputs` that have to be cleaned up.

We already have every building block:

- `structuredOutput()` at `src/lib/ai/provider/openai-responses.ts:47` — pure LLM call, returns `{ parsed, raw }` plus writes a trace automatically when `PIPELINE_TRACE=1`.
- Trace infra at `src/lib/ai/provider/trace.ts:57` (`writeTrace`) — writes `.pipeline-traces/{traceId}/{schemaName}/{request,response}.json`.
- Pure prompt-builder functions at `src/lib/ai/pipelines/brief/v2/prompts/*.ts` — hot-reloaded by Turbopack on save.
- Stage-level Zod schemas at `src/lib/ai/pipelines/brief/v2/schemas/*.ts`.
- Rich inline fixtures in `pipeline-contract.test.ts` (`EVIDENCE_FIXTURE`, `DEVELOPMENTS_CORE_FIXTURE`, `BRIEF_OUTPUT_FIXTURE`).

**Goal:** isolated, DB-free, in-browser tool that runs a single stage with arbitrary JSON input and shows system prompt + user prompt + parsed output + raw response + token usage side-by-side. Edit-save-rerun in <30 seconds.

---

## 2. Implementation Overview

Four layers, all new code, minimal changes to production paths (one small additive prop on `SignalDetailContent`):

1. **Shared fixtures** — extract inline test constants into JSON files; tests and playground both consume them.
2. **Stage dry-run helper** — `runStageDry(stage, input)` that assembles prompts via existing builders, calls `structuredOutput()` directly, and never touches the DB.
3. **Dev-only API + UI** — `/api/dev/v2/run-stage`, `/api/dev/v2/traces[/:id]`, and a client-side page at `/dev/pipeline` with a JSON editor and response viewer.
4. **Rendered preview (option A)** — a "Rendered" tab in the playground that feeds parsed V2 output into the real `BriefContent` and `SignalDetailContent` components, so prompt iteration is validated against final UX, not just raw JSON shape.

**Gating (triple lock):**

- Clerk middleware matcher protects `/dev/*` and `/api/dev/*` (authenticated users only).
- Server-side runtime check: `serverEnv.NODE_ENV === "production"` → 404/403.
- Client-side runtime check: `isPreviewEnabled()` (`NEXT_PUBLIC_ENABLE_PREVIEW=true`) gates the page render.

**Non-goals:** no DB writes, no repository/actor layer (nothing persists), no production rollout, no E2E tests (dev tool), no UI polish beyond what's needed to edit JSON and read output.

---

## 3. Architecture

### Data flow per run

```
UI: stage + input JSON
        ↓ POST /api/dev/v2/run-stage
API: validate NODE_ENV, auth, body shape
        ↓
runStageDry(stage, input):
   1. set process.env.PIPELINE_TRACE = "1" (scoped)
   2. set traceId = `playground-${Date.now()}`
   3. build system + user prompts via prompts/*.ts
   4. call structuredOutput(messages, config, schema, schemaName)
   5. restore PIPELINE_TRACE to prior value
   6. return { systemPrompt, userPrompt, schemaName, parsed, raw, usage, latencyMs, traceId }
        ↓
writeTrace (fire-and-forget inside structuredOutput) → .pipeline-traces/playground-{ts}/{schemaName}/*.json
        ↓
API returns JSON
        ↓
UI renders tabs: Prompts | Parsed | Raw | Usage
```

### No new data model

- No DB tables, no migrations, no RLS changes.
- Trace files already written by existing `writeTrace()` — new directory pattern is just a `playground-*` prefix under the existing `.pipeline-traces/` root.
- Fixtures become static JSON files imported by both tests and API handlers.

### Why not reuse existing stage `execute()` methods directly?

Each stage class (`EvidencePackStage`, `DevelopmentsCoreStage`, etc.) mixes:

- LLM call (what we want)
- DB reads for upstream artifacts (Development Detail loads core + facts from DB; QA loads relevant facts)
- DB writes for outputs + trace rows

Refactoring them to a "pure LLM path" risks the prod pipeline. Cleaner: `runStageDry` re-assembles the prompt + schema + config per stage with a small switch statement. Every stage's per-stage token limit and tool list is hard-coded today inside the stage, so we re-declare those constants in one dev-only place. Acceptable duplication — dev-only code, <100 lines, trivially verifiable by eye against the stage file.

---

## 4. Code Reuse

| What                         | Source                                                                                                                   | How playground uses it                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| LLM call                     | `structuredOutput()` @ `src/lib/ai/provider/openai-responses.ts:47`                                                      | Called directly from `runStageDry`. Unchanged.                                                                 |
| Tracing                      | `writeTrace()` @ `src/lib/ai/provider/trace.ts:57`                                                                       | Triggered automatically when we set `PIPELINE_TRACE=1`. Unchanged.                                             |
| Per-stage prompt builders    | `src/lib/ai/pipelines/brief/v2/prompts/{evidence-pack,developments-core,brief-output,development-detail,qa-response}.ts` | Imported and called in `runStageDry`. Unchanged.                                                               |
| Per-stage schemas            | `src/lib/ai/pipelines/brief/v2/schemas/*.ts`                                                                             | Passed to `structuredOutput`. Unchanged.                                                                       |
| Global AI config             | `src/lib/ai/config.ts` (`AI_MODEL`, `AI_TIMEOUT_MS`, retry settings)                                                     | Used verbatim in per-stage config assembly.                                                                    |
| Dev-only gating pattern      | `src/app/api/dev/send-test-email/route.ts:63` (`serverEnv.NODE_ENV === "production" → 403`)                              | Copy pattern for new dev API routes.                                                                           |
| Preview feature flag         | `src/lib/preview/feature-flags.ts:29` (`isPreviewEnabled()`)                                                             | Gate the client page.                                                                                          |
| Clerk middleware matcher     | `src/proxy.ts:55` (`isProtectedRoute`)                                                                                   | Add `/dev(.*)` entry.                                                                                          |
| `(app)` layout (with Header) | `src/app/(app)/layout.tsx`                                                                                               | Page lives under `(app)/dev/pipeline` — gets the standard app chrome. Internal tool, no need for custom shell. |
| Test fixtures                | Inline constants in `src/lib/ai/pipelines/brief/v2/__tests__/pipeline-contract.test.ts`                                  | Extract to JSON files; tests and playground both import them.                                                  |

**Nothing new is abstracted for future use.** No factories, no generic "pipeline runner" abstraction — `runStageDry` is a flat switch-on-stage function. If we later want the same pattern for a non-V2 pipeline, we copy-paste, not prematurely generalize.

---

## 5. Repository / Actor Pattern Compliance

**Not applicable.** Playground bypasses persistence entirely by design. No repository (no rows read/written), no actor (no tenant-scoped query, no RLS). The AI provider call (`structuredOutput`) is already the abstraction boundary; playground stays above it.

---

## 6. File Inventory

### New files

**Shared fixtures**

- `src/lib/ai/pipelines/brief/v2/__tests__/fixtures/evidence-pack.output.json` — seed from `EVIDENCE_FIXTURE` in `pipeline-contract.test.ts`
- `src/lib/ai/pipelines/brief/v2/__tests__/fixtures/developments-core.output.json` — seed from `DEVELOPMENTS_CORE_FIXTURE`
- `src/lib/ai/pipelines/brief/v2/__tests__/fixtures/brief-output.output.json` — seed from `BRIEF_OUTPUT_FIXTURE`
- `src/lib/ai/pipelines/brief/v2/__tests__/fixtures/user-context.sample.json` — realistic sample `{ industry, role, companySize }`
- `src/lib/ai/pipelines/brief/v2/__tests__/fixtures/development-detail.input.json` — single development + its facts/sources (for Development Detail LLM-only path)
- `src/lib/ai/pipelines/brief/v2/__tests__/fixtures/qa-response.input.json` — question + retrieved facts + optional scope/history (for QA LLM-only path)
- `src/lib/ai/pipelines/brief/v2/__tests__/fixtures/index.ts` — typed re-exports (TS can import JSON with `resolveJsonModule`)

**Playground helper**

- `src/lib/ai/pipelines/brief/v2/playground/run-stage.ts` — `runStageDry`, types, per-stage dispatch
- `src/lib/ai/pipelines/brief/v2/playground/stage-configs.ts` — per-stage model/maxOutputTokens/tools (copied from each stage's `execute()`)
- `src/lib/ai/pipelines/brief/v2/playground/input-schemas.ts` — Zod schemas for each stage's dev-input JSON shape (so the API validates before calling OpenAI)

**API routes**

- `src/app/api/dev/v2/run-stage/route.ts` — `POST` handler
- `src/app/api/dev/v2/traces/route.ts` — `GET` handler, lists `.pipeline-traces/playground-*/` directories
- `src/app/api/dev/v2/traces/[traceId]/route.ts` — `GET` handler, returns request.json + response.json contents for one trace

**UI**

- `src/app/(app)/dev/pipeline/page.tsx` — server component; gates on `NODE_ENV` + `isPreviewEnabled()`, else 404s via `notFound()`
- `src/app/(app)/dev/pipeline/PlaygroundClient.tsx` — `"use client"` — the full interactive UI

**Rendered preview (option A)**

- `src/lib/ai/pipelines/brief/v2/playground/render-adapters.ts` — pure, in-memory transformers from V2 schema outputs to the props the real components expect (see §7.8)
- `src/app/(app)/dev/pipeline/RenderedBriefPreview.tsx` — client component that takes a parsed `BriefOutputV2` (+ optional user context), runs `toBriefDeliveryResponse`, and renders `<BriefContent>`
- `src/app/(app)/dev/pipeline/RenderedSignalPreview.tsx` — client component that takes a parsed `DevelopmentDetailOutput` (+ parent `BriefOutputV2` to source the surrounding signal), runs `toSignal` / `toDevelopmentDetail`, and renders `<SignalDetailContent initialSignal={...} initialDetail={...} briefId="playground" signalId="playground" />`
- `src/lib/ai/pipelines/brief/v2/playground/__tests__/render-adapters.test.ts` — unit tests on the adapter, seeded from fixtures in §7.8

**Tests**

- `src/lib/ai/pipelines/brief/v2/playground/__tests__/run-stage.test.ts` — unit test; mocks `structuredOutput` and verifies each stage wires the correct prompt builder + schema + config
- `src/app/api/dev/v2/run-stage/__tests__/route.test.ts` — API test; covers production 403, auth required, happy path, invalid input validation

### Modified files

- `src/lib/ai/pipelines/brief/v2/__tests__/pipeline-contract.test.ts` — replace inline constants with imports from `fixtures/index.ts`. Same data, no behavior change.
- `src/proxy.ts` — add `"/dev(.*)"` to `isProtectedRoute` matcher (line ~55–66).
- `src/app/(app)/signal/[id]/SignalDetailContent.tsx` — add two optional, non-breaking props: `initialSignal?: Signal` and `initialDetail?: DevelopmentDetailOutput`. When provided, the component skips the internal `fetch()` for brief data and/or Call C detail and renders from the passed-in values directly. See §7.8 for exact shape of the change.
- `tsconfig.json` — confirm `resolveJsonModule: true` and `esModuleInterop: true` (both should already be set; verify).

### Not modified (explicitly)

- Any stage class in `src/lib/ai/pipelines/brief/v2/stages/*.ts`
- Any schema or prompt file
- `src/lib/ai/provider/openai-responses.ts` or `trace.ts`
- Any DB migration, repository, or actor

---

## 7. Detailed Specifications

### 7.1 `runStageDry` signature

```typescript
// src/lib/ai/pipelines/brief/v2/playground/run-stage.ts

export type PlaygroundStage =
  | "evidence-pack"
  | "developments-core"
  | "brief-output"
  | "development-detail"
  | "qa-response";

export interface PlaygroundResult {
  stage: PlaygroundStage;
  traceId: string;
  systemPrompt: string;
  userPrompt: string;
  schemaName: string;
  parsed: unknown;
  raw: unknown;
  usage: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  } | null;
  model: string;
  latencyMs: number;
}

export async function runStageDry(
  stage: PlaygroundStage,
  input: unknown,
): Promise<PlaygroundResult>;
```

Implementation outline:

1. Parse `input` through the corresponding Zod schema in `input-schemas.ts` (throws on malformed input — caller catches and returns 400).
2. `const traceId = \`playground-${Date.now()}\`;`
3. Save `const priorTrace = process.env.PIPELINE_TRACE;` then set `process.env.PIPELINE_TRACE = "1";`. Wrap in try/finally to restore.
4. Switch on stage:
   - `evidence-pack`: build system + user via `buildEvidencePackSystemPrompt()`, `buildEvidencePackUserMessage(...)`. Config: `{ model: AI_MODEL, maxOutputTokens: 6000, tools: [{ type: "web_search" }], traceId }`. Schema: `EvidencePackOutputSchema`, name `"evidence_pack"`.
   - `developments-core`: `buildDevelopmentsCoreSystemPrompt()`, `buildDevelopmentsCoreUserMessage(evidence)`. Config `{ model: AI_MODEL, maxOutputTokens: 3000, traceId }`. Schema `DevelopmentsCoreOutputSchema`, name `"developments_core"`.
   - `brief-output`: `buildBriefOutputSystemPrompt()`, `buildBriefOutputUserMessage(developments, topFacts, userContext?)`. Config `{ model: AI_MODEL, maxOutputTokens: 5000, traceId }`. Schema `BriefOutputSchemaV2`, name `"brief_output"`.
   - `development-detail`: `buildDevelopmentDetailSystemPrompt()`, `buildDevelopmentDetailUserMessage(headline, bullets, facts, sources, userContext?)`. Config `{ model: AI_MODEL, maxOutputTokens: 2500, traceId }`. Schema `DevelopmentDetailOutputSchema`, name `"development_detail"`. Input JSON carries the upstream artifacts directly — bypasses the DB loads in the real stage.
   - `qa-response`: `buildQAResponseSystemPrompt()`, `buildQAResponseUserMessage(question, facts, scope?, history?)`. Config `{ model: AI_MODEL, maxOutputTokens: 2000, traceId }`. Schema `QAResponseSchema`, name `"qa_response"`. Same bypass pattern as detail.
5. Start `const t0 = performance.now();`
6. `const { parsed, raw } = await structuredOutput(messages, config, schema, schemaName);`
7. `const latencyMs = Math.round(performance.now() - t0);`
8. Extract usage from `raw.usage` (Responses API field — document in `run-stage.ts` that this field may not always be present, return `null` if missing).
9. Restore `PIPELINE_TRACE` in finally block.
10. Return `PlaygroundResult`.

### 7.2 API: `POST /api/dev/v2/run-stage`

- Guard 1: `if (serverEnv.NODE_ENV === "production") return new Response(null, { status: 404 });`
- Guard 2: Clerk `auth()` — if no `userId`, 401. (Middleware already redirects, but defense in depth.)
- Body Zod schema: `{ stage: PlaygroundStage, input: unknown }`.
- Call `runStageDry(stage, input)`. Catch Zod errors from input validation → 400 with the issue list. Catch OpenAI errors → 502 with message + code. Catch everything else → 500 with requestId.
- Response shape matches existing API convention (discriminated union):
  - `{ success: true, data: PlaygroundResult, requestId }`
  - `{ success: false, code, message, requestId }`

### 7.3 API: `GET /api/dev/v2/traces`

- Same dev guard as above.
- Reads `.pipeline-traces/` (resolve relative to `process.cwd()`), filters directories matching `^playground-\d+$`, returns sorted desc by timestamp suffix. Response: `{ traces: [{ traceId, createdAt, stages: string[] }] }`.
- Cap at 50 results to avoid pathological cases.

### 7.4 API: `GET /api/dev/v2/traces/[traceId]`

- Guard.
- Validate `traceId` against `^playground-\d+$` to prevent path traversal. Reject anything else with 400.
- Resolve `.pipeline-traces/{traceId}/`, read every subdirectory's `request.json` and `response.json`, return `{ traceId, stages: [{ name, request, response }] }`.
- JSON parse errors per file → skip that file but continue (defensive).

### 7.5 UI: `/dev/pipeline`

**Page (`page.tsx`)** — server component:

```tsx
import { notFound } from "next/navigation";
import { serverEnv } from "@/lib/env";
import { PlaygroundClient } from "./PlaygroundClient";

export default function Page() {
  if (serverEnv.NODE_ENV === "production") notFound();
  return <PlaygroundClient />;
}
```

**`PlaygroundClient.tsx`** — single client component. Layout (using existing shadcn primitives; no custom components):

```
┌─────────────────────────────────────────────────────────────────┐
│ Pipeline Playground · dev only · every run hits OpenAI (~$0.02) │ ← warning banner
├──────────────────┬──────────────────────────────────────────────┤
│ Stage: [Select ▾]│ ┌──── System Prompt ──────────────────────┐  │
│ Fixture:[Load ▾] │ │ <pre>...</pre>                          │  │
│                  │ └─────────────────────────────────────────┘  │
│ ┌──────────────┐ │ ┌──── User Prompt ────────────────────────┐  │
│ │  Input JSON  │ │ │ <pre>...</pre>                          │  │
│ │  <textarea>  │ │ └─────────────────────────────────────────┘  │
│ │              │ │ ┌──── Parsed Output ──────────────────────┐  │
│ │              │ │ │ <pre>{JSON.stringify(parsed, null, 2)}  │  │
│ └──────────────┘ │ └─────────────────────────────────────────┘  │
│ [Run]  [Clear]   │ ┌──── Raw Response ───────────────────────┐  │
│                  │ │ <pre>...</pre>            [collapsible] │  │
│ --- Recent runs  │ └─────────────────────────────────────────┘  │
│ • playground-...│  │ Usage: 1,820 in / 902 out · gpt-4o-mini  │  │
│ • playground-...│  │        latency 4,213 ms                  │  │
│ • playground-...│  │                                          │  │
└──────────────────┴──────────────────────────────────────────────┘
```

State shape:

```typescript
const [stage, setStage] = useState<PlaygroundStage>("evidence-pack");
const [fixture, setFixture] = useState<string>("default");
const [inputJson, setInputJson] = useState<string>(""); // raw text, parsed on Run
const [result, setResult] = useState<PlaygroundResult | null>(null);
const [error, setError] = useState<string | null>(null);
const [loading, setLoading] = useState(false);
const [recentTraces, setRecentTraces] = useState<TraceSummary[]>([]);
```

Behavior:

- Changing stage → clear `inputJson`, set `fixture` to `"default"`, auto-load the default fixture for that stage.
- Fixture dropdown populates `inputJson` with the corresponding `*.json` contents.
- "Run" → `JSON.parse(inputJson)`, show parse error inline if malformed, else `fetch("/api/dev/v2/run-stage", { method: "POST", body: JSON.stringify({ stage, input }) })`. Set loading + disable button.
- On success, set `result` and refresh `recentTraces` (fetch `/api/dev/v2/traces`).
- On error, show `error` above the output panels with the API-returned `message` + `code`.
- "Recent runs" list: click → fetch `/api/dev/v2/traces/:id`, show the contents in an expandable section below (read-only; this is the "diff against previous run" affordance).
- No editor library — plain `<textarea>` with `font-mono text-xs whitespace-pre` on both input and output panels. Internal tool, copy-paste into VSCode if you want syntax highlighting.

Components used (all already in `src/components/ui/`): `Select`, `Button`, `Textarea`, `Card`, `Alert`, `Badge`. No new UI primitives.

### 7.6 Middleware change

`src/proxy.ts` — add `"/dev(.*)"` to `isProtectedRoute` matcher:

```typescript
const isProtectedRoute = createRouteMatcher([
  "/feed(.*)",
  "/briefs(.*)",
  // ... existing entries
  "/dev(.*)", // ← NEW: dev pipeline playground (auth required)
  "/tracker/create(.*)",
]);
```

No `/api/dev/*` entry needed in `isProtectedRoute` — those routes do their own `auth()` check (defense in depth matches `send-test-email` precedent).

### 7.7 Rendered preview (option A)

**Goal:** let the user click "Rendered" in the output panel and see the parsed output rendered by the real brief / signal components — not just JSON.

**Why a new adapter instead of `buildBriefResponse()`:** the existing `buildBriefResponse(brief, briefConfig)` at `src/lib/services/brief-response-factory.ts` takes a DB-loaded `Brief` entity and enriches signals with `sourceCount` via a source-table join. Playground has no DB rows and shouldn't touch the DB. We write a thinner in-memory adapter that matches the same output contract (`BriefDeliveryResponse`) using only the pipeline output + evidence pack sources the user already supplied. Duplication is ~40 lines of pure field mapping; dev-only; acceptable.

**`render-adapters.ts` exports:**

```typescript
// Produces the exact shape BriefContent expects.
export function toBriefDeliveryResponse(args: {
  briefOutput: BriefOutputV2; // from brief-output stage
  evidenceSources?: EvidenceSource[]; // optional; provides URLs + publishers
}): BriefDeliveryResponse;

// Produces the Signal shape SignalDetailContent expects as initialSignal.
export function toSignal(args: {
  developmentCard: BriefOutputV2["developmentCards"][number];
  evidenceSources?: EvidenceSource[];
}): Signal;

// Produces the DevelopmentDetailOutput shape SignalDetailContent expects as initialDetail.
export function toDevelopmentDetail(
  detailOutput: DevelopmentDetailOutput,
): DevelopmentDetailOutput; // usually a pass-through; wrapped so caller doesn't need to know
```

All three functions:

- Take strictly typed Zod-parsed inputs (reusing `BriefOutputSchemaV2`, `DevelopmentDetailOutputSchema`, evidence pack schema)
- Do no I/O, no DB calls, no external imports beyond contracts
- Are safe to tree-shake from prod bundle (imported only from `/dev/pipeline/*`)

**`SignalDetailContent.tsx` change** — additive, non-breaking:

```typescript
interface SignalDetailContentProps {
  signalId: string;
  briefId?: string;
  // NEW — playground-only; production never sets these.
  initialSignal?: Signal;
  initialDetail?: DevelopmentDetailOutput;
}

// Inside the component:
const [signal, setSignal] = useState<Signal | null>(initialSignal ?? null);
const [detail, setDetail] = useState<DevelopmentDetailOutput | null>(
  initialDetail ?? null,
);

// Then guard the existing fetches:
useEffect(() => {
  if (initialSignal) return; // skip brief fetch
  // ... existing fetch-by-id logic
}, [signalId, briefId, initialSignal]);

useEffect(() => {
  if (initialDetail) return; // skip Call C fetch
  // ... existing detail fetch logic
}, [signal, initialDetail]);
```

Any existing caller (the real `page.tsx`) continues to work unchanged — `initialSignal` and `initialDetail` default to `undefined`, fetches run as before. Verified by the existing signal detail tests continuing to pass.

**UI: new "Rendered" tab in `PlaygroundClient`:**

- Visible only for stages whose output is renderable: `brief-output` → `<RenderedBriefPreview>`, `development-detail` → `<RenderedSignalPreview>`.
- For `development-detail`, the wrapper needs a companion `BriefOutputV2` to synthesize the parent `Signal` shape. Two ways to supply:
  1. If the last successful `brief-output` run is cached in component state, use that automatically.
  2. Else, a small "paste parent brief-output JSON" textarea inside the Rendered panel (similar UX to fixture loading).
- For stages A, B1, Q: the Rendered tab shows a disabled-state message ("This stage has no rendered page equivalent — review Parsed instead").
- Styling: the rendered preview sits inside a bordered container with a clear "RENDERED PREVIEW — seeded from playground output" label, so it's impossible to confuse with real app content.

**Adapter test** — minimum assertions:

- `toBriefDeliveryResponse` seeded from `brief-output.output.json` matches the `BriefDeliveryResponseSchema` contract (reuse existing schema for validation).
- `toSignal` produces a `Signal` with every field populated that `SignalDetailContent` reads (fullSummary, whyItMatters, actionItems, outlook, sources).
- `toDevelopmentDetail` is a pass-through with schema revalidation.

**Adapter edge cases to handle:**

- `developmentCards[n].sources` may reference source IDs that don't exist in `evidenceSources` — adapter emits the source with placeholder `{ url: "#", publisher: "(missing)" }` rather than throwing. Dev-only; visible as a clue the user supplied mismatched fixtures.
- `actionItems` / `outlook` may be absent in B2 output — adapter passes `undefined`; `SignalDetailContent`'s existing fallback logic handles it.
- `importanceTier` missing → default to `"medium"` in adapter.

**Time estimate:** ~3 hours (aligns with Explore agent's assessment). Adapter: ~45 min. Component wrappers: ~30 min. `SignalDetailContent` props refactor + regression check: ~30 min. Rendered tab UI: ~30 min. Testing: ~45 min.

### 7.8 Cost awareness

Banner at top of the page (plain text, red-tinted):

> Every run hits real OpenAI (~$0.001–$0.02 per stage). Trace files persist in `.pipeline-traces/playground-*/`.

Optional stretch (document, not build): `PLAYGROUND_MOCK=1` env var that short-circuits `runStageDry` to return the corresponding fixture's output without calling OpenAI. Useful for UI/layout iteration. Defer unless asked.

---

## 8. Workstream Breakdown

Total estimate ~1.5 engineering days (was 1 day; +0.5 day for Workstream F).

```
┌────────────────────────────────────┐
│ A. Extract fixtures to JSON        │ ─┐
│ E. Middleware matcher + tsconfig   │ ─┤
└────────────────────────────────────┘  │
                                        ▼
              ┌──────────────────────────────────┐
              │ B. runStageDry + input schemas + │
              │    stage-configs + unit test     │
              └──────────────────────────────────┘
                                        │
                                        ▼
              ┌──────────────────────────────────┐
              │ C. Three API routes + API tests  │
              └──────────────────────────────────┘
                                        │
                                        ▼
              ┌──────────────────────────────────┐
              │ D. Page + PlaygroundClient       │
              └──────────────────────────────────┘
                                        │
                                        ▼
              ┌──────────────────────────────────┐
              │ F. Render adapters + Rendered    │
              │    preview wrappers + SignalDe-  │
              │    tailContent optional props    │
              └──────────────────────────────────┘
```

**A. Shared fixtures** (parallel-safe)

- Copy inline constants from `pipeline-contract.test.ts` into `fixtures/*.output.json`.
- Create two new fixtures (`development-detail.input.json`, `qa-response.input.json`, `user-context.sample.json`) — hand-author realistic shapes matching the prompt builder signatures.
- Add typed re-exports in `fixtures/index.ts`.
- Update `pipeline-contract.test.ts` to import from `fixtures/`. Verify `pnpm jest pipeline-contract` still passes.

**B. Playground helper** (depends on A)

- Write `stage-configs.ts`, `input-schemas.ts`, `run-stage.ts`.
- Unit test covering all 5 stages (mock `structuredOutput`, assert prompt builder called with right args, schema/name passed, env var toggled + restored).

**C. API routes** (depends on B)

- Three handlers + input validation Zod schemas.
- Tests: production 404, unauth 401 (if we keep defense-in-depth), happy path with mocked `runStageDry`, malformed input 400, path-traversal `traceId` 400.

**D. UI** (depends on C — but scaffolding can start against mocked API)

- Server page + client component with Prompts/Parsed/Raw/Usage panels.
- No tests (dev tool).

**E. Middleware matcher + tsconfig verification** (independent, parallel with A)

- One-line change in `src/proxy.ts`.
- Verify `tsconfig.json` has `resolveJsonModule: true`.

**F. Rendered preview** (depends on D; can start against fixtures before C/D are done)

- Write `render-adapters.ts` with `toBriefDeliveryResponse`, `toSignal`, `toDevelopmentDetail` — pure, in-memory, no DB.
- Add optional `initialSignal` + `initialDetail` props to `SignalDetailContent.tsx`; guard existing `useEffect` fetches behind them. Verify existing signal detail tests still pass (regression gate — this is the only production code touched).
- Create `RenderedBriefPreview.tsx` (wraps `BriefContent`) and `RenderedSignalPreview.tsx` (wraps `SignalDetailContent`).
- Add "Rendered" tab to `PlaygroundClient` — visible only for `brief-output` and `development-detail` stages.
- Adapter unit tests seeded from the Workstream A fixtures.

---

## 9. Testing Strategy

**Unit tests** — required:

- `run-stage.test.ts` — each stage branch: correct prompt builder invoked with expected args, correct schema passed to `structuredOutput`, `PIPELINE_TRACE` set to `"1"` during call and restored after. Mock `structuredOutput` to return canned `{ parsed, raw: { usage: {...}, model: "..." } }`.
- `api/dev/v2/run-stage/route.test.ts` — production check returns 404, unauth returns 401, malformed body returns 400, happy path returns `{ success: true, data }`.
- `api/dev/v2/traces/[traceId]/route.test.ts` — path traversal (`../etc/passwd`) rejected, valid traceId reads expected JSON.
- `render-adapters.test.ts` — `toBriefDeliveryResponse(fixture)` validates against `BriefDeliveryResponseSchema`; `toSignal` handles missing sources with placeholder; `toDevelopmentDetail` is schema-safe.

**Regression tests** — must continue to pass:

- `pipeline-contract.test.ts` — no behavior drift in existing V2 pipeline code after fixture extraction.
- Any existing `SignalDetailContent` tests — confirm the new optional props don't alter default-path behavior. If no tests exist today, add a minimal one: render with no `initialSignal`/`initialDetail` → existing fetch path fires. This is the only production code touched by this plan.

**No E2E tests** — internal dev tool; click-through verification is sufficient.

**Manual verification** (see §11).

---

## 10. Migration & Rollout

No user-facing rollout. Merge directly to `main`. Ships behind:

- `NEXT_PUBLIC_ENABLE_PREVIEW=true` in `.env.local` (already the team's default for dev).
- `NODE_ENV === "development"` (production build hard-blocks at both page and API layer).

No migrations, no feature flag rollout plan, no beta cohort. Team uses it immediately; breakage only affects dev.

---

## 11. Verification

**Functional:**

1. `pnpm dev` → visit `/dev/pipeline` → page renders with stage picker.
2. For each of the 5 stages:
   - Pick stage, pick default fixture, click Run.
   - Within 30s, Parsed panel populates with valid output.
   - System Prompt and User Prompt panels show the exact strings sent.
   - Usage panel shows token counts and latency.
3. Edit `src/lib/ai/pipelines/brief/v2/prompts/developments-core.ts` (e.g., change one instruction word), save, rerun `developments-core` — System Prompt panel reflects the new text (confirms Turbopack hot-reload of server modules). If it doesn't, document this gotcha and add a note in the UI: "restart `pnpm dev` to pick up prompt changes."
4. `.pipeline-traces/playground-{ts}/{stage}/request.json` and `response.json` exist after each run.
5. Recent runs list shows the latest trace; clicking it loads its contents.

**Rendered preview (Workstream F):** 6. Run `brief-output` stage → click "Rendered" tab → `<BriefContent>` renders with the playground output. Executive summary and signal cards look identical to how they'd appear on the real brief page. 7. Run `development-detail` stage (with a companion `brief-output` fixture) → click "Rendered" tab → `<SignalDetailContent>` renders with title, significance block, bullet sections, sources. No network requests fire to `/api/brief/*` or `/api/signal/*` (confirmed in DevTools Network tab — `initialSignal`/`initialDetail` short-circuited the fetches). 8. Visit the real `/brief/[id]` and `/signal/[id]` routes with a known-good brief → pages still load normally (confirms the `SignalDetailContent` prop additions didn't break production rendering).

**No regressions:**

1. `pnpm tsc --noEmit` clean.
2. `pnpm jest pipeline-contract` green (confirms fixture extraction didn't drift data).
3. `pnpm jest v2/__tests__` full suite green.
4. `NEXT_PUBLIC_ENABLE_PREVIEW=false pnpm dev` → `/dev/pipeline` still renders (preview flag gates the UI render but server page is enabled — confirm current expected behavior; adjust if we want both-gated).
5. `NODE_ENV=production pnpm build && pnpm start` → `/dev/pipeline` returns 404; `POST /api/dev/v2/run-stage` returns 404. **This is the critical production-safety gate.**

**No DB side effects:**

1. Before playground use: `select count(*) from pipeline_runs, evidence_facts, brief_outputs;` (adjust table names to actual schema).
2. Run all 5 stages via playground.
3. Re-run counts — identical. If not, a DB-touching code path leaked into `runStageDry` and must be removed.

**Security gates:**

1. Attempt `GET /api/dev/v2/traces/../../../etc/passwd` → 400.
2. Attempt `POST /api/dev/v2/run-stage` in an incognito window (unauthed) → 401 or redirect.
3. Confirm `.pipeline-traces/` is in `.gitignore` (should already be).

---

## 12. Risk Assessment

| Risk                                                                              | Likelihood     | Impact                               | Mitigation                                                                                                                                                                                 |
| --------------------------------------------------------------------------------- | -------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cost overrun from unattended runs                                                 | Medium         | Low ($ cents per run, but compounds) | Cost banner on page; document `PLAYGROUND_MOCK` stretch work; no auto-rerun features in UI.                                                                                                |
| Prompt/module hot-reload inconsistency                                            | Medium         | Low                                  | Document in page header: "if prompt edits don't reflect, restart `pnpm dev`." Turbopack generally handles TS hot reload, but Next.js server modules occasionally need restart.             |
| Stage signature drift (someone refactors a prompt builder)                        | Low            | Medium (playground breaks)           | TypeScript catches signature changes at `pnpm tsc --noEmit`. Unit tests verify wiring. Acceptable — fix in the same PR as the refactor.                                                    |
| Path traversal on traces endpoint                                                 | Low if guarded | High                                 | Regex `^playground-\d+$` on `traceId` input. Zero user-supplied path segments reach the filesystem otherwise. Covered by unit test.                                                        |
| Production accidentally exposes `/dev/*`                                          | Low            | High                                 | Triple-lock: middleware auth + server-side `NODE_ENV` check (both page + all API routes) + client-side `isPreviewEnabled()`. Verified in rollout checklist #5.                             |
| `.pipeline-traces/` directory bloat over weeks of use                             | Medium         | Low                                  | Document manual cleanup (`rm -rf .pipeline-traces/playground-*`). Optional stretch: "Clear playground traces" button.                                                                      |
| `process.env.PIPELINE_TRACE` toggling is not concurrency-safe                     | Low            | Low                                  | Playground is single-developer dev use; concurrent calls in one process would collide but harmlessly (both get traced). Document, don't fix.                                               |
| `SignalDetailContent` optional-prop refactor breaks production signal detail page | Low            | High                                 | Props default to `undefined`; `useEffect` guards are additive early-returns — existing code path unchanged. Regression-tested in Workstream F verification step 8.                         |
| Render adapter field-mapping drift from the real `buildBriefResponse()`           | Medium         | Low (dev-only)                       | Adapter tests validate output against the same `BriefDeliveryResponseSchema` the real response factory uses. If a field renames in the contract, both paths break together; tests flag it. |
| Rendered preview confused with real app content                                   | Low            | Low                                  | Explicit "RENDERED PREVIEW — seeded from playground output" banner + bordered container around the preview.                                                                                |

---

## 13. UX Assumptions (no design plan)

The user explicitly stated: "we just need a ui that can accomodate all the functional element … the key is we need to be able to edit/review the prompt input and response output easily." Assumptions I'm making:

- Single page, two-column layout. Left: input controls. Right: output panels. No navigation, no saved workspaces, no diffing UI.
- Plain `<textarea>` for JSON input — no Monaco/CodeMirror. Monospace font + generous height. Copy-paste into an editor is an acceptable escape hatch.
- Output rendered as `<pre>` blocks with `JSON.stringify(..., null, 2)` — no syntax highlighting.
- "Recent runs" is a flat list of trace IDs sorted by timestamp. No tagging, no search.
- No dark mode–specific work; inherits existing app theme.
- Page inherits the `(app)` layout's Header — acceptable since this is an authenticated dev tool; the Header doesn't interfere.

If any of these prove wrong in practice, iteration is cheap — this is one client component.

---

## 14. Out of Scope

- Production feature flag, rollout cohort, observability — none needed.
- Repository/actor pattern work — not applicable (no persistence).
- Cost governance (rate limits, daily caps) — dev-only, single-user, trusted.
- UI polish beyond what's needed to read JSON.
- Multi-stage pipeline runs (A→B→C chained) — single-stage only per the plan.
- `PLAYGROUND_MOCK` offline mode — deferred to stretch unless asked.
- Diff viewer between two runs — defer; `.pipeline-traces/` files are diff-able with `git diff --no-index` if needed.
