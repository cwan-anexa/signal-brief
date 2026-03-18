# Responses API — Best Practices for Reliable JSON Outputs (Merged + Consolidated)

This document merges and consolidates the content from both prior markdown files into one cleaner reference.

It is focused on producing **reliable JSON outputs in a strict schema** using the **OpenAI Responses API**, while also keeping prompts **short**, improving **content quality**, and supporting **tone + personalization** without unnecessary prompt bloat.

It also covers:

- the key Responses API fields that matter most for structured JSON output
- where to put formatting rules vs behavior rules vs runtime variables
- the main prompt anti-patterns that made your earlier prompt too large and too shallow
- staged prompt architecture patterns that improve depth, controllability, and token efficiency
- concrete example rewrites of your original approach into a more production-friendly structure

---

## 1) The golden rule: **Schema first, prompt second**

If you want the model to return JSON in a specific structure, the most robust approach is:

1. Define a **JSON Schema** that encodes structure:
   - required keys
   - enums
   - min/max array sizes
   - hard character limits via `maxLength`
   - “no extra keys” behavior via `additionalProperties: false`
2. Use **Structured Outputs** via `text.format: { type: "json_schema", ... }`
3. Keep the prompt **short** and focused on **content behavior**, not formatting enforcement

### Why this matters

If you try to “prompt your way” into correct JSON using a long prose spec, repeated rules, and many examples, you pay for it in several ways:

- longer inputs
- slower responses
- higher cost
- more generic output because the model is overloaded
- more schema violations and truncation failures

Structured Outputs exists specifically to remove the need for strongly worded formatting prompts.

### Practical takeaway

Once schema is doing the structure enforcement, your prompt should mainly describe:

- how to select content
- how to cluster content
- how to qualify uncertainty
- how to prioritize relevance
- what tone to use

---

## 2) Responses API fields that matter most for JSON + tone + personalization

Below are the most important fields for producing structured JSON while controlling output size, tone, reasoning depth, and tool usage.

### 2.1 `text.format` (Structured Outputs / JSON Schema)

**Purpose:** enforce schema-valid JSON output.

This is the most important field for reliable structured output.

**Best practice:**

- use `type: "json_schema"`
- set `strict: true`
- use `additionalProperties: false` at every object level
- use `required: [...]` wherever you need stability
- use `minItems` / `maxItems` on arrays
- use `enum` for categorical fields
- use `maxLength` on every string field that can grow unpredictably

### Why `maxLength` matters so much

`maxLength` is one of the most important controls for preventing overlong JSON output.

It is much more reliable than prose rules like “max 15 words,” because:

- schemas cannot enforce word count
- `maxLength` is actually enforceable
- it prevents individual fields from exploding and consuming the output budget

**Recommendation:** apply `maxLength` to fields like:

- headlines
- bullets
- significance summaries
- action hints
- executive summaries
- short descriptions

> Word-count rules can still exist as soft guidance, but length control should primarily be done with schema caps.

---

### 2.2 `instructions` vs `input`

Use this mental model:

- **`instructions`** = stable rules about how the model should behave
- **`input`** = runtime variables and request-specific context

#### What belongs in `instructions`

- tone and writing style
- clustering logic
- evidence discipline
- prioritization rules
- accuracy rules
- output discipline such as “return JSON only matching schema”

#### What belongs in `input`

- tracking focus
- geographic scope
- time window
- user preferences
- output size targets
- runtime context

### Alternative role pattern

A second valid pattern is to use `input` items with roles like:

- `role: "developer"` for stable business logic
- `role: "user"` for per-request arguments

Both approaches can work.

**Best practice:**

- do **not** duplicate the same rules across `instructions` and `input`
- keep stable rules in one place
- keep per-request variables in user/runtime content
- version your stable instructions so they remain reusable

---

### 2.3 `max_output_tokens`

**Purpose:** set a hard ceiling on output size.

**Best practice:**

- use it as a **last line of defense**
- do not rely on it as your primary sizing strategy
- your main output controls should be schema caps such as `maxLength`, bounded arrays, and narrower scope

