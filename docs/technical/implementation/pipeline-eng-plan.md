# Staged AI Pipeline V2 — Engineering Plan

## Context

**Problem:** Current pipeline (`BriefPipelineV1`) does everything in a single OpenAI call — web search, clustering, full digest generation, and detail generation. This causes:

- Giant single-call JSON overruns
- Shallow generic summaries (model overloaded with instructions)
- Repeated web calls for follow-up questions
- No fact retrieval for grounded Q&A
- Inability to use different models per task

**Goal:** Implement a staged pipeline (A → B1 → B2 → C → Q) that separates evidence gathering from synthesis, stores atomic facts with embeddings for retrieval, and produces the same UI output with better depth/specificity.

**Reference docs:**

- `docs/technical/new-query-pipeline.md` — High-level design
- `docs/technical/prompt-best-practice.md` — Prompt engineering best practices

---

## Architecture Overview

```
Call A  → EvidencePack    (1 web_search → sources + atomic facts + embeddings)
Call B1 → DevelopmentsCore (cluster facts → neutral developments)
Call B2 → DigestOutput     (personalize + fullSummary + whyItMatters per dev)
         → Assembly        (merge B1+B2 → Signal[] → brief_deliveries.content)
Call C  → DevelopmentDetail (on demand → actionItems, outlook, suggestedFollowUps)
Call Q  → Q&A              (hybrid fact retrieval → tool-free synthesis)
```

**Key decisions:**

1. **Hybrid detail**: B2 generates fullSummary+whyItMatters (brief page works immediately). C generates actionItems/outlook/followUps on demand with progressive loading.
2. **Normalized facts table**: Each fact is its own row with pgvector embedding column for RAG.
3. **OpenAI-only with abstraction**: All stages use OpenAI, but interfaces allow future provider swap.

### How embeddings work

- **OpenAI Embedding API** (`text-embedding-3-small`) = the model that converts text → numerical vector (1536 floats). Just an API call, no storage.
- **pgvector in Supabase** = PostgreSQL extension that stores vectors in columns, indexes them (ivfflat), and runs cosine similarity queries.
- Flow: fact text → OpenAI API → `[0.023, -0.041, ...]` → stored in `evidence_facts.embedding vector(1536)` → queried via `<=>` operator.

### Where vector search is used

| Stage                | Uses vector search? | How facts flow                                                             |
| -------------------- | ------------------- | -------------------------------------------------------------------------- |
| Call A (evidence)    | No                  | Web search → extract all facts                                             |
| Call B1 (clustering) | No                  | ALL facts passed to LLM (up to 120 × 220 chars ≈ 7k tokens)                |
| Call B2 (digest)     | No                  | DevelopmentsCore + top facts per dev (optional app-side heuristic scoring) |
| Call C (detail)      | No                  | Development's evidence_fact_ids from B1                                    |
| Call Q (Q&A)         | **Yes**             | Hybrid vector + keyword retrieval                                          |

Embeddings/pgvector exist solely for Q&A retrieval. Brief generation (A→B1→B2) is purely LLM-driven with direct fact passing.

### Backward compatibility removal

The assembly layer (`v2/assembly.ts`, ~50 lines) is a disposable bridge. To remove once V2 is stable:

1. Modify `buildBriefDeliveryResponse()` to read from new tables directly
2. Stop writing to `brief_deliveries.content`
3. Delete `assembly.ts`
4. Optionally drop the `content` JSONB column

### Enrichment readiness

The normalized facts table natively supports paid enrichment (extra web searches) without rearchitecture. To add later:

- Add `batch` SMALLINT column to `evidence_facts` + `evidence_sources` (additive migration)
- Add `text_hash` TEXT column to `evidence_facts` for deduplication (additive migration)
- Enrichment flow: Call A again → dedupe → INSERT new facts → re-embed → re-run B1+B2
- New facts are just more rows in the same tables; existing stages already read all facts for a run_id

---

## Phase 1: Database Migrations

10 migration files starting at `20260317000000`. All new tables use service-role-only RLS.

### New Tables

| Table                 | Purpose                      | Key Columns                                                                                         |
| --------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------- |
| `pipeline_runs`       | Track multi-stage execution  | brief_id, run_date, status (pending→evidence_ready→core_ready→digest_ready→error)                   |
| `evidence_sources`    | Individual source rows       | run_id, url, title, publisher, published_at                                                         |
| `evidence_facts`      | Atomic facts with embeddings | run_id, text(220), source_ids[], entities[], tags[], event_date, confidence, embedding vector(1536) |
| `developments_core`   | Neutral clustering output    | run_id, headline_neutral, preview_bullets[], evidence_fact_ids[], source_count                      |
| `digest_outputs`      | Personalized digest output   | run_id, executive_summary JSONB, development_cards JSONB                                            |
| `development_details` | On-demand detail output      | run_id, development_id, detail JSONB                                                                |
| `qa_cache`            | Q&A response cache           | run_id, scope_type, question_hash, answer JSONB                                                     |

