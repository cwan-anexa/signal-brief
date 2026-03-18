# One-Search Snapshot Digest System (Static Output, Re-analysis Ready)

## TL;DR

- **Exactly 1 web_search per digest run** → produce a **structured EvidencePack** (sources + paraphrased atomic facts).
- Then **tool-free** calls generate:
  - **DevelopmentsCore** (stable clustering + fact links)
  - **DigestOutput** (static, personalized once at creation time)
  - **DevelopmentDetailOutput** (static, generated on demand)
- **Q&A is tool-free by default** using retrieval over stored facts + outputs.
- **Paid enrichment** appends an EvidenceDelta and re-runs tool-free synthesis.

This design avoids:

- giant single-call JSON overruns
- shallow generic summaries
- repeated web calls for follow-up questions
- “caching personality” complexity (no lensKey, no preference snapshot required)

---

## 1) Invariants and Scope

### 1.1 Invariants

1. **One web search per run** (per user per time bucket).
2. **EvidencePack + clustering are stable** within a run.
3. Digests are **static after generation** (you don’t re-render old runs when preferences change).
4. No verbatim article text stored or displayed.

### 1.2 What “re-analysis” means here

“Re-analysis” = generating **new interpretations** from the same stored snapshot, without new web calls:

- alternative framing
- deeper reasoning
- role/team-specific actions
- answering questions by grounding on stored facts

You can do re-analysis during Q&A or via optional “reframe” actions, but the original digest remains static.

---

## 2) DB Storage: Minimal Tables and Fields

### 2.1 `digest_runs`

One row per digest run.

- `run_id` (PK)
- `user_id`
- `tracker_id`
- `locale` (string or JSON)
- `time_window_start` (UTC)
- `time_window_end` (UTC)
- `created_at` (UTC)
- `status` (`evidence_ready`, `core_ready`, `digest_ready`, `error`)
- `model_notes` (optional: model/version used for each call, debug flags)

### 2.2 `evidence_packs`

Store the single-search snapshot.

- `evidence_pack_id` (PK) (often equals `run_id`)
- `run_id` (FK)
- `sources_json` (JSON) ← metadata only
- `facts_json` (JSON) ← paraphrased atomic facts
- `created_at`
- Optional indices (recommended for speed):
  - `fact_entity_index` (JSON or separate table)
  - `fact_tag_index`
  - `fact_embeddings_ref` (if using vectors)

**EvidencePack schema (high level):**

- `sources[]`: `{ sourceId, url, title, publisher, publishedAt, type? }`
- `facts[]`: `{ factId, text, sourceIds[], entities[], tags[], eventDate?, numbers?, confidence }`

### 2.3 `developments_core`

Stable clustering + fact links. (No personalization.)

- `run_id` (FK, PK-part)
- `developments_core_json` (JSON)
- `created_at`

Each development core:

- `developmentId`
- `headlineNeutral`
- `previewBulletsNeutral` (2–4 factual bullets)
- `evidenceFactIds[]` (recommended 8–20)
- `sourceIds[]` (or derive from factIds)
- `sourceCount`

> This table is the glue that makes downstream detail/Q&A cheap and grounded.

### 2.4 `digest_outputs`

Static digest output (personalized once at creation).

- `run_id` (FK, PK-part)
- `executive_summary_json` (JSON)
- `development_cards_json` (JSON) (personalized fields per development)
- `created_at`
- `model_info` (model/version)

Development cards store (at minimum):

- `developmentId` (must match core)
- `importanceTier` (high/medium/low)
- `significance` (1–2 sentences)
- `actionHint` (1 sentence)
- Optionally include:
  - `headlineNeutral` / `previewBulletsNeutral` duplicated for convenience
  - `evidenceFactIds[]` duplicated (recommended)

### 2.5 `development_details`

Static per-development detail output (generated on demand).

- `run_id` (FK, PK-part)
- `development_id` (PK-part)
- `detail_json` (JSON)
- `created_at`
- `model_info`