If you regularly hit `max_output_tokens`, that usually means one or more of the following:

- the scope is too broad
- too many fields are being generated in one call
- you need smaller arrays or tighter `maxLength`
- the task should be split into stages

---

### 2.4 `temperature` / `top_p`

**Purpose:** control output variability.

**Best practice for structured briefings and JSON outputs:**

- keep temperature lower for more consistent outputs
- do not assume higher temperature is the fix for bland summaries

If outputs feel generic, the more common causes are:

- insufficient evidence specificity
- too much prompt load
- poor task staging
- missing intermediate extraction steps such as an evidence pack

In other words, genericness is usually an architecture problem before it is a sampling-parameter problem.

---

### 2.5 `reasoning.effort` and `reasoning.summary`

**Purpose:**

- `reasoning.effort` controls how much the model thinks
- `reasoning.summary` can return a short reasoning summary for debugging

**Best practice:**

- use medium or high effort for clustering, synthesis, and importance scoring
- use lower effort for smaller expansions, formatting passes, or straightforward rewrites
- enable `reasoning.summary` mainly when debugging or auditing model decisions

Useful examples for `reasoning.summary`:

- why a development was ranked high vs medium
- why multiple sources were clustered together
- why one candidate event was excluded

This is especially helpful during prompt and pipeline tuning, though not always necessary in production.

---

### 2.6 Tool-related fields: `tools`, `tool_choice`, `max_tool_calls`, `include`

These matter whenever a request uses `web_search` or another tool.

#### `tools`

Enables tools such as `web_search`.

#### `tool_choice`

Controls whether tools are required, optional, or forbidden.

Common patterns:

- `"required"` → force a tool call
- `"auto"` → let the model decide
- `"none"` → force tool-free synthesis

#### `max_tool_calls`

Caps how many tool calls can happen in the response.

#### `include`

Lets you request additional tool execution artifacts or source data for QA, audits, or debugging.

### Best practice for cost and control

For a staged pipeline:

- **evidence step:** `tool_choice: "required"`, `max_tool_calls: 1`
- **digest/detail steps:** `tool_choice: "none"`

This gives you:

- predictable search behavior
- better cost control
- cleaner separation between fact gathering and synthesis

`include` is usually most useful in debug or audit mode rather than on every production run.

---

### 2.7 `metadata`

**Purpose:** add structured internal tags for logging, routing, analytics, and debugging.

Examples:

- `runId`
- `trackerId`
- `userId`
- `timeWindow`
- `modelVersion`
- `phase` such as `evidence`, `digest_cards`, or `detail`

This is highly practical in production because it helps you trace:

- prompt regressions
- topic-specific failures
- unexpected quality shifts
- differences across prompt versions or model versions

---

### 2.8 Conversation state: `store`, `conversation`, `previous_response_id`

**Purpose:** preserve context across responses.

**Best practice for production systems:**

- do **not** rely too heavily on long chained conversation state for repeatable analysis flows
- store your own artifacts in your database instead:
  - evidence pack
  - clustered developments
  - digest output
  - user context object
- pass only the minimal relevant slice back to the model for the next step

This avoids ballooning input token usage and makes reruns more reproducible and debuggable.

---

## 3) Best practice prompt structure for JSON outputs

### 3.1 The recommended prompt shape

Split the request into three layers:

#### A) Stable behavior layer (`instructions` or developer message)

Include:

- role definition
- tone/style
- clustering rules
- evidence discipline
- prioritization rules
- output discipline

Example:

- “You are a senior business intelligence analyst.”
- “Cluster related articles into one development.”
- “No rumors; qualify uncertainty.”
- “Use concise professional briefing tone.”
- “Return JSON matching schema only.”

#### B) Runtime variable layer (`input` / user message)

Include:

- tracking focus
- geo scope
- timeframe
- user preferences
- output size targets
- selected content or facts from previous stages

#### C) Schema layer (`text.format`)

Put all shape rules here.

