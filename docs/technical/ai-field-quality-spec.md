# AI Field Quality Spec — SignalBrief Data Pipeline

**Purpose:** Single source of truth for what each AI-generated field should contain, how current output is falling short, and concrete prompt-tuning levers. Used when tuning prompts across the V2 pipeline stages (B1, B2, Call C, Q).

**Why this doc exists:** UX design problems on the brief page and signal detail page (redundancy, weak significance, missing implications, domain-leakage in IMPACT bullets, unreliable ACTION/OUTLOOK) trace back to prompt behavior, not layout. No UI can compensate for significance that restates the title. This doc makes the content contract explicit so each field has a testable quality bar.

**How to use:**

- When a field feels "off" in the UI, find it in this doc and diagnose against the failure modes.
- When tuning a prompt, start from the **Prompt tuning levers** section for the field.
- When designing a new UI surface that depends on a field, check the **Intent** + **Target spec** so the surface and data stay aligned.
- When auditing AI output, use **Validation criteria** as a pass/fail checklist.

**Companion docs:**

- `docs/technical/prompt-best-practice.md` — Responses API + schema + prompt architecture
- `docs/design/ux/core-design-philosophy.md` — Editorial voice, vocabulary, BLUF discipline
- `docs/design/ux/brief-page-design-v2.md` — Brief-page redesign that drops summary, enriches signals
- Signal detail redesign (in progress) — depends on fields defined here

---

## Pipeline Stage Map

| Stage                       | Code location                                            | Inputs                              | Outputs                                  | Fields owned                                                                                                  |
| --------------------------- | -------------------------------------------------------- | ----------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **A** (ingestion, upstream) | Source ingestion                                         | Raw feeds                           | Stored facts + sources with metadata     | `publishedAt`, `sourceOutlets`, raw `sources[]`                                                               |
| **B1** (evidence-pack)      | `src/lib/ai/pipelines/brief/v2/prompts/evidence-pack.ts` | Stored facts + sources              | Clustered facts with linkage             | `facts[]`, `sources[]` structure                                                                              |
| **B2a** (developments-core) | `prompts/developments-core.ts`                           | Evidence pack                       | 3–7 neutral headlines + evidence linkage | `headlineNeutral` (signal title), `importance` linkage                                                        |
| **B2b** (brief-output)      | `prompts/brief-output.ts`                                | Developments + facts + user context | Personalized digest                      | `executiveSummary.*`, per-card: `importanceTier`, `significance`, `actionHint`, `fullSummary`, `whyItMatters` |
| **C** (development-detail)  | `prompts/development-detail.ts`                          | One development + facts + sources   | Detail expansion                         | `actionItems`, `outlook`, `suggestedFollowUps`, `freeFormExample`                                             |
| **Q** (qa-response)         | `prompts/qa-response.ts`                                 | Signal data + user query            | Intelligence Assist analysis             | `analysis`, `implications`, `bottomLine`, `webSources`                                                        |

**New fields proposed but not yet implemented** (from brief/signal redesigns):

- `brief.topicLabel` — 2–6 word topic name (Stage B2 addition)
- `signal.riskFlag` + `signal.riskReason` — Stage B2 classifier
- `signal.sentimentValence` — Stage B2 classifier
- `signal.watchFor` — Stage B2 optional (HIGH IMPACT only)

---

## Field Index

### Brief-level (Stage B2b executiveSummary)