### Key Indexes

- GIN on `evidence_facts.entities` and `evidence_facts.tags` (keyword retrieval)
- ivfflat on `evidence_facts.embedding` (vector similarity search)
- UNIQUE on `(pipeline_runs.brief_id, run_date)` (idempotency)

### SQL Function

`retrieve_relevant_facts(run_id, query_embedding, entity_filter, tag_filter, development_id, limit)` — hybrid scoring with development membership as a boost:

```
score = 0.5 × cosine_similarity(embedding, query)
      + 0.3 × keyword_overlap(entities ∩ query_entities + tags ∩ query_tags)
      + 0.2 × development_membership (1.0 if fact is in the scoped development, 0.0 otherwise)
```

When `development_id` is NULL (digest-scoped Q&A), the membership bonus is skipped and weights rebalance to 0.7/0.3. This ensures development membership is a **boost signal, not a filter** — semantically relevant facts from other developments can still surface.

### Files to create:

```
supabase/migrations/20260317000000_enable_pgvector.sql
supabase/migrations/20260317000001_create_pipeline_runs.sql
supabase/migrations/20260317000002_create_evidence_tables.sql
supabase/migrations/20260317000003_create_developments_core.sql
supabase/migrations/20260317000004_create_digest_outputs.sql
supabase/migrations/20260317000005_create_development_details.sql
supabase/migrations/20260317000006_create_qa_cache.sql
supabase/migrations/20260317000007_create_embedding_index.sql
supabase/migrations/20260317000008_rls_pipeline_tables.sql
supabase/migrations/20260317000009_fn_hybrid_fact_retrieval.sql
```

---

## Phase 2: Pipeline V2 Scaffolding

### File Structure

```
src/lib/ai/pipelines/brief/v2/
  index.ts                    — BriefPipelineV2 orchestrator
  types.ts                    — V2 intermediate types
  assembly.ts                 — Signal[] assembly from B1+B2
  schemas/
    evidence-pack.ts          — Call A schema
    developments-core.ts      — Call B1 schema
    digest-output.ts          — Call B2 schema
    development-detail.ts     — Call C schema
    qa-response.ts            — Call Q schema
  stages/
    evidence-pack.ts          — EvidencePackStage
    developments-core.ts      — DevelopmentsCoreStage
    digest-output.ts          — DigestOutputStage
    development-detail.ts     — DevelopmentDetailStage
    qa-response.ts            — QAResponseStage
  prompts/
    evidence-pack.ts
    developments-core.ts
    digest-output.ts
    development-detail.ts
    qa-response.ts
```

### New Repository/Service Files

```
src/lib/db/repositories/pipeline-repository.ts
src/lib/db/repositories/evidence-repository.ts
src/lib/db/repositories/development-core-repository.ts
src/lib/db/repositories/digest-output-repository.ts
src/lib/db/repositories/detail-repository.ts
src/lib/db/repositories/qa-repository.ts
src/lib/ai/provider/openai-embeddings.ts
src/lib/services/embedding-service.ts
src/lib/services/fact-retrieval-service.ts
src/lib/services/detail-service.ts
```

### Files to Modify

```
src/lib/ai/config.ts              — Add AI_PIPELINE_VERSION, per-stage model configs
src/lib/ai/gateway.ts             — Wire V2 via feature flag
src/lib/ai/gateway-types.ts       — Add QAInput/QAResult, DetailInput types
src/lib/ai/pipelines/types.ts     — Add QAPipeline interface
src/app/actions/intelligence-assist-actions.ts  — Add fact retrieval for V2 Q&A
src/app/(app)/signal/[id]/SignalDetailContent.tsx  — Progressive detail loading
```

### New API Route

```
src/app/api/signal/[id]/detail/route.ts  — POST, triggers on-demand Call C
```

---

## Phase 3: Stage Schemas (Zod)

All schemas follow best practices: `maxLength` on strings, bounded arrays, `strict: true`.

### Call A — EvidencePack

```typescript
const EvidencePackOutputSchema = z.object({
  sources: z
    .array(
      z.object({
        sourceId: z.string().max(40),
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
        factId: z.string().max(40),
        text: z.string().max(220), // Atomic, paraphrased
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
```

### Call B1 — DevelopmentsCore