Detail includes:

- fullSummaryBullets (3–5)
- whyItMattersBullets (3–5)
- actionItems (2–4)
- outlook (1–3)
- suggestedFollowUps (2–3 with `contextAnswerable`)
- freeFormExample
- sources[] + sourceCount
- (recommended) supportMap: bullet/action → supportingFactIds[] (optional)

### 2.6 `qa_cache` (optional but useful)

Cache Q&A by question hash, not personality.

- `run_id`
- `scope_type` (`digest` or `development`)
- `scope_id` (nullable; developmentId if scope_type=development)
- `question_hash` (PK-part)
- `answer_json`
- `created_at`

---

## 3) Call Flow (Responses API)

### Overview

| Call          | Output                                   |                 Tools | Frequency    |
| ------------- | ---------------------------------------- | --------------------: | ------------ |
| A             | EvidencePack                             | ✅ web_search (max 1) | once per run |
| B1            | DevelopmentsCore                         |               ❌ none | once per run |
| B2            | DigestOutput (static, personalized)      |               ❌ none | once per run |
| C             | DevelopmentDetail (static, personalized) |               ❌ none | on demand    |
| Q             | Q&A response                             |     ❌ none (default) | user-driven  |
| Enrich (paid) | EvidenceDelta                            |         ✅ web_search | optional     |

**Critical rule:** After Call A, all other calls are tool-free unless user pays credits.

---

## 4) Call Templates (Structure + Prompts)

> Notes:
>
> - Use **Structured Outputs** (json_schema, strict) for every call.
> - Use aggressive caps (`maxLength`, array maxItems) to prevent token overruns.
> - Avoid `previous_response_id` for app flow. Instead: load from DB and pass minimal required context.

### 4.1 Call A — EvidencePack Snapshot (ONLY web_search)

**Intent:** turn hidden retrieval into a durable, structured notebook of facts.

**Tool config:**

- `tools: [{ type: "web_search", search_context_size: "high" }]`
- `max_tool_calls: 1`
- `tool_choice: "required"`

**System prompt (Call A):**
You are building an evidence notebook from web sources.
Use web_search exactly once within TIME_WINDOW and GEO_SCOPE.
Output:

- sources metadata (url, title, publisher, publishedAt)
- atomic paraphrased facts (no verbatim), each linked to 1+ sources
- entities/tags/eventDate/numbers when present
  No speculation. If unsure, mark confidence low.
  Respect limits and output JSON matching schema exactly.

**User prompt (Call A):**
TRACKING_FOCUS: …
GEO_SCOPE: …
TIME_WINDOW: …

LIMITS:

- MAX_SOURCES: 25
- MAX_FACTS_TOTAL: 120
- FACTS_PER_SOURCE_TARGET: 5
- FACT_TEXT_MAX_CHARS: 220

Return ONLY EvidencePack.

**What you store:**

- evidence_packs.sources_json
- evidence_packs.facts_json

---

### 4.2 Call B1 — DevelopmentsCore (cluster facts, tool-free)

**Intent:** stable clustering independent of personalization.

**System prompt (B1):**
Cluster the EvidencePack facts into 3–7 distinct KEY DEVELOPMENTS (events/trends), not articles.
Do not add new facts. Use only the provided facts.
For each development:

- neutral headline + 2–4 factual preview bullets
- include evidenceFactIds[] (8–20) that support it
- derive sourceIds/sourceCount from those facts
  Avoid duplicate developments; merge overlapping events.
  Output JSON only, matching schema exactly.

**User input (B1):**
EvidencePack: { sources[], facts[] }

**What you store:**

- developments_core.developments_core_json

---

### 4.3 Call B2 — DigestOutput (static, personalized once, tool-free)

**Intent:** personalize interpretation without changing clusters.

**System prompt (B2):**
You are generating a digest for a specific user.
Do not change the underlying developments or facts.
Personalize ONLY:

- importanceTier (high/medium/low)
- executive summary framing
- significance prose
- actionHint and actionItems suggestions (high-level; still grounded)

Be specific. Use dates/numbers from facts where available.
No speculation beyond facts.
Output JSON only, matching schema exactly.

**User input (B2):**
USER_CONTEXT (lightweight; only what you already collect):

- industry: …
- role: …
- current interests/angle (free text or tags): …
- constraints (optional): …

DevelopmentsCore: …
(Optionally) provide top facts per development (selected by app; see Section 5).

**What you store:**

- digest_outputs.executive_summary_json
- digest_outputs.development_cards_json

---

### 4.4 Call C — DevelopmentDetail (static, personalized, tool-free, on demand)

**System prompt (C):**
Expand one development using ONLY the provided facts/sources.
Keep “what happened” factual.
Personalize “why it matters”, actions, outlook to the user context.
If info is insufficient for a detail, explicitly note “not in evidence snapshot.”
Output JSON only, matching schema exactly.

**User input (C):**
USER_CONTEXT: …
DevelopmentCard (from digest_outputs): …
SupportingFacts (facts by evidenceFactIds): …
Sources (derived from fact.sourceIds): …

**What you store:**

- development_details.detail_json

---

### 4.5 Call Q — Q&A (tool-free by default)

**System prompt (Q):**
Answer the user’s question using ONLY the provided digest/development context and facts.
Cite by returning usedFactIds and usedDevelopmentIds.
If not answerable from context, return needsWeb=true and propose 2–3 suggestedWebQueries.
Output JSON only.

**User input (Q):**
Question: …
Scope: digest or developmentId
Context payload:

- digest executive summary + dev cards
- if scoped to development: its detail if exists + its supporting facts
- plus top-k relevant facts (retrieved; see Section 6)

**Optional cache:**

- store by run_id + scope + question_hash in qa_cache

---

## 5) How Digest & Developments Choose Facts from EvidencePack

This is the key to avoiding shallow output while keeping one search.

### 5.1 EvidencePack fact design (so selection is possible)

Each fact should be:

- atomic (one claim per fact)
- tagged (topic tags)
- entity-linked (companies, regulators, products)
- time-aware (eventDate or publishedAt)
- source-linked (sourceIds[])

Without these fields, selection becomes guessy and generic.

### 5.2 Clustering (B1) is the primary “fact chooser”

In B1, the model chooses:

- which facts belong together (same event/trend)
- which facts are “core support” for a development (evidenceFactIds)

To make B1 choose better, enforce rules like:

- Prefer facts with **explicit dates/numbers**
- Prefer facts corroborated across sources (confidence ↑)
- Ensure coverage of: **what / who / when / impact**

### 5.3 Recommended “fact selection rubric” per development

Target 8–20 facts per development, including:

**Core event facts (must have)**

- What happened (announcement/action)
- Who is involved (entity/regulator/partner)
- When (eventDate or publishedAt proxy)
- Where (if relevant)

**Impact facts**

- numbers: revenue, valuation, %, counts, timelines
- explicit business consequences (market reaction, regulatory impact)

**Context facts (limited)**

- prior related move, historical baseline, market trend
- keep these few to avoid bloat

**Conflict/uncertainty facts (if present)**

- if sources disagree, include both and mark lower confidence

### 5.4 Optional deterministic pre-selection in your app (improves consistency)

Before calling B2 or C, you can preselect “top facts” per development to reduce tokens and guide specificity.

Example scoring heuristic (no embeddings):

- +3 if has eventDate
- +3 if has numbers[]
- +2 if confidence=high
- +2 if tag matches user interests (only for B2/C; not for clustering)
- +1 per corroborating source (len(sourceIds)-1)
- +1 if entity matches the development’s main entity set
- -2 if fact is generic (short text, no entities, no date, no numbers)

Then:

- keep top N (e.g., 12) for “compact facts”
- keep full list (up to 20) only when generating detail