This keeps prompts short, easier to version, and easier to debug.

---

### 3.2 What belongs in schema vs prompt

#### Put in schema

- required fields
- array sizes
- enums
- field-level length caps
- object-level no-extra-keys rules
- nested field requirements

Examples:

- number of developments
- number of bullets per development
- `importanceTier` enum
- `maxLength` on summaries and bullets
- `additionalProperties: false`

#### Put in prompt

- clustering logic
- selection logic
- prioritization rules
- uncertainty handling
- tone/style
- personalization rules for interpretation

Examples:

- “cluster same event into one development”
- “prioritize business impact over routine updates”
- “qualify uncertain claims”
- “prioritize relevance to user industry and role”

### Core principle

Use prose prompts to guide **thinking and judgment**, and use schema to enforce **shape and limits**.

---

## 4) Common mistakes that made the original prompt huge and shallow

These were the main anti-patterns in the earlier mega-prompt.

### 4.1 Repetition across sections

You repeated similar constraints in multiple places, such as:

- task definition
- constraints
- development selection criteria
- clustering guidelines
- style guidelines
- examples

This increases tokens without materially improving compliance once schema is in place.

**Fix:**

- keep one short behavior block
- move structure into schema
- remove repeated prose instructions

---

### 4.2 Too many examples in the prompt

Large example sections are expensive and often cause:

- template-like outputs
- style imitation that becomes rigid
- more generic writing
- wasted context budget

**Fix:**

- remove examples once schema is stable
- if needed, keep at most one tiny micro-example

---

### 4.3 Asking for everything in one call

The earlier design tried to do all of this at once:

- web search
- clustering
- digest generation
- full per-development detail generation
- Q&A scaffolding

This causes:

- output token overruns
- shallow summaries
- weaker specificity
- more brittle compliance
- higher hallucination risk

**Fix:** stage the work:

- evidence pack
- digest cards
- detail on demand
- optional Q&A layer

---

### 4.4 Relying on word-count rules instead of hard caps

Rules like “max 15 words” sound strict, but they are not enforceable at schema level.

**Fix:**

- use `maxLength`
- bound arrays
- optionally validate word count in your own app if you really need it

---

### 4.5 Bookkeeping fields the app can compute itself

An example was:

- `sourceCount MUST equal sources.length`

This creates extra output burden and avoidable failure modes.

**Fix:** compute bookkeeping fields in the app instead of forcing the model to emit them.

---

## 5) Optimized prompt recipes and staged architecture

The strongest pattern is to separate fact gathering from synthesis.

### 5.1 Recipe: JSON digest cards

**Purpose:** generate compact digest-level output only.

#### Stable instructions

- role
- style
- clustering rules
- output discipline

#### Runtime input

- tracking focus
- geo scope
- time window
- user preferences
- target count

#### Schema

- executive summary fields
- bounded development cards
- tight `maxLength` caps

This is the right first output for a digest interface because it stays compact and readable.

---

### 5.2 Recipe: JSON development detail (on demand)

**Purpose:** expand one selected development into a deeper detail view.

#### Input

- selected development card
- supporting facts or fact IDs if available
- current user preferences

#### Schema

- bounded arrays for summary bullets
- bounded arrays for why-it-matters bullets
- action items
- outlook
- suggested follow-ups
- tight `maxLength` caps

This should usually be a **tool-free** call.

---

### 5.3 Recipe: EvidencePack (single web search, structured facts)

This is where you often get the biggest quality lift.

Instead of asking the model to search and fully synthesize in one shot, first ask it to return a structured **EvidencePack** with things like:

- source metadata
- paraphrased facts linked to sources
- entities
- event dates
- numbers
- tags
- fact IDs

Then downstream steps become much more concrete because later prompts can synthesize from a clean evidence base rather than from raw search results.

### Why EvidencePack helps so much

It improves:

- grounding
- specificity
- reranking
- personalization
- Q&A
- debugging

Once you have the evidence pack, you can:

- re-rank developments without re-searching
- rewrite significance for a new user angle
- generate follow-up views
- debug whether genericness came from weak facts or weak synthesis