```typescript
const DevelopmentsCoreOutputSchema = z.object({
  developments: z
    .array(
      z.object({
        developmentId: z.string().max(40),
        headlineNeutral: z.string().max(120),
        previewBulletsNeutral: z.array(z.string().max(180)).min(2).max(4),
        evidenceFactIds: z.array(z.string()).min(4).max(20),
        sourceIds: z.array(z.string()).min(1).max(15),
        sourceCount: z.number().int().min(1),
      }),
    )
    .min(3)
    .max(7),
});
```

### Call B2 — DigestOutput

```typescript
const DigestOutputSchemaV2 = z.object({
  executiveSummary: z.object({
    bottomLine: z.string().max(320),
    whyItMatters: z.string().max(320),
    actionNeeded: z.string().max(240),
    whatToWatch: z.string().max(240),
  }),
  developmentCards: z
    .array(
      z.object({
        developmentId: z.string().max(40),
        importanceTier: z.enum(["high", "medium", "low"]),
        significance: z.string().max(360),
        actionHint: z.string().max(200),
        fullSummary: z.array(z.string().max(260)).min(3).max(5),
        whyItMatters: z.array(z.string().max(260)).min(3).max(5),
      }),
    )
    .min(3)
    .max(7),
});
```

### Call C — DevelopmentDetail

```typescript
const DevelopmentDetailOutputSchema = z.object({
  developmentId: z.string().max(40),
  actionItems: z.array(z.string().max(180)).min(2).max(4),
  outlook: z.array(z.string().max(220)).min(1).max(3),
  suggestedFollowUps: z
    .array(
      z.object({
        label: z.string().max(160),
        promptKey: z.string().max(80),
        contextAnswerable: z.boolean(),
      }),
    )
    .min(2)
    .max(3),
  freeFormExample: z.string().max(160),
});
```

### Call Q — QAResponse

```typescript
const QAResponseSchema = z.object({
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
```

---

## Phase 4: Stage Prompts

All prompts follow best practices: schema handles structure, prompt handles behavior. Short, no examples.

### Call A — Evidence Pack

**System**: "You are building an evidence notebook from web sources. Use web_search exactly once within TIME_WINDOW and GEO_SCOPE. Output: source metadata + atomic paraphrased facts linked to sources, with entities/tags/dates/numbers. No speculation. If unsure, mark confidence low. Return JSON matching schema exactly."

**User**: TRACKING_FOCUS, GEO_SCOPE, TIME_WINDOW, LIMITS (MAX_SOURCES=25, MAX_FACTS=120)

**Config**: `gpt-4o-mini`, `tools: [web_search]`, `tool_choice: "required"`, `max_tool_calls: 1`, `maxOutputTokens: 6000`

### Call B1 — Clustering

**System**: "Cluster facts into 3-7 KEY DEVELOPMENTS. Use only provided facts. For each: neutral headline, 2-4 factual bullets, evidenceFactIds (8-20). Prefer facts with dates/numbers. Merge overlapping events. Return JSON matching schema exactly."

**User**: `{ sources, facts }` from Call A

**Config**: `gpt-4o-mini`, no tools, `maxOutputTokens: 3000`

### Call B2 — Digest

**System**: "Generate a personalized digest. Do not change developments or facts. Personalize: importanceTier, executive summary, significance, actionHint, fullSummary, whyItMatters. Be specific — use dates/numbers from facts. No speculation. Return JSON matching schema exactly."

**User**: USER_CONTEXT (industry, role, interests), DevelopmentsCore, top facts per development

**Config**: `gpt-4o-mini`, no tools, `maxOutputTokens: 5000`

### Call C — Detail (on demand)

**System**: "Expand one development using ONLY provided facts/sources. Personalize actions/outlook to user context. If info insufficient, note 'not in evidence snapshot.' Return JSON matching schema exactly."

**User**: USER_CONTEXT, DevelopmentCard, SupportingFacts, Sources

**Config**: `gpt-4o-mini`, no tools, `maxOutputTokens: 2500`

### Call Q — Q&A

**System**: "Answer using ONLY provided context and facts. Cite usedFactIds. If not answerable, set needsWeb=true and propose suggestedWebQueries. Return JSON matching schema exactly."

**User**: QUESTION, SCOPE, relevant digest outputs + retrieved facts

**Config**: `gpt-4o-mini`, no tools, `maxOutputTokens: 2000`

---

## Phase 5: Assembly & Backward Compatibility

### Assembly Logic (`v2/assembly.ts`)

Merges B1 (DevelopmentsCore) + B2 (DigestOutput) + sources from evidence_sources → `Signal[]`:

```
Signal.id        = hash(headlineNeutral + sorted source urls)
Signal.title     = DevelopmentsCore.headlineNeutral
Signal.bullets   = DevelopmentsCore.previewBulletsNeutral
Signal.fullSummary   = DigestOutput.developmentCards[].fullSummary
Signal.whyItMatters  = DigestOutput.developmentCards[].whyItMatters
Signal.importance    = DigestOutput.developmentCards[].importanceTier
Signal.significance  = DigestOutput.developmentCards[].significance
Signal.actionHint    = DigestOutput.developmentCards[].actionHint
Signal.sources       = evidence_sources filtered by DevelopmentsCore.sourceIds
Signal.sourceCount   = len(sources)
Signal.actionItems   = undefined  (until Call C)
Signal.outlook       = undefined  (until Call C)
Signal.suggestedFollowUps = undefined  (until Call C)
Signal.freeFormExample    = undefined  (until Call C)
```

Assembled Signal[] is written to `brief_deliveries.content` as `{ signals, summary, generatedAt, trackerTitle, trackerDescription }` — **identical shape to V1**. The `buildBriefDeliveryResponse()` factory (`src/lib/services/digest-response-factory.ts`) requires zero changes.

### After Call C (on-demand detail):

Update `brief_deliveries.content` to patch the signal with detail fields. This makes the next read of the brief include the enriched data.

---

## Phase 6: Embedding & Retrieval

### Embedding Provider (`src/lib/ai/provider/openai-embeddings.ts`)

- Uses `text-embedding-3-small` (1536 dims, $0.02/1M tokens)
- Batch processing: chunks of 100 texts
- Called immediately after Call A stores facts

### Embedding Service (`src/lib/services/embedding-service.ts`)

- `embedFactsForRun(runId)`: loads facts where embedding IS NULL, embeds, updates rows
- Cost: ~120 facts × ~50 tokens = 6000 tokens per run → $0.00012

### Fact Retrieval Service (`src/lib/services/fact-retrieval-service.ts`)

- `retrieveRelevantFacts(runId, query, options?)`:
  1. Embed query via `batchEmbed([query])`
  2. Extract keywords (simple tokenizer + stopwords → entities/tags)
  3. Call `retrieve_relevant_facts` SQL function with optional `developmentId`
  4. Return scored facts

### SQL Function (hybrid scoring with development boost):

```
For development-scoped Q&A (developmentId provided):
  score = 0.5 × vector_similarity + 0.3 × keyword_match + 0.2 × in_development_bonus

For digest-scoped Q&A (no developmentId):
  score = 0.7 × vector_similarity + 0.3 × keyword_match
```

Development membership is a **boost signal, not a filter**:

- Facts IN the scoped development get a 0.2 bonus (topically relevant)
- Facts from OTHER developments can still surface if semantically relevant
- This handles cross-development questions naturally

---

## Phase 7: Feature Flag & Gateway

### Config (`src/lib/ai/config.ts`)

```typescript
export const AI_PIPELINE_VERSION: "v1" | "v2" =
  (process.env.AI_PIPELINE_VERSION as "v1" | "v2") || "v1";
```

### Gateway (`src/lib/ai/gateway.ts`)

```typescript
brief: pipelines?.brief ??
  (AI_PIPELINE_VERSION === "v2" ? new BriefPipelineV2() : new BriefPipelineV1()),
```

V1 remains default and serves as fallback. No code path changes for V1.

---

## Phase 8: On-Demand Detail API

### New Route: `POST /api/signal/[id]/detail`

1. Auth check
2. Load brief_delivery by digestId → get brief_id + run_date
3. Look up pipeline_run by (brief_id, run_date)
4. Find developments_core row matching signal ID
5. Call `getOrGenerateDetail(runId, developmentCoreId)` — checks cache first
6. Return detail JSON

### Client: `SignalDetailContent.tsx`

- Display fullSummary + whyItMatters immediately (from B2)
- If actionItems undefined → fetch `POST /api/signal/${id}/detail`
- Progressive loading: show ACTION/OUTLOOK/FOLLOW-UPS sections as they arrive

---

## Implementation Order