- [`executiveSummary.bottomLine`](#executivesummarybottomline) — status: **will be dropped** per brief redesign
- [`executiveSummary.whyItMatters`](#executivesummarywhyitmatters) — status: **will be dropped**
- [`executiveSummary.actionNeeded`](#executivesummaryactionneeded) — status: **will be dropped**
- [`executiveSummary.whatToWatch`](#executivesummarywhattowatch) — status: **will be dropped**
- [`brief.topicLabel`](#brieftopiclabel) — **NEW**

### Signal-level (Stage B2a + B2b, brief card + signal detail)

- [`signal.title` (headlineNeutral)](#signaltitle-headlineneutral) — **keep, tighten writing guidance**
- [`signal.importanceTier`](#signalimportancetier) — **keep**
- [`signal.significance`](#signalsignificance) — **biggest failure; rescope**
- [`signal.actionHint`](#signalactionhint) — **keep, tighten**
- [`signal.fullSummary` (SITUATION bullets)](#signalfullsummary-situation-bullets) — **major redundancy; rescope**
- [`signal.whyItMatters` (IMPACT bullets)](#signalwhyitmatters-impact-bullets) — **scope-labeling issue**
- [`signal.sentimentValence`](#signalsentimentvalence) — **NEW**
- [`signal.riskFlag` + `riskReason`](#signalriskflag--riskreason) — **NEW**
- [`signal.watchFor`](#signalwatchfor) — **NEW (HIGH IMPACT only)**

### Signal-detail (Stage C)

- [`signal.actionItems` (ACTION bullets)](#signalactionitems-action-bullets) — **reliability issue**
- [`signal.outlook` (OUTLOOK bullets)](#signaloutlook-outlook-bullets) — **keep**
- [`signal.suggestedFollowUps`](#signalsuggestedfollowups) — **keep**
- [`signal.freeFormExample`](#signalfreeformexample) — **keep**

### Stage A (ingestion, not AI-generated but quality-critical)

- [`signal.publishedAt`](#signalpublishedat) — **wire through**
- [`signal.sourceOutlets`](#signalsourceoutlets) — **NEW derivation**

---

## The Big Three Failures (Read First)

Before field-by-field detail, three systemic failures to fix across every prompt:

### 1. Title-to-synthesis restatement

**What happens:** `significance`, `fullSummary`, and `whyItMatters` all restate the headline in different words, delivering the same fact 4–5 times.

**Example from live output (Adobe Firefly brief):**

| Layer        | Content                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title        | "Adobe Firefly launches commercially safe video model in web app and expands mobile/multi-model access"                                                                                                                            |
| Significance | "Adobe's Firefly Video Model is now offered through a public beta web application positioned as the industry's first commercially safe video model, and it extends Firefly's reach to video generation beyond images and vectors." |
| SITUATION #1 | "Adobe released a new Firefly web application for generating videos using its Firefly Video Model in public beta."                                                                                                                 |
| SITUATION #2 | "Adobe describes the Firefly Video Model as the industry's first commercially safe video model."                                                                                                                                   |
| SITUATION #3 | "The Firefly app is positioned as a destination that generates shorter videos in addition to images and vectors."                                                                                                                  |

All five say the same thing. The reader processes "Adobe ships commercially-safe Firefly video" five times.

**Root cause:** The B2 prompt says "add personalized layers" but doesn't forbid restatement. Every layer defaults to summarizing the headline because that's the safest AI behavior.

**Fix (applies to significance, fullSummary, whyItMatters):**
Add an explicit anti-restatement rule plus a complementarity rule: each layer adds something the prior layer didn't have. See per-field sections for the specific directive.

### 2. Hidden domain scope in personalization

**What happens:** B2 is given user context (industry, role, company size) and writes bullets that assume that context — but never labels it on the output.

**Example:** The Adobe/Firefly brief's IMPACT bullets are education-flavored ("educators", "teachers and students", "lesson production cycles", "governance and training") because the user's brief-tracking prompt was education-scoped. But the UI shows those bullets with no scope label, so:

- A shared-link recipient doesn't know why bullets assume education context
- The user themselves, viewing a day later, has no visual cue "this was framed for your role"
- If the user's role changes, bullets stop making sense but there's no warning

**Root cause:** The prompt personalizes but doesn't emit a `personalizationScope` field the UI can show.

**Fix:** Emit an optional `personalizationScope: string` field (≤30 chars) like `"Education / K-12"` or `"Financial Services"` when personalization was applied. UI renders it as a badge on the section label: `IMPACT · For Education / K-12`.

### 3. Optional-but-critical fields fail silently

**What happens:** `actionItems` and `outlook` come from Call C, an async fetch that runs after initial paint. When Call C returns empty, fails, or is slow, the sections just don't render. The reader sees no "what to do" — the most decision-critical content is the least reliable in the pipeline.

**Example:** The live signal detail page screenshot (Adobe Firefly) shows SOURCES directly after IMPACT. No ACTION, no OUTLOOK. There's no indication whether those sections were generated-and-empty, failed, or still loading.

**Root cause:** Call C is schema-optional but semantically critical.

**Fix options (choose one, per field):**

- **Option A (recommended):** Generate `actionHint` (1 sentence) and a minimal action list in B2, not Call C — make the core ACTION always-present. Let Call C enrich with role attribution.
- **Option B:** If Call C fails/empties, render a graceful "No action required — informational signal" state with an honest label, not a silently-missing section.
- **Option C:** Make Call C synchronous with B2. Trade-off: slower initial paint.

**Applies to:** `actionItems`, `outlook`. Every optional field should have a graceful-empty contract, not an invisible-missing contract.

---

## Field-by-Field Spec

Each field entry follows the same template:

1. **Pipeline stage + Schema** — where it's generated, size bounds
2. **Intent** — what the field exists to convey
3. **Purpose in UX** — where it renders, what decision it supports
4. **Target content spec** — "what good looks like"
5. **Validation criteria** — pass/fail checklist
6. **Current failure modes** — observed from live output
7. **Prompt tuning levers** — concrete changes
8. **Bad / Good examples** — before/after

---

### `executiveSummary.bottomLine`

**Stage:** B2b (brief-output) · **Schema:** `completeString(60, 160)` · **Status:** will be **dropped entirely** per brief-page redesign

**Intent:** One-line BLUF summarizing the most important thing in the brief.

**Why being dropped:** On a multi-signal brief, `bottomLine` either restates the HIGH IMPACT signal (100% redundant with the card below) or forces cross-signal synthesis that doesn't honestly exist. See `docs/design/ux/brief-page-design-v2.md` §4.2 for full reasoning.

**Action:** Remove from schema and prompt once the brief-page v2 ships. Until then, maintain current spec but deprioritize tuning.

---

### `executiveSummary.whyItMatters`

**Stage:** B2b · **Schema:** `array(completeString(30, 140)).min(2).max(3)` · **Status:** will be **dropped**

**Current failure mode:** Bullets cover education-specific angles when primary HIGH IMPACT signal is education-related, restating what that signal's own `whyItMatters` already covers. Cross-signal aggregation is forced; often the bullets ARE the HIGH IMPACT card's bullets rewritten.

**Action:** Remove once brief redesign ships.

---

### `executiveSummary.actionNeeded`

**Stage:** B2b · **Schema:** `completeString(40, 180)` · **Status:** will be **dropped**

**Current failure mode:** Duplicates the HIGH IMPACT signal's `actionHint` ~95% of the time. The same "Assign X to do Y" appears in the summary and on the HIGH IMPACT card 300px below.

**Action:** Remove once brief redesign ships.

---

### `executiveSummary.whatToWatch`

**Stage:** B2b · **Schema:** `completeString(40, 180)` · **Status:** will be **dropped**; reborn as per-signal `signal.watchFor` (HIGH IMPACT only) + `signal.outlook` at detail level.

**Current failure mode:** Forward-looking signals are attached to specific developments, not the brief as a whole. Aggregating them into one brief-level "what to watch" either picks from one signal (redundant) or abstracts them generically (useless).

**Action:** Remove; migrate to per-signal `watchFor` (new field, see below).

---

### `brief.topicLabel`

**Stage:** B2b (proposed addition) · **Schema:** `completeString(10, 60)` — proposed · **Status:** **NEW**

**Intent:** Crisp topic name displayed as the brief header title, replacing the raw user prompt.

**Purpose in UX:**

- Brief page header: big bold title ("AI-Assisted Video Generation") with the raw prompt demoted to a muted subtitle ("Tracking: Track what the latest technology is available for ai assisted video creation")
- Email subject line building block
- Share preview title

**Target content spec:**

- 2–6 words
- Noun phrase (not question, not imperative)
- Title-case
- Domain-specific enough to identify the brief ("EU Fintech Regulation" > "Regulations")
- Avoid buzzwords (Smart, Revolutionary, Cutting-edge, AI-powered)
- Avoid the user's verbatim wording if the prompt was natural-language

**Validation criteria:**

- [ ] Is a noun phrase, not a sentence
- [ ] 2–6 words, Title Case
- [ ] Specific enough that a reader in that domain can tell what it's about
- [ ] Does not start with "Track", "Monitor", "Follow", "The latest"
- [ ] Does not include the word "News"

**Current failure modes:**

- Field does not exist. Current UI renders the raw user prompt as title, which reads as an instruction ("Track what the latest technology is available for ai assisted video creation") and has weak identification strength.

**Prompt tuning levers (for the new prompt):**

1. Add instruction: _"Synthesize a 2–6 word noun-phrase topic label. Do not include verbs like 'track' or 'monitor'. Use Title Case."_
2. Provide 3 few-shot examples mapping user-prompt → topic label.
3. Schema `maxLength: 60` + validation refinement that rejects outputs starting with tracking verbs.
4. Generated once at brief creation/update, cached on `briefConfig`. Regenerate only when the user prompt changes.

**Examples:**

| User prompt (long)                                                                | Bad topic label                                                              | Good topic label               |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------ |
| "Track what the latest technology is available for ai assisted video creation"    | "AI Video" (too terse) or "Tracking AI video creation technology" (verb-led) | "AI-Assisted Video Generation" |
| "monitor EU fintech regulation changes and what they mean for payment processors" | "EU Stuff" or "Fintech news"                                                 | "EU Fintech Regulation"        |
| "I want to know about enterprise AI governance frameworks"                        | "AI Governance" (too broad)                                                  | "Enterprise AI Governance"     |

---

### `signal.title` (headlineNeutral)

**Stage:** B2a (developments-core) · **Schema:** `z.string().max(120)` — headline · **Status:** keep, tighten writing guidance

**Intent:** A news-headline-style synthesis of the development. The reader should be able to scan it and know what happened in under 3 seconds.

**Purpose in UX:**

- Brief card title (always-visible, `text-base font-semibold`, `line-clamp-2`)
- Signal detail page title (`text-2xl font-bold`, full width)
- Email subject (when signal is emailed)

**Target content spec:**

- 8–16 words
- Active voice, active verb ("Adobe ships…", not "Firefly Video Model is now available…")
- Concrete subject-actor (specific company/agency/org, not a generic "industry")
- Specific object (what's being done, to whom/what)
- Present tense or simple past
- No hedging ("possibly", "may", "could") unless the signal itself is speculative
- No buzzwords, no "AI-powered", no "revolutionary"

**Validation criteria:**

- [ ] Contains an active verb in the first 4 words
- [ ] Names a specific actor (not "industry" / "companies" / "the market")
- [ ] 8–16 words
- [ ] ≤120 chars
- [ ] No hedging modifiers
- [ ] No banned words (revolutionary, game-changing, etc. per core-design-philosophy.md §Words to NEVER use)

**Current output quality:** Generally good. The Adobe example ("Adobe Firefly launches commercially safe video model in web app and expands mobile/multi-model access") follows most rules — active verb, specific actor, 16 words (upper bound). Sometimes reads like two headlines joined by "and" when multiple facts are merged.

**Current failure modes:**

- **Compound headlines**: "X launches A and expands B" when A and B could be two signals or one tighter headline. Weakens the scan.
- **Occasionally generic** when facts don't support specificity: "Companies announce new AI tools" — fix is upstream at B1 (cluster quality), not here.

**Prompt tuning levers (B2a / developments-core):**

1. Explicit rule: _"Prefer one primary action per headline. If the development spans multiple actions, lead with the most important; mention others in subsequent layers (significance, fullSummary)."_
2. Banned-verb list in prompt: _"Do not start with 'Industry', 'Companies', or 'The'. Lead with the named actor."_
3. Add: _"If merging facts would force an 'and' joining unrelated actions, split into two developments instead."_
4. Keep `maxLength: 120` schema cap.

**Examples:**

| Facts                                                        | Bad headline                                                                                                       | Good headline                                                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Adobe ships commercially-safe Firefly video + expands mobile | "Adobe Firefly launches commercially safe video model in web app and expands mobile/multi-model access" (compound) | "Adobe ships first commercially-safe AI video model in public beta" (one primary action) |
| SEC finalizes AI disclosure rules                            | "Companies must now disclose AI" (generic)                                                                         | "SEC finalizes AI disclosure requirements with Q3 2026 deadline"                         |

---

### `signal.importanceTier`

**Stage:** B2b · **Schema:** `z.enum(["high", "medium", "low"])` · **Status:** keep

**Intent:** Classify each development by urgency/decision-relevance. Used for tier grouping (HIGH IMPACT section header + amber left-bar accent) and downstream filtering.

**Purpose in UX:**

- Brief page: HIGH IMPACT cards always-expanded; MEDIUM/LOW collapsed (UPDATES) per brief-page v2
- HIGH IMPACT cards get amber left border
- Ordering within section

**Target content spec:**

- Exactly 3 tiers
- Max 2 "high" per brief (prompt constraint in current B2b)
- High = action is decision-relevant this week or deadline imminent
- Medium = context-relevant, worth scanning
- Low = informational, can skip

**Validation criteria:**

- [ ] At most 2 signals tagged "high" per brief
- [ ] "high" signals have actionable content (if no action needed, tier is wrong)
- [ ] Distribution feels honest: if all 7 signals tag "high", the classifier is broken

**Current failure modes:**

- Occasional over-classification: when topic is hot (e.g., an AI regulation brief) everything feels "high" to the model; reader loses the triage benefit.
- No explicit criteria in prompt beyond "max 2 high" — the model picks which 2 based on vibes.

**Prompt tuning levers (B2b):**

1. Add explicit criteria: _"'high' means: (a) an action is required from the user's role within 1–2 weeks, OR (b) a deadline/compliance date in the next 90 days, OR (c) a competitive/market shift that changes near-term decisions. If none apply, use 'medium' or 'low'."_
2. Add: _"If you're tempted to classify 3+ signals as 'high', reconsider — most days have at most 1 truly high-impact signal in a domain."_
3. Consider a follow-up refinement: after B2b, a separate verifier call that audits tier distribution and down-classifies marginal "high" cases.

---

### `signal.significance`

**Stage:** B2b · **Schema:** `completeString(60, 360)` · **Status:** **biggest failure mode; needs rescope**

**Intent:** BLUF implication — the "so what?" that tells the reader why this signal matters to their decision. NOT a restatement of the title.

**Purpose in UX:**

- Brief card: always-visible synthesis below title (scannable in 3 seconds)
- Signal detail page: prominent muted-container block below title (reader's BLUF landing zone)
- Intelligence Assist prompt context

**Target content spec:**

- 1–3 sentences (60–360 chars)
- MUST be implication, not restatement
- MUST name a consequence, threshold, or decision-trigger
- MUST differ substantively in content from the title (not just word choice)
- Active voice, concrete nouns
- Answers implicit "so that…" or "which means…"
- Include personalization hook when user context is provided (subtle; don't force "In your industry…" phrasing)

**Validation criteria (pass/fail):**

- [ ] Does NOT repeat the title's subject-verb-object in different words
- [ ] Names a specific consequence (what changes downstream, what becomes possible, what breaks)
- [ ] Has an explicit or implicit connective meaning (so/which means/enabling/preventing/triggering/closing the gap/unlocking)
- [ ] 1–3 complete sentences
- [ ] ≤60 words
- [ ] No hedging modifiers unless signal itself is speculative
- [ ] No inline citations, publisher names, fact IDs (already enforced by current prompt — keep)

**Current failure modes:**

**Failure A (most common): Title restatement**

- Title: "Adobe Firefly launches commercially safe video model in web app…"
- Current significance: "Adobe's Firefly Video Model is now offered through a public beta web application positioned as the industry's first commercially safe video model, and it extends Firefly's reach to video generation beyond images and vectors."
- **Diagnosis:** 80%+ lexical overlap with title. Zero implication. No consequence named. No "so what?" delivered.

**Failure B: Consequence missing**

- Significance describes the fact, adds a descriptor ("first in the industry", "largest deployment"), but doesn't say what that means for any audience.

**Failure C: Personalization invisible**

- When user context is provided, significance quietly shifts tone to assume that context, but doesn't make the scope explicit (see Big-Three Failure #2).

**Prompt tuning levers (B2b):**

1. **Add explicit anti-restatement rule:**

   ```
   CRITICAL: significance MUST add consequence, not restate the headline.
   The reader has already read the title. Do not tell them what happened again.
   Tell them what it MEANS — a specific downstream effect, enabled capability,
   triggered deadline, closed gap, or shifted competitive position.
   ```

2. **Add forbidden-echo check in prompt:**

   ```
   Do not use more than 3 consecutive words from the title in the significance.
   If you find yourself restating the subject-verb of the title, rewrite from
   the consequence instead.
   ```

3. **Add few-shot examples in prompt** (2 bad / 2 good pairs for the model):

   ```
   Title: "SEC finalizes AI disclosure rules with Q3 2026 deadline"
   BAD significance: "The SEC has finalized rules requiring public companies
     to disclose AI usage, with a Q3 2026 compliance deadline."  ← restatement
   GOOD significance: "Public companies now have ~18 months to stand up AI
     governance and inventory systems. Non-compliance exposes boards to
     $500K+ penalties and opens the first AI-enforcement test cases for
     the agency."  ← consequence + impact + downstream effect
   ```

4. **Schema refinement (add to `_refinements.ts`):**
   - Implement a `significanceComplementary(title, significance)` refinement that rejects outputs with >50% trigram overlap with the title.
   - Trade-off: can over-reject valid-but-echo-heavy outputs. Tune threshold on a 50-signal eval set.

5. **Emit `personalizationScope` sibling field** (new):
   - If significance was personalized using user context, emit a short label like `"For Financial Services"` or `"For Education / K-12"`.
   - UI renders as a small badge on the significance block so the reader knows scope.

**Bad / Good examples:**

| Title                                                               | Bad current significance                                                                                                                             | Good target significance                                                                                                                                                                                                                             |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Adobe ships first commercially-safe AI video model in public beta" | "Adobe's Firefly Video Model is now offered through a public beta web application positioned as the industry's first commercially safe video model." | "This closes the commercial-use gap that has blocked enterprise AI video adoption — legal review is no longer a blocker for teams evaluating generative video for marketing, training, or customer content."                                         |
| "SEC finalizes AI disclosure requirements with Q3 2026 deadline"    | "The SEC has finalized rules requiring public companies to disclose AI usage in operations with a Q3 2026 compliance deadline."                      | "Public companies have ~18 months to inventory AI systems and set up governance before first-wave enforcement. Boards without active AI programs face the highest compliance cost; RegTech vendors stand to gain $500K+ engagements per enterprise." |

---

### `signal.actionHint`

**Stage:** B2b · **Schema:** `completeString(20, 200)` · **Status:** keep, tighten

**Intent:** One-sentence imperative action — "what to do" for the user's role/team, in scannable form.

**Purpose in UX:**

- Brief card: ACTION row on HIGH IMPACT cards (amber label + content)
- Signal detail page: ACTION teaser below significance (above-the-fold decision support, per v2 spec — not yet implemented)

**Target content spec:**

- 1 sentence, imperative voice
- Names a role or team (Legal, CTO, Engineering, Board, Compliance, Product)
- ≤ 20 words
- Concrete verb ("Begin gap analysis", not "Consider reviewing")
- Specific object ("…against the new disclosure framework")
- Optional time hint (this week, by Q2, before enforcement)

**Validation criteria:**

- [ ] Starts with an imperative verb OR a role prefix + imperative verb
- [ ] Names a role/team/function (Legal, Compliance, CTO, etc.)
- [ ] ≤ 20 words
- [ ] No hedging ("Consider", "Think about", "Review the possibility of")
- [ ] Specific enough to hand off ("Audit X against Y" not "Look into this")

**Current failure modes:**

- Generally decent. Occasional hedging ("Consider reviewing…") slips through.
- Sometimes starts without role attribution: "Evaluate vendor options" — who evaluates?

**Prompt tuning levers (B2b):**

1. Add: _"Start with a role or team. Format: `{Role}: {imperative verb} {specific object} {optional time hint}`."_
2. Add banned-verb list: _"Do not start with Consider, Think, Explore, Review the possibility, Evaluate whether."_
3. Few-shot examples with good/bad role attribution.

**Examples:**

| Bad                                            | Good                                                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| "Consider reviewing AI governance posture"     | "Legal & Compliance: Begin AI system inventory against SEC disclosure framework this quarter"          |
| "Evaluate vendor options for video generation" | "Instructional Design Lead + IT: Pilot Firefly with 1–2 teams this month; defer full rollout until GA" |

---

### `signal.fullSummary` (SITUATION bullets)

**Stage:** B2b · **Schema:** `array(completeString(30, 260)).min(3).max(4)` · **Status:** **major redundancy; needs rescope**

**Intent:** Situational facts that the reader couldn't already infer from the title or significance. The "what else do I need to know beyond the headline?" layer.

**Purpose in UX:**

- Signal detail page: SITUATION section — bulleted list under the significance block

**Target content spec:**

- 3–4 bullets
- Each bullet adds a **distinct fact not derivable from the title or significance**
- Concrete facts: dates, numbers, named actors, specific mechanisms
- NOT a paraphrase of the title
- NOT overlapping with other bullets (each bullet covers a different dimension)
- Complete sentence ending with proper punctuation

**Validation criteria:**

- [ ] Bullet #1 is distinct from the title (not a paraphrase)
- [ ] Each subsequent bullet adds a dimension not covered by prior bullets
- [ ] Each bullet contains at least one concrete fact (date, number, quote, named mechanism)
- [ ] No bullet restates the significance paragraph

**Current failure modes:**

**Failure A (most common): Paraphrase loop**

From the live screenshot:

- Title: "Adobe Firefly launches commercially safe video model in web app…"
- Bullet 1: "Adobe released a new Firefly web application for generating videos using its Firefly Video Model in public beta."
- Bullet 2: "Adobe describes the Firefly Video Model as the industry's first commercially safe video model."
- Bullet 3: "The Firefly app is positioned as a destination that generates shorter videos in addition to images and vectors."
- Bullet 4: "Adobe also expands creator access through web and mobile pathways, including broader model availability described in related mobile app reporting."

Bullets 1–3 are the same fact rephrased. Only bullet 4 adds something (mobile pathway).

**Failure B: Generic framings**
"Positioned as a destination" / "including broader model availability described in related mobile app reporting" — prose that sounds informative but carries no fact.

**Prompt tuning levers (B2b):**

1. **Add explicit distinctness rule:**

   ```
   Each fullSummary bullet must add a distinct fact. Do not restate the
   title or another bullet in different words.

   Think dimensions:
   - Bullet 1: WHAT (specific mechanism, feature, or announcement detail)
   - Bullet 2: WHO (specific actors, counterparties, stakeholders)
   - Bullet 3: WHEN or WHERE (timeline, deadline, geography, scope)
   - Bullet 4 (optional): CONTEXT (prior state, counter-signal, dissent)

   If you cannot find 3 distinct dimensions in the facts, return 3 bullets
   instead of 4. Do not pad.
   ```

2. **Prefer 3 substantive over 4 thin** (already in prompt but not enforced strongly). Reinforce with: _"A 3-bullet SITUATION with distinct facts is better than 4 with overlap."_

3. **Add few-shot negative example** showing what paraphrase-looping looks like + rewrite.

4. **Runtime check** (post-hoc): compute trigram Jaccard similarity between bullets; if any pair > 0.5, flag for regen.

**Bad / Good examples:**

Bad (current live output):

> • Adobe released a new Firefly web application for generating videos using its Firefly Video Model in public beta.
> • Adobe describes the Firefly Video Model as the industry's first commercially safe video model.
> • The Firefly app is positioned as a destination that generates shorter videos in addition to images and vectors.
> • Adobe also expands creator access through web and mobile pathways.

Good (target):

> • The beta app accepts text and image prompts and generates clips up to 5 seconds, with outputs watermarked and cleared for commercial use.
> • Adobe is bundling access with existing Creative Cloud enterprise licenses; standalone pricing has not been announced.
> • Competing commercially-licensed models from Runway and Stability remain limited to research partners or beta waitlists as of launch.
> • Sora and other foundation-model players have not yet disclosed commercial-use frameworks.

Each bullet adds something the prior bullets and the title did NOT contain.

---

### `signal.whyItMatters` (IMPACT bullets)

**Stage:** B2b · **Schema:** `array(completeString(30, 260)).min(3).max(4)` · **Status:** **scope-labeling issue**

**Intent:** The business/strategic implications of the signal, scoped to the user's role and industry. The "so what for MY decisions?" layer.

**Purpose in UX:**

- Signal detail page: IMPACT section — bulleted list after SITUATION

**Target content spec:**

- 3–4 bullets
- Each bullet names a specific impact on the user's role, function, or industry
- Quantified where possible (cost, time, headcount, revenue)
- Attributes risks and opportunities to specific teams/functions
- Optionally uses the `personalizationScope` label so the reader knows what scope was assumed

**Validation criteria:**

- [ ] Each bullet names a specific audience/function/role for the impact
- [ ] At least one bullet has a quantified dimension (cost, timeline, or scope)
- [ ] No bullet is generic ("this will affect the industry") without attribution
- [ ] Bullets don't overlap with SITUATION bullets

**Current failure modes:**

**Failure A: Invisible scope leak**

From the live screenshot (brief prompt was generic "AI video creation"), IMPACT bullets are entirely education-scoped:

- "'Commercially safe' positioning can reduce review overhead for educational content creation at scale."
- "Web access supports rapid piloting, while mobile access widens where teachers and students can author content."
- "Multi-capability workflows combine generation and asset remixing, which can shorten lesson production cycles."
- "Public beta increases adoption velocity, so governance and training need to keep pace."

All four bullets assume K-12/education scope, because the user's brief description contained education context. The UI shows these with no scope label. A shared-link recipient or out-of-context viewer sees 4 education bullets for a generic "AI video" brief and wonders why.

**Failure B: Generic "the industry" framings**
When user context is absent, IMPACT bullets default to "enterprises will benefit", "vendors will see demand" — attributes everything to vague audiences.

**Prompt tuning levers (B2b):**

1. **Add scope emission rule:**

   ```
   When user context is applied to frame whyItMatters bullets, emit a
   personalizationScope field naming the scope used. Format: 2–5 words,
   e.g., "Education / K-12", "Financial Services", "SMB / Owner-Operator".

   When no user context is available, leave personalizationScope null
   and frame bullets at the named-function level (Legal, CTO, Product)
   rather than "the industry".
   ```

2. **Require role/function attribution per bullet:**

   ```
   Each whyItMatters bullet must name the audience it speaks to — a
   specific function, role, or industry segment. Not "enterprises",
   not "companies". Use "Legal teams", "CTOs", "K-12 IT directors",
   "Regional banks under $10B AUA", etc.
   ```

3. **Quantification encouragement:**
   ```
   At least one whyItMatters bullet should include a quantified dimension:
   cost range, timeline, headcount, revenue impact, market-size signal.
   If the facts don't support quantification, omit rather than invent —
   but you should be able to find at least one from the facts.
   ```

**Schema addition proposed:**

```typescript
personalizationScope: z.string().min(2).max(40).optional();
```

**UI binding:** Render as a badge on the IMPACT section label:

```
IMPACT · For Education / K-12
```

**Bad / Good examples:**

Bad (current, scope leaks silently):

> • "Commercially safe" positioning can reduce review overhead for educational content creation at scale.
> • Web access supports rapid piloting, while mobile access widens where teachers and students can author content.
> • Multi-capability workflows combine generation and asset remixing, which can shorten lesson production cycles.
> • Public beta increases adoption velocity, so governance and training need to keep pace.
> _(No scope label shown)_

Good (target, scope labeled):

> _Section label: `IMPACT · For Education / K-12`_
> • **Instructional Design leads:** Commercial-safety clears legal review for classroom and district deployments — content can move to production without custom licensing negotiations.
> • **K-12 IT directors:** Mobile authoring opens teacher-generated content workflows at scale; governance rules will need to address student-facing generated content (estimated 2–3 policy updates required).
> • **District procurement:** Pricing not yet announced — early adopters risk $50–200K surprise costs vs bundled Creative Cloud licenses.
> • **Curriculum teams:** Asset-remix workflows can compress lesson-development from weeks to days, but QA and vendor-governance workload grows proportionally.

Each bullet names the audience, at least two are quantified, scope is labeled.

---

### `signal.sentimentValence`

**Stage:** B2b (proposed addition) · **Schema:** `z.enum(["risk", "opportunity", "neutral"])` — proposed · **Status:** **NEW**

**Intent:** Classify each signal as risk-dominant, opportunity-dominant, or neutral. Surfaced in the UI as a colored left border on the significance block (red/green/none).

**Purpose in UX:**

- Signal detail page: left-border color on significance block (red for risk, green for opportunity, no border for neutral)
- Brief card: optional inline indicator (e.g., subtle tint on card accent)
- Per core-design-philosophy.md §7, amber stays reserved for attention/action — valence uses green/red in muted intensity

**Target content spec:**

- Exactly 3 values
- Scoped to the user's role/industry when personalization applied
- Conservative: `neutral` is the correct default when evidence is mixed

**Validation criteria:**

- [ ] Signal classified as "risk" contains at least one explicit risk term (deadline, liability, downside, exposure, contraction, threat)
- [ ] Signal classified as "opportunity" contains at least one explicit opportunity term (enables, unlocks, expands, accelerates, gains)
- [ ] Signal classified as "neutral" has mixed or informational framing
- [ ] Valence is consistent with significance tone

**Current failure modes:**

- Field does not exist. UI has no way to surface "is this good or bad for me?" without the reader parsing text.

**Prompt tuning levers:**

1. Add to B2b prompt:

   ```
   Classify sentimentValence as "risk", "opportunity", or "neutral" based
   on the net impact for the user's role/industry (when provided) or the
   named audiences in whyItMatters (when not).

   - "risk": net downside dominates — deadlines, liabilities, disruption
     to existing workflows, competitive threats, compliance exposure.
   - "opportunity": net upside dominates — new capabilities, market
     openings, competitive advantage, efficiency gains.
   - "neutral": mixed or informational — some benefit some cost, or
     purely factual/contextual without a clear net direction.

   Default to "neutral" when evidence is balanced. Do not classify
   a signal as "risk" unless at least one bullet in whyItMatters
   explicitly names a cost, threat, or liability.
   ```

2. Few-shot examples of each class.

3. Eval set: manually label 50 historical signals and track accuracy; treat <80% agreement as prompt-tuning signal.

**Recommendation:** Ship behind a feature flag initially. Validate on 200+ signals before exposing to all users.

---

### `signal.riskFlag` + `riskReason`

**Stage:** B2b (proposed addition) · **Schema:** `riskFlag: z.boolean()`, `riskReason: completeString(10, 140).optional()` — proposed · **Status:** **NEW**

**Intent:** Binary flag for signals that contain deadlines, compliance dates, contradictions, or outlier evidence. Surfaced as an inline amber "⚠ Watch" pill in the UI.

**Purpose in UX:**

- Brief card: amber pill in card header next to temporal chip
- Signal detail page: amber pill in metadata row
- Hover/focus tooltip shows `riskReason`

**Target content spec:**

- `riskFlag: true` when AT LEAST ONE of:
  - Deadline language (Q\_ YYYY, by [date], within N weeks, before…)
  - Compliance / regulatory language (SEC, EU, GDPR, HIPAA, state-level legislation)
  - Contradiction between sources (≥2 sources with conflicting claims)
  - Outlier signal (only 1 source when topic is typically multi-sourced)
- `riskReason`: short phrase explaining why, shown on hover. ≤ 140 chars.

**Validation criteria:**

- [ ] Every `riskFlag: true` has a `riskReason`
- [ ] `riskReason` names a specific deadline/rule/contradiction, not generic risk language
- [ ] `riskFlag: false` signals have no `riskReason`

**Current failure modes:**

- Field does not exist.

**Prompt tuning levers:**

1. Add to B2b prompt:

   ```
   Set riskFlag: true if any of these conditions hold:
   - A date or deadline within 120 days is mentioned as binding
   - A regulatory body is named as the actor (SEC, EU Commission, etc.)
   - Sources disagree on a material fact (called out in fullSummary)
   - Evidence comes from only 1 source for a claim that would typically
     have multi-source coverage

   When riskFlag is true, emit riskReason as a short phrase (≤ 140 chars)
   naming the specific deadline, regulation, or contradiction.
   When false, omit riskReason entirely.
   ```

2. Require `riskReason` when `riskFlag` is true (schema-level coupling).

3. Be conservative: false positives will create "⚠ Watch" pill noise that erodes trust. Tune threshold on eval set; prefer precision over recall.

**Examples:**

| Signal                                                             | riskFlag | riskReason                                                                      |
| ------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------- |
| "SEC finalizes AI disclosure rules with Q3 2026 deadline"          | true     | "Q3 2026 compliance deadline; non-compliance exposes boards"                    |
| "Adobe ships commercially-safe Firefly Video Model in public beta" | false    | _(omitted)_                                                                     |
| "Runway and OpenAI disagree on commercial-safety frameworks"       | true     | "Sources contradict on whether Sora's framework qualifies as commercially safe" |

---

### `signal.watchFor`

**Stage:** B2b (proposed addition) · **Schema:** `completeString(30, 180).optional()` — proposed · **Status:** **NEW (HIGH IMPACT only)**

**Intent:** A 1-line forward-looking signal — what to monitor next, for HIGH IMPACT signals only. Replaces the `executiveSummary.whatToWatch` field at per-signal granularity.

**Purpose in UX:**

- Signal detail page: "WATCH FOR" single-line row below ACTION (HIGH IMPACT only)
- Per brief-page v2 spec, optional HIGH IMPACT card row

**Target content spec:**

- 1 sentence, 30–180 chars
- Names a specific future event, metric, or decision point
- Time-bounded when possible (Q2, by EOY, before enforcement)
- Optional — only emit when a genuinely forward-looking signal exists in the evidence

**Validation criteria:**

- [ ] Only emitted for `importanceTier: "high"` signals
- [ ] Names a specific thing to watch (event, metric, decision, release)
- [ ] Does NOT duplicate content in `outlook` (Call C; detail-page only)

**Prompt tuning levers:**

1. Emit at B2b for HIGH IMPACT signals only; leave undefined otherwise.
2. Keep distinct from Call C `outlook` (which is a detail-page bullet list; `watchFor` is a card-level 1-liner).

**Examples:**

| Good                                                                                                      | Bad                                                                  |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| "SEC enforcement guidance expected Q3 2026 — watch for safe-harbor provisions and first test cases."      | "Things will continue to evolve." _(no specificity)_                 |
| "Competing vendors (Runway, Stability) expected to announce commercial-safety frameworks within 90 days." | "Future announcements from other players." _(no timeline, no actor)_ |

---

### `signal.actionItems` (ACTION bullets)

**Stage:** C (development-detail) · **Schema:** `array(completeString(20, 180)).min(2).max(4)` · **Status:** **reliability issue — critical content in least-reliable stage**

**Intent:** 2–4 role-attributed, concrete action tasks. Expanded from the 1-sentence `actionHint` into delegatable items.

**Purpose in UX:**

- Signal detail page: ACTION section — bullet list with amber label

**Target content spec:**

- 2–4 bullets
- Each bullet starts with a role/team prefix (Legal:, CTO:, Board:, etc.)
- Imperative verb after the role
- ≤ 180 chars per bullet
- Concrete, delegatable (the reader should be able to forward a specific bullet to the named role)
- NOT hedged

**Validation criteria:**

- [ ] Every bullet has a role prefix (Legal, CTO, Product, Compliance, Board, Engineering, etc.)
- [ ] Every bullet has an imperative verb in position 2 (after prefix)
- [ ] No hedging ("Consider", "Review the possibility of")
- [ ] Bullets are delegatable, not advisory (a specific team can own each one)

**Current failure modes:**

**Failure A (structural): Silent missing**
Call C is async, optional, and non-blocking. When it fails, empties, or is slow, the ACTION section just doesn't render. The reader has no way to tell whether the AI decided no action is needed, or the call failed.

The screenshot of the Adobe Firefly signal shows SOURCES directly after IMPACT — no ACTION section. The reader gets no "what to do?" layer for a HIGH IMPACT signal.

**Failure B: Role prefix missing**
Sometimes bullets skip the role prefix: "Review procurement process" → who reviews?

**Failure C: Content duplicates `actionHint`**
When Call C generates actionItems, occasionally the first bullet is a verbose rephrase of the B2 `actionHint` rather than an expansion into a distinct action.

**Prompt tuning levers:**

**Structural (most important):**

1. **Move minimal ACTION to B2b as part of `actionHint` + a bare-bones `actionItems` list.** Let Call C enrich with role attribution and add context. This makes ACTION always-present, not optional.
2. **Alternative:** If Call C stays optional, enforce UI contract: when `actionItems` is empty, render "No action required — informational signal" (honest empty state) rather than hiding the section.
3. **Alternative:** Make Call C synchronous with B2. Trade-off: slower initial paint by ~2–5s.

**Prompt-level:**

1. Add to Call C prompt:

   ```
   Every actionItem MUST start with a role or team prefix followed by a
   colon, then an imperative verb. Format:
   "{Role}: {verb} {specific object} {optional time hint}"

   Accepted role prefixes: Legal & Compliance, Legal, Compliance, CTO,
   Engineering, Product, Marketing, Sales, Operations, Board, Executive,
   Finance, HR, Risk, Procurement, IT, Security.

   Do NOT begin a bullet without a role prefix.
   ```

2. Add:

   ```
   actionItems must extend, not restate, the brief card's actionHint.
   The actionHint is a 1-sentence summary; actionItems expand it into
   2–4 concrete delegatable tasks across different roles.
   ```

3. Few-shot examples with role prefixes.

**Bad / Good:**

Bad (silent failure mode — nothing renders):

> _(ACTION section absent entirely)_

Bad (content failure — no role):

> • Review the new disclosure framework
> • Consider gap analysis
> • Look into compliance tooling

Good:

> • **Legal & Compliance:** Complete gap analysis against the new SEC disclosure framework this quarter; map existing AI systems to required reporting categories.
> • **CTO / Engineering:** Build inventory of AI/ML models in production, including vendor-supplied systems, by end of Q2.
> • **Board / Executive:** Add Q3 2026 compliance deadline to risk calendar; request readiness assessment at next board meeting.

---

### `signal.outlook` (OUTLOOK bullets)

**Stage:** C · **Schema:** `array(completeString(20, 220)).min(1).max(3)` · **Status:** keep

**Intent:** Forward-looking signals and trends to monitor. What to watch next, beyond the immediate fact.

**Purpose in UX:**

- Signal detail page: OUTLOOK section — bullet list

**Target content spec:**

- 1–3 bullets
- Each names a specific future event, deadline, decision, or trend to monitor
- Time-bounded where possible
- NOT speculative invention — grounded in evidence
- Distinct from `watchFor` (which is a 1-line card-level summary)

**Validation criteria:**

- [ ] Each bullet names a specific thing to watch
- [ ] Time-bound when the evidence supports it
- [ ] No pure speculation unsupported by facts

**Current failure modes:**

- Same structural issue as `actionItems`: Call C silent-missing means OUTLOOK often doesn't render at all.
- When rendered, quality is generally acceptable.

**Prompt tuning levers:**

1. Address the same structural reliability issue (see `actionItems` §Structural).
2. Keep current prompt; tune only if eval shows quality drift.

---

### `signal.suggestedFollowUps`

**Stage:** C · **Schema:** 2–3 objects with `label`, `promptKey`, `contextAnswerable` · **Status:** keep

**Intent:** Pre-generated Intelligence Assist follow-up prompts specific to the signal.

**Purpose in UX:**

- Signal detail page Intelligence Assist section: contextual follow-up buttons alongside fixed prompts ("What are we missing?", "Quantify the impact")

**Target content spec:**

- 2–3 objects
- Each `label`: a question or prompt, 10–160 chars
- `contextAnswerable: true` → can be answered from cached data (Instant, 1 credit)
- `contextAnswerable: false` → needs web search (Deep Research, 10 credits)
- `promptKey`: short snake_case identifier for analytics/telemetry

**Validation criteria:**

- [ ] Labels are signal-specific, not generic
- [ ] `contextAnswerable` honestly reflects whether cached facts can answer
- [ ] Mix of answerable + web-needed (both tiers represented when possible)

**Current failure modes:**

- Generally acceptable when Call C succeeds. Same silent-missing issue when it doesn't.
- Occasionally `contextAnswerable: true` is marked when the question actually requires fresh web data (e.g., "What has changed since the announcement?").

**Prompt tuning levers:**

1. Tighten `contextAnswerable` definition in prompt:

   ```
   Mark contextAnswerable: true ONLY if the question can be answered
   definitively using the signal's own facts and supporting evidence.

   Mark contextAnswerable: false if the answer requires:
   - Information later than the signal's fact timestamp
   - Comparison to a competitor, regulation, or market not in the facts
   - Aggregated data from multiple external sources
   - Any speculation beyond the evidence
   ```

2. Address structural silent-missing as with `actionItems`.

---

### `signal.freeFormExample`

**Stage:** C · **Schema:** `completeString(15, 160)` · **Status:** keep

**Intent:** A contextual placeholder question for the free-form Intelligence Assist input, generated specifically for this signal.

**Purpose in UX:**

- Signal detail page Intelligence Assist: placeholder text in the "Ask something specific" input field when expanded.

**Target content spec:**

- 1 sentence, phrased as a question
- Specific to the signal (references something concrete from the signal)
- 15–160 chars

**Validation criteria:**

- [ ] Is a question (ends with `?`)
- [ ] References a specific detail from the signal (not a generic "What are the implications?")

**Current quality:** Generally acceptable. No major failure modes observed.

**Prompt tuning levers:**

- None critical. Keep current prompt.

---

### `signal.publishedAt`

**Stage:** A (ingestion) · **Status:** wire through to UI

**Intent:** Publication timestamp of the earliest source or the signal's canonical time anchor. Used for temporal chips ("Today" / "Yesterday" / "3d ago").

**Purpose in UX:**

- Brief card: temporal chip in card header
- Signal detail page: (new) reading time + temporal chip in metadata row

**Target content spec:**

- ISO 8601 string
- UTC or timezone-aware
- Derived from earliest source's publication time, or the cluster's canonical time

**Validation criteria:**

- [ ] Always populated (fall back to brief generation time if source time is missing)
- [ ] Timezone-aware

**Current failure modes:**

- Occasionally undefined for signals where source publication time is missing.
- UI (current) does not show the date — so the gap isn't visible today, but the brief-page and signal-detail redesigns both depend on this field.

**Fix:**

- Ensure ingestion always populates `publishedAt` with a fallback chain: earliest source time → cluster time → brief generation time.
- Wire through schema: `signal.publishedAt: z.string().datetime()` (required, non-nullable).

---

### `signal.sourceOutlets`

**Stage:** A (ingestion-derived) · **Status:** **NEW derivation**

**Intent:** Array of unique source domains covering the signal. Used for "3 outlets" diversity indicator next to source count.

**Purpose in UX:**

- Brief card: "5 sources · 3 outlets" metadata
- Signal detail page: "Based on 5 sources from 3 outlets"

**Target content spec:**

- `string[]` of unique domains (e.g., `["adobe.com", "nasdaq.com", "etcentric.org"]`)
- Sorted (deterministic)
- Always ≥ 1

**Validation criteria:**

- [ ] No duplicates
- [ ] Lowercase
- [ ] Host-only (no path)

**Current failure modes:**

- Field does not exist. Current impl shows source count only.

**Fix:**

- Derive at ingestion / B1 from `sources[].url`. Parse hostname, dedupe, sort.
- Add to schema as `signal.sourceOutlets: z.array(z.string()).min(1)`.

---

## Implementation Checklist

Ordered by impact on UX quality:

### Tier 1 — Fix significance restatement (highest-impact)

- [ ] Add anti-restatement directive to `prompts/brief-output.ts` significance instruction
- [ ] Add few-shot examples (2 bad / 2 good pairs) for significance
- [ ] Implement trigram-overlap refinement in `schemas/_refinements.ts`
- [ ] Run 50-signal eval; tune threshold
- [ ] Ship behind flag; compare pre/post user engagement

### Tier 2 — Fix SITUATION/IMPACT redundancy + scope labeling

- [ ] Add distinctness rule for `fullSummary` bullets
- [ ] Add role/function attribution rule for `whyItMatters` bullets
- [ ] Add `personalizationScope` field to B2b schema and prompt
- [ ] Wire scope badge into signal-detail UI (IMPACT section label)
- [ ] Eval on 50 signals across 3 user-context variants

### Tier 3 — Fix ACTION reliability

- [ ] Decide structural fix: move minimal actionItems to B2b, OR synchronous Call C, OR graceful-empty UI contract
- [ ] Add role-prefix requirement to `prompts/development-detail.ts`
- [ ] Add banned-verb list (Consider, Think, Review the possibility, Evaluate whether)
- [ ] Test in playground with known-good signals

### Tier 4 — New fields for brief-page and signal-detail redesigns

- [ ] Add `brief.topicLabel` generation (B2b addition)
- [ ] Add `signal.sentimentValence` classifier
- [ ] Add `signal.riskFlag` + `signal.riskReason` classifier
- [ ] Add `signal.watchFor` (HIGH IMPACT only)
- [ ] Add `signal.personalizationScope` (optional, when personalization applied)
- [ ] Wire `signal.publishedAt` + `signal.sourceOutlets` through from ingestion
- [ ] Schema migration if needed
- [ ] UI bindings per redesign specs

### Tier 5 — Drop deprecated fields

- [ ] Remove `executiveSummary.*` fields from schema once brief-page v2 ships
- [ ] Remove corresponding prompt instructions from `prompts/brief-output.ts`
- [ ] Database migration to clear historical summaries (optional)
- [ ] Type regeneration

---

## Evaluation Framework

Before shipping any prompt change, evaluate against a fixed set of 30–50 representative signals spanning:

- **Domain diversity:** regulatory, product launch, M&A, research, earnings, policy
- **User context diversity:** with/without user profile, different industries
- **Quality target:** each field should pass its validation criteria on 90%+ of eval set
- **Regression guard:** previously passing fields should continue to pass

**Metrics to track per field:**

- Pass rate against validation criteria (human-labeled or rubric-scored)
- Trigram overlap with title (for significance, fullSummary)
- Role-attribution presence (for actionItems, whyItMatters)
- Length distribution within cap bounds
- AI cost / tokens per field (to avoid regressions)

**Eval cadence:** Run before each prompt change to master; weekly on production samples.

---

## Appendix: Quick Reference Table — What Each Field Must Be Distinct From

| Field                               | Must NOT restate                                             | Must ADD                                              |
| ----------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------- |
| `signal.title`                      | —                                                            | Concrete actor + active verb + specific object        |
| `signal.significance`               | Title                                                        | Implication, consequence, downstream effect           |
| `signal.fullSummary` (each bullet)  | Title, other bullets, significance                           | A distinct fact dimension (what/who/when/context)     |
| `signal.whyItMatters` (each bullet) | Title, significance, fullSummary, other whyItMatters bullets | Role-attributed business impact (ideally quantified)  |
| `signal.actionHint`                 | Title                                                        | "What to do" in 1 sentence with role                  |
| `signal.actionItems` (each bullet)  | actionHint, other actionItems                                | Role-prefixed delegatable task                        |
| `signal.outlook` (each bullet)      | Title, significance, watchFor                                | Future event/decision/trend to watch                  |
| `signal.watchFor`                   | outlook                                                      | Signal-level 1-line forward signal (HIGH IMPACT only) |

---

## Appendix: Forbidden Patterns Across All Fields

These should be caught by prompt rules or schema refinements:

- "Revolutionary", "game-changing", "cutting-edge" (banned per core-design-philosophy.md)
- "AI-powered", "smart", "intelligent" (empty modifiers)
- "Comprehensive", "end-to-end" (vague scale claims)
- "The industry will …" (unattributed "industry")
- "Companies should …" (no specific role)
- "Consider", "Think about", "Review the possibility of" (hedged imperatives for action fields)
- Inline citations: "(Reuters)", "[techcrunch.com]", "per Bloomberg" (already banned; keep enforcing)
- "According to …" attributions
- Truncated sentences ending mid-clause
- Strings that merely rephrase the title in different words