---

## 6) Tone and personalization without prompt bloat

### 6.1 Keep personalization inputs small and structured

Do not dump a long personality profile into the prompt.

Use a compact object like:

- `industry`: `"accounting"`
- `role`: `"managing_partner"`
- `interests`: `["AI governance", "workflow automation", "risk"]`
- `angle`: `"operations"` or `"risk"`
- `horizon`: `"30d"`
- `riskProfile`: `"conservative"`

This is cheaper, cleaner, and easier to reuse across calls.

---

### 6.2 Personalize interpretation, not facts

A key architectural principle:

- evidence does not change with user preferences
- clustering generally should not change with user preferences
- interpretation **does** change with user preferences

This means personalization should usually affect:

- importance tier
- significance framing
- recommended actions
- what to watch
- follow-up questions

This is both cheaper and safer than trying to personalize the factual layer itself.

---

### 6.3 Reuse evidence to make personalization cheap

Once evidence is stored, you can:

- rerank the same developments for different personas
- rewrite significance/action hints for different decision-makers
- answer related questions without searching again
- adapt the same facts for different angles such as operations, compliance, growth, or risk

That makes personalization much more efficient and consistent.

---

## 7) Debugging and QA best practices

### 7.1 Detecting “schema passed but content quality is weak”

Structured Outputs guarantees shape, not insight quality.

A schema-valid output can still be generic.

To debug quality, store grounding links such as:

- `evidenceFactIds[]` per development
- an optional `supportMap` that maps each bullet to its supporting fact IDs

This helps you answer questions like:

- Did the model have enough usable facts?
- Did it ignore high-value facts?
- Did generic filler appear because evidence was weak or because synthesis was weak?

---

### 7.2 Common production failure modes

#### Failure: output truncated with token limit

Example:

- `incomplete_details.reason = "max_output_tokens"`

**Fix:**

- reduce scope
- tighten `maxLength`
- reduce number of items
- split into stages

#### Failure: generic summaries

**Fix:**

- improve evidence extraction
- add an evidence pack stage
- reduce prompt load
- do not assume temperature is the issue first

#### Failure: too many tool calls

**Fix:**

- set `max_tool_calls`
- explicitly control `tool_choice`

---

## 8) Practical checklist for shortening prompts without losing quality

### 8.1 Prompt hygiene

- keep one short behavior block in `instructions`
- remove repeated constraints
- remove most examples
- keep runtime variables in `input`
- keep stable rules versioned and reusable

### 8.2 Schema hygiene

- use `strict: true`
- use `additionalProperties: false`
- bound arrays
- add `maxLength` everywhere it matters
- remove bookkeeping fields the app can calculate

### 8.3 Architecture hygiene

- do not force full digest + full detail in one call
- prefer staged calls
- use evidence pack when you want deeper specificity
- keep later synthesis steps tool-free where possible

---

## 9) Suggested short-form rewrite of the original mega-prompt

At the behavior level, what you actually need is much smaller than the original prompt.

A compact behavior block can be something like:

- “Find 3–7 key developments in the time window relevant to the tracking focus.”
- “Cluster multiple sources about the same underlying event into one development.”
- “No rumors; qualify uncertainty; cite sources.”
- “Use a concise professional briefing tone.”
- “Return JSON matching schema only.”

Everything else should either be:

- schema constraints, or
- implemented as separate pipeline stages

---

## 10) Example rewrite: digest cards request (1 web search, compact JSON)

This is a strong example of a production-friendly rewrite of the original approach.

It stays concise, uses schema enforcement, limits tool usage, and returns digest-level cards only.