| #   | Task                               | Depends On | Files                                                   |
| --- | ---------------------------------- | ---------- | ------------------------------------------------------- |
| 1   | Database migrations (all 10)       | —          | `supabase/migrations/`                                  |
| 2   | Repository files (6 new)           | 1          | `src/lib/db/repositories/`                              |
| 3   | Zod schemas (5)                    | —          | `v2/schemas/`                                           |
| 4   | V2 types + gateway types           | 3          | `v2/types.ts`, `gateway-types.ts`, `pipelines/types.ts` |
| 5   | Prompt builders (5)                | —          | `v2/prompts/`                                           |
| 6   | Embedding provider                 | —          | `provider/openai-embeddings.ts`                         |
| 7   | Call A: EvidencePackStage          | 2,3,5,6    | `v2/stages/evidence-pack.ts`                            |
| 8   | Embedding service                  | 6,7        | `services/embedding-service.ts`                         |
| 9   | Call B1: DevelopmentsCoreStage     | 2,3,5      | `v2/stages/developments-core.ts`                        |
| 10  | Call B2: DigestOutputStage         | 2,3,5      | `v2/stages/digest-output.ts`                            |
| 11  | Assembly logic                     | 3          | `v2/assembly.ts`                                        |
| 12  | BriefPipelineV2 orchestrator       | 7-11       | `v2/index.ts`                                           |
| 13  | Feature flag + gateway wiring      | 12         | `config.ts`, `gateway.ts`                               |
| 14  | Call C: DevelopmentDetailStage     | 2,3,5      | `v2/stages/development-detail.ts`                       |
| 15  | Detail service + API route         | 14         | `services/detail-service.ts`, `api/signal/[id]/detail/` |
| 16  | Progressive loading UI             | 15         | `SignalDetailContent.tsx`                               |
| 17  | Fact retrieval service             | 6,8        | `services/fact-retrieval-service.ts`                    |
| 18  | Call Q: QAResponseStage            | 2,3,5,17   | `v2/stages/qa-response.ts`                              |
| 19  | Intelligence assist upgrade        | 18         | `actions/intelligence-assist-actions.ts`                |
| 20  | Unit tests (all stages + assembly) | 7-18       | `v2/__tests__/`                                         |
| 21  | Integration test (full pipeline)   | 12         | `v2/__tests__/pipeline-v2.test.ts`                      |

---

## Verification Checklist

### Backward Compatibility

- [ ] `GET /api/brief/[id]` returns identical response shape for V2 deliveries
- [ ] `BriefDeliveryResponseSchema.parse()` succeeds on V2 assembled content
- [ ] Email template renders V2 signals without error
- [ ] Feature flag rollback to V1 works without DB conflicts

### Pipeline Correctness

- [ ] Call A: ≥10 facts, ≥3 sources for standard query
- [ ] Call B1: 3-7 developments, each with 4-20 evidence fact IDs
- [ ] Call B2: max 2 "high" importance; fullSummary + whyItMatters per development
- [ ] Assembled Signal[]: all required fields present (id, title, bullets, fullSummary, whyItMatters, sources, sourceCount, importance, significance, actionHint)
- [ ] pipeline_runs.status transitions correctly through stages
- [ ] Stage failure → status="error" with error_message

### Detail On-Demand

- [ ] `POST /api/signal/[id]/detail` returns actionItems, outlook, suggestedFollowUps
- [ ] Cached on second request (no duplicate AI call)
- [ ] brief_deliveries.content patched with detail fields
- [ ] UI progressive loading works (partial → full)

### Q&A Enhancement

- [ ] Fact retrieval returns top-20 facts by hybrid score
- [ ] Q&A response includes usedFactIds
- [ ] needsWeb=true for out-of-scope questions
- [ ] V1 fallback works for pre-V2 digests

### Performance

- [ ] Full pipeline (A→B1→B2) < 90 seconds
- [ ] Embedding (120 facts) < 5 seconds
- [ ] Fact retrieval query < 200ms
- [ ] On-demand detail (Call C) < 15 seconds

---

## Critical Existing Files

| File                                             | Role                                                                   |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| `src/lib/ai/pipelines/brief/v1.ts`               | Pattern to follow for V2 stages                                        |
| `src/lib/ai/provider/openai-responses.ts`        | `structuredOutput()` — all V2 stages reuse this                        |
| `src/lib/ai/gateway.ts`                          | Wire V2 via feature flag                                               |
| `src/lib/ai/config.ts`                           | Add pipeline version + per-stage configs                               |
| `src/lib/services/digest-service.ts`             | Cache-first logic (V2 integrates here)                                 |
| `src/lib/services/digest-response-factory.ts`    | Assembly contract — V2 must match `BriefDeliveryContent` shape         |
| `src/lib/db/types/brief-types.ts`                | `BriefDeliveryContent` interface — V2 assembly target                  |
| `src/lib/ai/pipelines/security.ts`               | `buildSystemMessage()`, `wrapUserContent()` — reuse for all V2 prompts |
| `src/lib/ai/pipelines/intelligence-assist/v1.ts` | Current Q&A — modify to use fact retrieval for V2                      |