### 5.5 Recommended output structure to preserve grounding

In DevelopmentsCore and/or detail outputs, (optionally) include:

- `supportMap`: each bullet/action references a small set of factIds

This makes Q&A and “why” explanations trivial without re-search.

---

## 6) Q&A Retrieval: Without Embeddings vs With Embeddings

### 6.1 Without embeddings (fast to implement)

Use a multi-stage heuristic retrieval:

**Step 1: Determine scope**

- If user clicked a development: scope=that development
- Else scope=digest

**Step 2: Build candidate fact set**

- If scoped to development:
  - start with that development’s evidenceFactIds (from core)
  - add any factIds referenced in its stored detail (if you store supportMap)
- If digest scope:
  - union of evidenceFactIds across top K developments (e.g., 3–5)
  - or all developments if small

**Step 3: Keyword/entity match**

- Extract keywords from the question (simple tokenizer + stopwords)
- Match against:
  - fact.entities (exact/normalized)
  - fact.tags
  - fact.text substring matches (case-insensitive)
    Score facts by match count + rubric above.

**Step 4: Select top-k facts**

- k=12–25 depending on scope
- include at least:
  - 2–3 “core event” facts
  - 2 “impact” facts if available

**Step 5: Call Q**
Send:

- question
- relevant digest/dev outputs
- selected facts
  Return usedFactIds + needsWeb flag.

Pros:

- minimal infra, no vector DB
  Cons:
- weaker semantic matching for nuanced questions

---

### 6.2 With embeddings (higher quality retrieval)

Store embeddings for:

- every fact.text
- optionally each detail bullet and executive summary

At Q&A time:

1. embed the question
2. vector search top-k facts (k=20)
3. optionally re-rank by:
   - entity overlap
   - confidence
   - recency within the time window
4. feed top facts + scope outputs into Call Q

Pros:

- much better for “implicit” questions (“what are the risks here?”)
  Cons:
- extra infra (vectors), but still far cheaper than web calls

---

## 7) Paid Enrichment (Optional Feature)

### 7.1 What enrichment does

- Performs an extra web_search
- Produces an EvidenceDelta: added sources + added facts
- Merges into EvidencePack (dedupe)
- Re-runs B1 and B2 (or targeted updates)
- Optionally regenerates detail for affected developments

### 7.2 Recommended enrichment scopes (best UX/cost)

1. **Development-targeted** (default)
2. **Question-driven**
3. **Digest-wide**

### 7.3 Merging rules (non-negotiable)

- Dedupe sources by canonical URL
- Dedupe facts by normalized text hash + entities + eventDate
- Preserve factIds (append new ones)
- Recompute development clusters if needed

---

## 8) Practical Guardrails (Token & Quality)

### 8.1 Keep Call A compact

Call A should NOT generate narrative. Only sources+facts.

### 8.2 Hard caps in schema

Recommended caps:

- MAX_SOURCES 25
- MAX_FACTS 120
- fact.text max 220 chars
- developments 3–7
- evidenceFactIds 8–20
- bullets max 180–260 chars each

### 8.3 Avoid chaining context

Do not use previous_response_id in app flow.
Always:

- load minimal context from DB
- send only what’s needed for the call

---

## 9) Implementation Checklist (Ship Order)

### Phase 1 (immediate)

- Implement Call A EvidencePack
- Implement Call B1 DevelopmentsCore
- Implement Call B2 DigestOutput (static)
- Store everything

### Phase 2 (quality & UX)

- Implement Call C detail on demand
- Add supportMap (optional but very helpful)

### Phase 3 (Q&A)

- Implement Q&A retrieval without embeddings
- Add needsWeb gating
- Add qa_cache

### Phase 4 (upgrade retrieval)

- Add embeddings for facts (optional)
- Improve Q&A precision and reduce token payloads

### Phase 5 (paid enrichment)

- Add EvidenceDelta + merge + targeted regen

---

END