```json
{
  "model": "gpt-5",
  "reasoning": { "effort": "high" },

  "tools": [
    {
      "type": "web_search",
      "search_context_size": "high",
      "user_location": {
        "type": "approximate",
        "country": "CA",
        "region": "BC",
        "city": "Vancouver",
        "timezone": "America/Vancouver"
      }
    }
  ],
  "tool_choice": "required",
  "max_tool_calls": 1,

  "max_output_tokens": 3500,

  "instructions": [
    "You are a senior business intelligence analyst producing an executive news brief.",
    "",
    "Core objective: identify 3–7 KEY DEVELOPMENTS (events/trends), not individual articles.",
    "Clustering rule: if multiple sources describe the same underlying event/trend, combine them into ONE development and cite all contributing sources.",
    "",
    "Selection rules:",
    "- Use sources published within TIME_WINDOW only.",
    "- Must be directly relevant to TRACKING_FOCUS and GEO_SCOPE.",
    "- Each development must be distinct (no duplicates/overlaps).",
    "- Prioritize business/strategic impact over routine updates.",
    "",
    "Accuracy rules:",
    "- No rumors/unverified claims.",
    "- If uncertain, qualify (\"reported\", \"according to\").",
    "- Do not speculate beyond sources.",
    "",
    "Write in a concise professional briefing tone.",
    "Output JSON only, matching the schema exactly. No extra keys. No prose outside JSON."
  ].join("\n"),

  "input": [
    {
      "role": "user",
      "content": [
        {
          "type": "input_text",
          "text": [
            "TRACKING_FOCUS: ${trackerDescription}",
            "GEO_SCOPE: ${localeStr}",
            "TIME_WINDOW: ${timeframeStr}",
            "TARGET_DEVELOPMENTS: ${maxStories}",
            "",
            "USER_CONTEXT (use only to prioritize and frame action hints):",
            "- industry: ${industry}",
            "- role: ${role}",
            "- interests: ${interestsCsv}",
            "- angle: ${angle}",
            "",
            "Return DIGEST-LEVEL cards only (no detail pages)."
          ].join("\n")
        }
      ]
    }
  ],

  "text": {
    "format": {
      "type": "json_schema",
      "json_schema": {
        "name": "digest_cards_v1",
        "strict": true,
        "schema": {
          "type": "object",
          "additionalProperties": false,
          "required": ["executiveSummary", "developments"],
          "properties": {
            "executiveSummary": {
              "type": "object",
              "additionalProperties": false,
              "required": ["bottomLine", "whyItMatters", "actionNeeded", "whatToWatch"],
              "properties": {
                "bottomLine": { "type": "string", "maxLength": 320 },
                "whyItMatters": { "type": "string", "maxLength": 320 },
                "actionNeeded": { "type": "string", "maxLength": 240 },
                "whatToWatch": { "type": "string", "maxLength": 240 }
              }
            },
            "developments": {
              "type": "array",
              "minItems": 3,
              "maxItems": 7,
              "items": {
                "type": "object",
                "additionalProperties": false,
                "required": [
                  "developmentId",
                  "headline",
                  "importanceTier",
                  "previewBullets",
                  "significance",
                  "actionHint",
                  "sources"
                ],
                "properties": {
                  "developmentId": { "type": "string", "maxLength": 80 },
                  "headline": { "type": "string", "maxLength": 120 },
                  "importanceTier": { "type": "string", "enum": ["high", "medium", "low"] },
                  "previewBullets": {
                    "type": "array",
                    "minItems": 2,
                    "maxItems": 4,
                    "items": { "type": "string", "maxLength": 140 }
                  },
                  "significance": { "type": "string", "maxLength": 360 },
                  "actionHint": { "type": "string", "maxLength": 200 },
                  "sources": {
                    "type": "array",
                    "minItems": 1,
                    "maxItems": 8,
                    "items": {
                      "type": "object",
                      "additionalProperties": false,
                      "required": ["url", "title", "publisher"],
                      "properties": {
                        "url": { "type": "string", "maxLength": 500 },
                        "title": { "type": "string", "maxLength": 200 },
                        "publisher": { "type": "string", "maxLength": 80 }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}
```

### Why this version is better

- the prompt is short and behavior-focused
- JSON compliance is enforced by schema instead of prose repetition
- output size is controlled by bounded arrays and `maxLength`
- only digest-level cards are returned, which greatly reduces output explosion
- web search is explicitly limited to one call

---

## 11) Example rewrite: development detail request (tool-free, on demand)

This should be a second call after the user opens a particular development.

It should usually avoid web search and instead synthesize from the selected card plus supporting facts.

```json
{
  "model": "gpt-5",
  "reasoning": { "effort": "medium" },
  "tool_choice": "none",
  "max_output_tokens": 2500,

  "instructions": [
    "You are expanding ONE development card into a detail page for the same user context.",
    "Use only the provided context; do not browse.",
    "Be specific and avoid generic filler. If details are missing, say what is missing.",
    "Output JSON only matching schema exactly."
  ].join("\n"),

  "input": [
    {
      "role": "user",
      "content": [
        {
          "type": "input_text",
          "text": [
            "USER_CONTEXT:",
            "- industry: ${industry}",
            "- role: ${role}",
            "- interests: ${interestsCsv}",
            "- angle: ${angle}",
            "",
            "DEVELOPMENT_CARD_JSON:",
            "${developmentCardJson}",
            "",
            "OPTIONAL_SUPPORTING_FACTS_JSON (if available):",
            "${supportingFactsJson}"
          ].join("\n")
        }
      ]
    }
  ],

  "text": {
    "format": {
      "type": "json_schema",
      "json_schema": {
        "name": "development_detail_v1",
        "strict": true,
        "schema": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "developmentId",
            "fullSummaryBullets",
            "whyItMattersBullets",
            "actionItems",
            "outlook",
            "suggestedFollowUps",
            "freeFormExample"
          ],
          "properties": {
            "developmentId": { "type": "string", "maxLength": 80 },
            "fullSummaryBullets": {
              "type": "array",
              "minItems": 3,
              "maxItems": 5,
              "items": { "type": "string", "maxLength": 260 }
            },
            "whyItMattersBullets": {
              "type": "array",
              "minItems": 3,
              "maxItems": 5,
              "items": { "type": "string", "maxLength": 260 }
            },
            "actionItems": {
              "type": "array",
              "minItems": 2,
              "maxItems": 4,
              "items": { "type": "string", "maxLength": 180 }
            },
            "outlook": {
              "type": "array",
              "minItems": 1,
              "maxItems": 3,
              "items": { "type": "string", "maxLength": 220 }
            },
            "suggestedFollowUps": {
              "type": "array",
              "minItems": 2,
              "maxItems": 3,
              "items": {
                "type": "object",
                "additionalProperties": false,
                "required": ["label", "promptKey", "contextAnswerable"],
                "properties": {
                  "label": { "type": "string", "maxLength": 160 },
                  "promptKey": { "type": "string", "maxLength": 80 },
                  "contextAnswerable": { "type": "boolean" }
                }
              }
            },
            "freeFormExample": { "type": "string", "maxLength": 160 }
          }
        }
      }
    }
  }
}
```

---

## 12) Final operating model to use going forward

A strong production pattern for this kind of workflow is:

1. **EvidencePack step**
   - one required web search
   - structured fact extraction
   - source metadata, fact IDs, entities, dates, numbers

2. **Digest cards step**
   - tool-free if evidence pack already exists
   - concise executive summary + development cards

3. **Detail step**
   - tool-free, on demand
   - deeper bullets, actions, outlook, follow-ups

4. **Optional Q&A step**
   - answer questions grounded in evidence pack + stored outputs

This architecture gives you better:

- output control
- personalization flexibility
- QA visibility
- reranking
- token efficiency
- reproducibility

---

## 13) References and doc topics to revisit in official docs

Useful topics to reference in the official OpenAI docs include:

- Structured Outputs / JSON schema
- Responses API create request fields
- Web search tool behavior and configuration
- Migration guidance to Responses API
- Roles and message design, especially developer vs user separation
- request fields such as `include`, `max_output_tokens`, `tool_choice`, `max_tool_calls`, `temperature`, and `top_p`

If you revisit the docs later, these are the concepts worth checking against current API behavior.
