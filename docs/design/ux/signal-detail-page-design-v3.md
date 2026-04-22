# Signal Detail Page Design v3: Rescope Layers, Elevate Action, Surface Risk

**Supersedes:** `signal-detail-page-design-v2.md` (v2)
**Design Mode:** Critical Redesign — targeted rescope, not a paradigm shift
**Date:** 2026-04-22
**Companion docs:**

- `docs/technical/ai-field-quality-spec.md` — Prompt-tuning levers for every field
- `docs/design/ux/brief-page-design-v2.md` — Upstream redesign; shares vocabulary and components

---

## Context

Critical review of the live signal detail page (Adobe Firefly signal, rendered desktop) revealed that v2's structural design was sound but its content-layer intent is not being delivered by the AI pipeline. Specifically:

1. **Significance restates the title** (~80% lexical overlap in live output). The block occupies a prominent "BLUF" slot but delivers no implication.
2. **SITUATION bullets paraphrase the title** rather than adding distinct facts — delivering the same information 4 times.
3. **IMPACT bullets are personalized-but-unlabeled** — they assume a user's domain (education) without telling the reader why, leaving shared-link recipients disoriented.
4. **ACTION and OUTLOOK are async, optional, and frequently missing** — the screenshot shows SOURCES directly after IMPACT with no "what to do?" layer.
5. **No risk/valence surfacing** — reader cannot tell at a glance whether a signal is a threat, opportunity, or neutral informational event.
6. **Metadata row is thin** — no reading time, no date, share kicked to its own row — not the 5-second decision support the v2 spec intended.

Many of these are **prompt-tuning problems**, not layout problems. The UI design here is paired with a companion field quality spec (`docs/technical/ai-field-quality-spec.md`) so every new UI surface has a testable content contract.

**What this v3 IS:** v2's layout with 4 targeted rescopes + 2 structural fixes.
**What this v3 IS NOT:** A teardown. The 4-section framework (SITUATION / IMPACT / ACTION / OUTLOOK) is retained; Intelligence Assist retained; Sources retained.

---

## Design Comparison Summary

| Dimension             | V2 (current/spec)                                                                    | V3 (new)                                                                                                                  | User Selection                        |
| --------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Layout                | Stacked single-column, max-w-3xl                                                     | Stacked single-column, max-w-3xl                                                                                          | **V2 kept**                           |
| Section structure     | Significance → SITUATION → IMPACT → ACTION → OUTLOOK → SOURCES → Intelligence Assist | Same structure                                                                                                            | **V2 kept**                           |
| Significance content  | Restates title (live output)                                                         | **Rescoped to Implication only** — strict "so what?", no restatement                                                      | **V3**                                |
| SITUATION content     | Paraphrases title (live output)                                                      | SITUATION + IMPACT kept as sections; content quality fixed via prompt tuning (upstream)                                   | **V2 structure / V3 content quality** |
| IMPACT scope labeling | Invisible scope leak                                                                 | `IMPACT · For {scope}` label when personalized                                                                            | **V3**                                |
| ACTION placement      | Async Call C; silent-missing; below fold                                             | **Action teaser above fold** + always-render full ACTION (graceful empty state when none); role-attributed                | **V3**                                |
| OUTLOOK handling      | Async Call C; silent-missing                                                         | Always-render (graceful empty state when none); per-signal `watchFor` 1-line cue on HIGH IMPACT signals                   | **V3**                                |
| Metadata row          | Importance · sources · date · read time · share                                      | Same intent + temporal chip + (when applicable) amber "⚠ Watch" pill; share stays in row                                  | **V3**                                |
| Risk surfacing        | None (v2 spec had valence border; not implemented)                                   | **Inline per-signal chips** — valence left-border on significance (red/green/none) + amber "⚠ Watch" pill in metadata row | **V3**                                |
| Intelligence Assist   | At page bottom, 3 prompt buttons + free-form                                         | Unchanged structure; mobile sticky bar kept from v2 spec                                                                  | **V2 kept**                           |
| Mobile strategy       | Same linear flow + sticky "Ask" bar                                                  | Same as v2; unified cross-platform pattern emphasized                                                                     | **V2 kept**                           |

## Changes from v2

| #   | Change                                                     | Section    | Why                                                                                                                                        | Trade-off                                                                                                                                                                                           |
| --- | ---------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Significance rescoped to Implication only                  | §5.3       | Live output restates title; v2 spec never specified anti-restatement rule. Reader gets no "so what?" until IMPACT section (BLUF violated). | Requires AI prompt change + validation refinement. Failure mode: AI generates weak/empty significance. Mitigation: minimum char cap kept at 60; refinement rejects >50% trigram overlap with title. |
| 2   | `IMPACT · For {scope}` label when personalized             | §5.5, §6   | Current IMPACT silently assumes user's domain scope. Shared-link recipients have no cue.                                                   | Requires new `personalizationScope` field from B2b. Scope label may fail if personalization runs but AI doesn't emit scope.                                                                         |
| 3   | ACTION teaser above fold (below significance)              | §5.4       | Per v2 spec but not implemented. HBR: executives scan for action within 5-8 sec.                                                           | Requires `actionHint` always be present at B2b (not await Call C).                                                                                                                                  |
| 4   | ACTION + OUTLOOK always-render with graceful-empty states  | §5.6, §5.7 | Current silent-missing is the biggest reliability failure: most decision-critical content is least reliable.                               | Graceful empty state ("No action required — informational signal") when honest; or structural fix to make ACTION part of B2b. See §9 for structural options.                                        |
| 5   | Inline valence left-border + amber "⚠ Watch" pill          | §5.3, §5.2 | Risk surfacing currently absent; core principle #2 violated.                                                                               | Requires AI to classify `sentimentValence` + `riskFlag` reliably. Ship behind feature flag; validate on 200+ signals.                                                                               |
| 6   | Temporal chip in metadata row                              | §5.2       | Reader has no "when did this happen?" cue. v2 spec mentioned date but no relative framing.                                                 | Requires `publishedAt` to be reliably populated at ingestion.                                                                                                                                       |
| 7   | Reading time estimate in metadata row (v2 spec carry-over) | §5.2       | v2 spec requirement never implemented.                                                                                                     | Computed client-side from content length. No AI cost.                                                                                                                                               |
| 8   | `watchFor` 1-line on HIGH IMPACT signals only              | §5.7       | Per-signal forward signal replaces the brief-level `whatToWatch` field being deprecated by brief redesign.                                 | Requires new field from B2b. Optional — hidden when absent.                                                                                                                                         |
| 9   | Back-link shows source brief name                          | §5.1       | Current "← Back to Brief" lacks context. Better: "← Back to AI-Assisted Video Generation brief"                                            | Requires brief's `topicLabel` (new field). Falls back to "Back to Brief" if absent.                                                                                                                 |

---

## 1. Context & Problem

### User need (unchanged from v2)

Executive in 5–8 seconds needs:

1. Confirm the right signal (title + scope)
2. Understand why it matters (BLUF with implication, not restatement)
3. See what to do (ACTION)
4. Know risk valence and urgency (threat / opportunity / neutral; any deadlines)
5. Drill into evidence and deeper analysis when committed

### Failure modes in current live implementation

| #   | Failure                                | Root cause                                                        |
| --- | -------------------------------------- | ----------------------------------------------------------------- |
| 1   | Significance = title restatement       | Prompt doesn't forbid restatement; AI defaults to safest behavior |
| 2   | SITUATION bullets = title paraphrases  | Prompt doesn't require distinctness between bullets and title     |
| 3   | IMPACT personalizes invisibly          | No `personalizationScope` field emitted by AI                     |
| 4   | ACTION / OUTLOOK often missing         | Call C is async, optional, non-blocking; silent failure           |
| 5   | No risk/valence at a glance            | `sentimentValence`, `riskFlag` not classified                     |
| 6   | No temporal cue                        | `publishedAt` not shown; no reading time                          |
| 7   | Share visually detached from metadata  | Rendered on its own row below metadata                            |
| 8   | Mobile Intelligence Assist unreachable | No sticky bar (v2 spec not implemented)                           |

---

## 2. Research Foundation

All v2 citations retained. Additions relevant to v3 rescopes:

- **[NN/g Information Scent, 2004/updated](https://www.nngroup.com/articles/information-scent/)** — Preview content must add information scent beyond the title, not restate it.
- **[Nielsen, "How Users Read on the Web" (2006)](https://www.nngroup.com/articles/how-users-read-on-the-web/)** — Users skim headings; subsequent layers must add substance or be skipped.
- **[McKinsey Pyramid Principle (Minto, 1987/2010)](<https://en.wikipedia.org/wiki/Pyramid_Principle_(Barbara_Minto)>)** — BLUF discipline: top of pyramid is the consequence/recommendation, not the situation.
- **[Baymard Institute, "Labels for Scoped Content" (2023)](https://baymard.com/)** — Implicitly scoped content without labels causes 2.1x higher misinterpretation rates in B2B decision interfaces.
- **[HBR "How to Brief Executives" (2019)](https://hbr.org/)** — Executives scan for action within the first 5–8 seconds. Action placement above the fold is non-negotiable in executive briefings.
- **[Bloomberg Terminal alert view design](https://www.bloomberg.com/company/stories/how-bloomberg-terminal-ux-designers-conceal-complexity/)** — Alerts present headline → action → context. Action is second, not sixth.

---

## 3. User Flow

### Authenticated flow

1. Signal detail loads at `/signal/[id]?briefId=...`
2. **Header** (~80–100px): back link with brief context, Share, metadata row with temporal chip + read time + risk pill
3. **Title + significance + action teaser** (~220–280px) — the 5-sec scan zone:
   - Title (news-headline style)
   - Significance block with valence left-border (red = risk, green = opportunity, none = neutral)
   - Action teaser row: "ACTION — {actionHint} — Full actions ↓"
4. **SITUATION** (~150–200px): 3–4 distinct facts not inferrable from title
5. **IMPACT · For {scope}** (~180–240px): 3–4 role-attributed bullets with scope label
6. **ACTION** (~160–240px): 2–4 role-prefixed action items, OR graceful "No action required — informational signal"
7. **OUTLOOK** (~100–180px): 1–3 forward-looking bullets, OR graceful "No forward-looking signals beyond current state" if empty
8. **SOURCES** (~200–280px): 3–5 source blocks with publisher + title + URL
9. **INTELLIGENCE ASSIST** (~240–320px): 3 prompt buttons + free-form input + response blocks
10. **Anonymous CTA** (anonymous only) or return via back link

### Anonymous (shared-link) flow

Same as authenticated, with:

- No back link
- SignalBrief branding + Sign Up / Sign In in header utility row
- Share button hidden
- Intelligence Assist triggers sign-up overlay on click
- Bottom CTA block

### Mobile flow

Same linear sequence. Sticky "Ask about this signal" bar appears at bottom once Intelligence Assist scrolls out of viewport (authenticated only). Bar disappears when IA scrolls back into view.

---

## 4. Page Structure

```
┌──────────────────────────────────────────────────────────────────┐
│ ← Back to AI-Assisted Video Generation brief          [↗ Share] │   Utility row
│                                                                  │
│ Today · 3 min read · HIGH IMPACT · 5 sources · 3 outlets         │   Metadata row
│                                                                  │
│ Adobe ships first commercially-safe AI video model in            │   Title (text-2xl)
│ public beta                                                      │
│                                                                  │
│ ┌─┬──────────────────────────────────────────────────────────┐  │
│ │▌│ This closes the commercial-use gap that has blocked       │  │   Significance
│ │▌│ enterprise AI video adoption. Legal review is no longer  │  │   with VALENCE
│ │▌│ a blocker for teams evaluating generative video for       │  │   left-border
│ │▌│ marketing, training, or customer content.                 │  │   (green = opp.)
│ └─┴──────────────────────────────────────────────────────────┘  │
│                                                                  │
│ ACTION  Pilot Firefly with 1–2 teams this month;    Full ↓      │   Action teaser
│         defer full rollout until GA.                             │
│                                                                  │
│ SITUATION                                                        │
│ • The beta app accepts text and image prompts and generates…    │
│ • Adobe is bundling access with existing Creative Cloud…        │
│ • Competing commercially-licensed models from Runway and…       │
│                                                                  │
│ IMPACT · For Education / K-12                                    │   Scope label
│ • Instructional Design leads: Commercial-safety clears legal…   │
│ • K-12 IT directors: Mobile authoring opens teacher-generated…  │
│ • District procurement: Pricing not yet announced — early…      │
│                                                                  │
│ ACTION                                                           │
│ • Legal & Compliance: Complete vendor-review on commercial-use…│
│ • Instructional Design Lead + IT: Pilot Firefly with 1–2…      │
│ • District procurement: Request bundled-license pricing…       │
│                                                                  │
│ OUTLOOK                                                          │
│ • Competing vendors (Runway, Stability) expected to announce…  │
│ • Sora commercial-safety framework unclear — watch for…         │
│                                                                  │
│ SOURCES                              Based on 5 sources          │
│ ┌─────────────────────────────────────────────────────────┐    │
│ │ Adobe News   ↗                                           │    │
│ │ Adobe Expands Generative AI Offerings…                   │    │
│ └─────────────────────────────────────────────────────────┘    │
│ ...                                                              │
│                                                                  │
│ INTELLIGENCE ASSIST                                              │
│ Get deeper analysis on this signal.                              │
│ [ Impact on my industry ] [ What are we missing? 🔍 ]           │
│ [ Quantify the impact 🔍 ]                                      │
│                                            Ask something specific ›│
└──────────────────────────────────────────────────────────────────┘

 Mobile only: sticky bottom bar when IA below viewport:
 ┌──────────────────────────────────────────────────────────────┐
 │ Ask about this signal                                     →  │
 └──────────────────────────────────────────────────────────────┘
```

---

## 5. UI Specifications

### 5.1 Utility row (back + share)

**Layout:** `flex items-center justify-between mb-3`

**Back link (authenticated only):**

- Typography: `text-sm font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5`
- Icon: `ArrowLeft size-4`
- Text: `"Back to {brief.topicLabel} brief"` when `topicLabel` exists; `"Back to Brief"` as fallback
- Click: scrolls/navigates back to brief page with preserved brief context

**Share button (authenticated only):**

- Component: existing `<ShareButton>` with `variant="outline"` `size="sm"`
- Generates link to this specific signal with brief context preserved
- Icon-only on mobile, icon + "Share" on desktop (component already handles this)

**Anonymous variant:**

- Back link replaced by `SignalBrief` logo on the left
- Sign Up + Sign In buttons on the right (instead of Share)

### 5.2 Metadata row

**Layout:** `flex items-center gap-1.5 text-sm text-muted-foreground flex-wrap mb-2`

**Content order (left to right):**

1. **Temporal chip**: `"Today"` / `"Yesterday"` / `"Nd ago"` (≤ 7 days) / `"Mon Apr 14"` (≥ 7 days) — computed from `signal.publishedAt`
2. **Reading time**: `"3 min read"` — computed client-side from word count of (significance + fullSummary + whyItMatters + actionItems + outlook) ÷ 200 WPM, rounded up, min 1
3. **Importance badge** (HIGH IMPACT only): `Badge variant="secondary"` with `bg-highlight/10 text-highlight text-xs font-semibold uppercase` containing "High Impact"
4. **Source count + outlet count**: `"5 sources · 3 outlets"` — count only when outlets == sources
5. **Risk pill** (conditional): `⚠ Watch` with `bg-highlight/10 text-highlight text-xs font-medium px-2 py-0.5 rounded-md`. `aria-label={signal.riskReason}`. Hover/focus shows tooltip with reason. Only rendered when `signal.riskFlag === true`.

**Separators:** `·` with `text-muted-foreground/50`

**Wrap behavior:** On mobile (<768px), wraps to 2 rows gracefully.

### 5.3 Title + Significance block

**Title:**

- Typography: `text-2xl font-bold tracking-tight leading-snug` (desktop), `text-xl` (mobile)
- Color: `text-foreground`
- Clamp: NONE — let it wrap fully
- Spacing: `mb-4`

**Significance block:**

- Container: `bg-muted/50 rounded-lg p-4 border border-border/50`
- **Valence left-border** (conditional):
  - `sentimentValence === "risk"`: `border-l-3 border-destructive/40`
  - `sentimentValence === "opportunity"`: `border-l-3 border-status-healthy/40`
  - `sentimentValence === "neutral"` or absent: no left accent
- Typography: `text-base leading-relaxed text-foreground` (larger than `text-sm` elsewhere — this is the BLUF zone)
- No label outside the container; the container itself is the BLUF treatment
- Spacing: `mb-4`

**Content contract (enforced via AI prompt tuning — see `ai-field-quality-spec.md §signal.significance`):**

- 1–3 sentences, 60–360 chars
- MUST be implication, not restatement of title
- MUST name a consequence, threshold, or downstream effect
- Validation: trigram overlap with title < 50%

### 5.4 Action teaser

**Layout:** `flex items-start gap-2 mb-8`

**Structure:**

- Label (left): `text-xs font-semibold uppercase tracking-wider text-highlight` — "ACTION"
- Content: `text-sm text-foreground flex-1` — `signal.actionHint` (1 sentence)
- Anchor link (right, desktop only): `text-xs text-muted-foreground hover:text-foreground` — "Full actions ↓" — links to `#action-section`

**Mobile behavior:** Stacks vertically; anchor link moves below content.

**Conditional rendering:**

- When `signal.actionHint` exists: render teaser
- When `signal.actionHint` is absent AND signal is informational (no actionable content): render nothing (full ACTION section will show "No action required — informational signal")

### 5.5 SITUATION section

**Layout:** Standard section

**Structure:**

- Section label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3` — "SITUATION"
- Bullets: `list-disc pl-5 space-y-3 text-sm leading-relaxed text-foreground`

**Content contract** (see `ai-field-quality-spec.md §signal.fullSummary`):

- 3–4 bullets
- Each bullet adds a distinct fact not inferrable from title or significance
- Cover complementary dimensions (what / who / when / context)

**Graceful-empty state:** Section always renders — if `fullSummary` has <3 bullets, render a `data-testid="situation-insufficient"` warning in dev mode only; production still renders available bullets.

**Spacing:** `mt-8`

### 5.6 IMPACT section (with scope label)

**Layout:** Standard section

**Structure:**

- Section label row: `flex items-center gap-2 mb-3`
  - Primary label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground` — "IMPACT"
  - Scope badge (conditional): `text-xs font-medium text-muted-foreground` — `"· For {personalizationScope}"` — rendered only when `signal.personalizationScope` is present
- Bullets: same treatment as SITUATION
- Each bullet opens with bolded role/function: `**Instructional Design leads:**`, `**K-12 IT directors:**`, etc.

**Content contract** (see `ai-field-quality-spec.md §signal.whyItMatters`):

- 3–4 bullets
- Each bullet attributes impact to a specific role/function
- At least one bullet quantified where evidence supports it

**Spacing:** `mt-8`

### 5.7 ACTION section (always-rendered with graceful empty)

**Layout:** Standard section

**Structure:**

- Anchor ID: `id="action-section"` (target of "Full actions ↓" link from teaser)
- Section label: `text-xs font-semibold uppercase tracking-wider text-highlight mb-3` — "ACTION" (amber per semantic convention)
- Bullets: same treatment; each bullet opens with bolded role prefix

**Content contract** (see `ai-field-quality-spec.md §signal.actionItems`):

- 2–4 bullets
- Each starts with role/team prefix + imperative verb
- Extends actionHint, does not restate

**Graceful-empty state (critical fix):**

When `actionItems` is empty/missing:

```
ACTION

No action required — informational signal.
For questions, use Intelligence Assist below. ↓
```

- Italicized muted-foreground text instead of bullets
- No amber accent (would signal action where there is none)
- Link to Intelligence Assist so reader can dig if desired

**Rationale:** Eliminates silent-missing failure mode. Honest about "no action" instead of hiding the section. See `ai-field-quality-spec.md §signal.actionItems` for structural fix options (move minimal actionItems to B2b, OR synchronous Call C, OR this graceful-empty UI contract).

**Spacing:** `mt-8`

### 5.8 OUTLOOK section

**Layout:** Standard section

**Structure:**

- Section label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3` — "OUTLOOK"
- Bullets: same treatment

**Content contract** (see `ai-field-quality-spec.md §signal.outlook`):

- 1–3 bullets
- Forward-looking signals with time bounds where possible

**Graceful-empty state:**

When `outlook` is empty/missing:

```
OUTLOOK

No forward-looking signals beyond current state.
```

**Spacing:** `mt-8`

**Note on `watchFor` vs OUTLOOK:**

- `signal.watchFor` is a HIGH IMPACT-only 1-line field surfaced in the BRIEF CARD (not this page)
- `signal.outlook` is the detail-page bullet list
- Both fields coexist but are rendered in different surfaces; OUTLOOK should not repeat `watchFor`

### 5.9 SOURCES section

**Layout:** Standard section with header

**Structure:**

- Header row: `flex items-center justify-between mb-3`
  - Label: "SOURCES" (structural label convention)
  - Count: `text-xs text-muted-foreground` — `"Based on {N} sources"` (keep; mild redundancy with metadata row is acceptable here — distinct role: this attributes the analysis, metadata row orients the reader)
- Source blocks: `rounded-md border border-border/60 bg-card p-3 hover:bg-muted/40 transition-colors` (per design-theme.md §5 Source Blocks)

**Source block structure** (unchanged from v2 spec):

- Publisher domain at top: `text-xs text-muted-foreground`
- Title: `text-sm font-medium text-foreground group-hover:underline`
- URL: `text-xs text-muted-foreground`
- External icon on right: `ExternalLink size-4`
- Entire block is an `<a target="_blank" rel="noreferrer">`

**Spacing:** `mt-8`

### 5.10 Intelligence Assist

**Spec largely inherited from v2 with two corrections to match the live issue:**

- **3 prompt buttons as spec required** (current live shows only 2 — fix in impl):
  - Fixed: "What are we missing?" (Instant 1 credit, Deep Research recommended 🔍)
  - Fixed: "Quantify the impact" (Instant 1 credit, Deep Research recommended 🔍)
  - Contextual: "Impact on my industry" (curated briefs) OR AI-selected alternative (custom briefs)
- **Mobile sticky bar implemented** (v2 spec; not currently shipped)

Rest of spec (response blocks, skeleton loading, profile collection inline form, tier upgrade CTA, follow-ups) unchanged from `signal-detail-page-design-v2.md §5 Intelligence Assist`.

### 5.11 Mobile sticky "Ask" bar

- Only on viewports < 768px, authenticated users
- Appears when Intelligence Assist section is NOT in viewport (IntersectionObserver)
- Layout: `fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border px-4 py-3`
- Content: "Ask about this signal" + `ArrowRight size-4`
- Tap: smooth-scroll to Intelligence Assist section
- Touch target: ≥ 44px height
- `role="button"`, `aria-label="Scroll to Intelligence Assist"`

---

## 6. Content Strategy

### What appears where — updated from v2

| Data                               | Brief card (Level 2)                 | Signal detail (Level 4)                  |
| ---------------------------------- | ------------------------------------ | ---------------------------------------- |
| Title                              | Yes                                  | Yes                                      |
| Temporal chip                      | Yes                                  | Yes                                      |
| Source count + outlets             | Yes                                  | Yes                                      |
| Risk pill                          | Yes (when flagged)                   | Yes (when flagged)                       |
| Reading time                       | No                                   | **Yes (NEW)**                            |
| Significance (implication)         | Yes (HIGH IMPACT only, in full card) | Yes (prominent BLUF block)               |
| **Valence border on significance** | Subtle card accent                   | **Full left-border (NEW)**               |
| Action teaser                      | HIGH IMPACT cards                    | **Above-fold teaser (NEW in impl)**      |
| SITUATION bullets                  | No                                   | Yes (3–4 distinct facts)                 |
| IMPACT bullets with scope label    | No                                   | **Yes with `For {scope}` badge (NEW)**   |
| Action items (role-attributed)     | No                                   | **Always-rendered (NEW contract)**       |
| Outlook                            | No                                   | **Always-rendered (NEW contract)**       |
| `watchFor` 1-line                  | HIGH IMPACT card                     | No (detail shows fuller OUTLOOK instead) |
| Sources full list                  | No (count only)                      | Yes                                      |
| Intelligence Assist                | No                                   | Yes                                      |
| Share                              | Brief-level                          | Signal-level                             |

### Risk signal elevation (summary)

- **Valence border** on significance block — scan-zone visual cue
- **Amber "⚠ Watch" pill** in metadata row — when deadline/compliance/contradiction detected
- **Action teaser** above fold — "what to do" within 5-sec scan
- **OUTLOOK section** — future risks/deadlines
- **"What are we missing?" prompt** — contrarian analysis in IA
- No dedicated risk panel — per §Big-Three avoidance, additive chips instead of separate section

### Content quality contracts (upstream — see field quality spec)

Every AI-generated field on this page has a content contract in `docs/technical/ai-field-quality-spec.md` with:

- Intent and target spec
- Validation criteria (pass/fail)
- Current observed failure modes
- Prompt tuning levers
- Bad/Good examples

When UI seems wrong, check whether the field is upholding its contract before changing layout.

---

## 7. Anonymous vs Authenticated Variants

Unchanged from v2 spec. Summary:

| Element             | Authenticated           | Anonymous                                   |
| ------------------- | ----------------------- | ------------------------------------------- |
| Utility row         | Back link + Share       | SignalBrief logo + Sign Up + Sign In        |
| Back link           | "Back to {brief} brief" | Hidden                                      |
| Share button        | Visible                 | Hidden                                      |
| Valence border      | Visible                 | Visible                                     |
| All sections        | Functional              | Visible (100% — show, don't gate)           |
| Intelligence Assist | Functional              | UI visible; prompts trigger sign-up overlay |
| Mobile sticky bar   | Visible (mobile only)   | Hidden                                      |
| Bottom CTA          | Hidden                  | Visible (brief recipe + dual CTA)           |

Shared-link recipients benefit doubly from v3 changes:

- Significance as implication (not restatement) makes the shared signal self-explanatory
- IMPACT scope label clarifies who the analysis is for
- Valence border conveys sentiment without needing to read full text

---

## 8. Mobile Responsive Behavior

Same pattern as v2 with one change: **cross-platform unified interaction model** (matches the brief-page v3 decision). No divergent mobile patterns.

| Element                               | Desktop (≥768px)                     | Mobile (<768px)                               |
| ------------------------------------- | ------------------------------------ | --------------------------------------------- |
| Page container                        | `max-w-3xl mx-auto px-4 py-8`        | `px-4 py-6` full width                        |
| Utility row                           | Single row, back left / share right  | Wraps if needed                               |
| Metadata row                          | Single line, flex-wrap               | Wraps to 2 lines                              |
| Title                                 | `text-2xl`                           | `text-xl`                                     |
| Significance block                    | `p-4`                                | `p-3`                                         |
| Action teaser                         | Single row: label + content + anchor | Stacks: label above content; anchor below     |
| SITUATION / IMPACT / ACTION / OUTLOOK | Standard bulleted sections           | Same (text-sm readability preserved)          |
| Section gaps                          | `mt-8`                               | `mt-6` (slightly tighter)                     |
| SOURCES                               | Source blocks full width             | Same                                          |
| Intelligence Assist prompts           | Flex-wrap horizontal                 | Stacked vertical `w-full`                     |
| Response blocks                       | `p-5`                                | `p-4`                                         |
| Mobile sticky bar                     | Not shown                            | Shown (authenticated, when IA below viewport) |

**Touch targets:** All interactive elements ≥ 44px height on mobile (WCAG 2.5.5).

---

## 9. Implementation Dependencies

### Schema / data additions

| Field                                     | Owner stage                       | Required for UI                | Priority                  |
| ----------------------------------------- | --------------------------------- | ------------------------------ | ------------------------- |
| `signal.publishedAt` (populated reliably) | A (ingestion)                     | Temporal chip                  | **P0**                    |
| `signal.sourceOutlets`                    | A (derivation)                    | Outlet count in metadata       | **P0**                    |
| `signal.sentimentValence`                 | B2b (NEW classifier)              | Valence border on significance | **P1** (ship behind flag) |
| `signal.riskFlag` + `riskReason`          | B2b (NEW classifier)              | "⚠ Watch" pill in metadata     | **P1** (ship behind flag) |
| `signal.personalizationScope`             | B2b (NEW field)                   | `IMPACT · For {scope}` label   | **P1**                    |
| `brief.topicLabel`                        | B2b (NEW field)                   | Back-link text                 | **P2**                    |
| `signal.watchFor`                         | B2b (NEW field, HIGH IMPACT only) | Brief-card row (not this page) | **P2**                    |

### Prompt-level changes (see `ai-field-quality-spec.md`)

**P0 (ship before v3):**

- Anti-restatement rule in `significance` prompt
- Distinctness rule in `fullSummary` prompt
- Role-attribution rule in `whyItMatters` + `actionItems` prompts
- Graceful-empty handling for `actionItems` / `outlook`

**P1 (ship with v3 or shortly after):**

- `sentimentValence` classifier in B2b prompt
- `riskFlag` / `riskReason` classifier in B2b prompt
- `personalizationScope` field emission in B2b prompt

**P2 (later):**

- `topicLabel` generation in B2b
- `watchFor` generation in B2b for HIGH IMPACT signals

### Structural decision for ACTION reliability

Per `ai-field-quality-spec.md §signal.actionItems`, three options to fix silent-missing:

- **Option A (recommended):** Move minimal `actionItems` list to B2b; let Call C enrich with role attribution
- **Option B:** Keep Call C async; use graceful-empty UI ("No action required — informational signal")
- **Option C:** Make Call C synchronous with B2

**v3 recommendation:** Option A + Option B as defense-in-depth. B2 always emits ≥2 actionItems or marks the signal as informational (setting `requiresAction: false`). Call C enriches when available. UI always renders the ACTION section with either items or graceful-empty state.

### Components to modify

| Component                                           | Change                                                                                                                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/app/(app)/signal/[id]/SignalDetailContent.tsx` | Always-render ACTION + OUTLOOK with graceful-empty; add valence border; add action teaser; move Share to utility row; add temporal chip + reading time |
| `src/components/signal/TitleMetadata.tsx`           | Add temporal chip, reading time, risk pill, source outlets                                                                                             |
| `src/components/signal/SignificanceBlock.tsx`       | Add valence left-border prop (driven by `sentimentValence`)                                                                                            |
| `src/components/signal/BackNavigation.tsx`          | Use `brief.topicLabel` when available                                                                                                                  |
| `src/components/signal/SectionLabel.tsx`            | Accept optional scope badge (for IMPACT)                                                                                                               |
| NEW: `src/components/signal/ActionTeaser.tsx`       | Above-fold teaser row                                                                                                                                  |
| NEW: `src/components/signal/MobileStickyIAbar.tsx`  | Sticky mobile bar with IntersectionObserver                                                                                                            |
| NEW: `src/components/signal/GracefulEmpty.tsx`      | Reusable empty-state component for ACTION/OUTLOOK                                                                                                      |

---

## 10. Verification Checklist

### Structural

1. **Utility row**
   - [ ] Back link reads "Back to {brief.topicLabel} brief" when topicLabel present; "Back to Brief" fallback
   - [ ] Share button sits in utility row, right-aligned (not on separate row below metadata)
   - [ ] Anonymous variant shows SignalBrief logo + Sign Up/Sign In

2. **Metadata row**
   - [ ] Temporal chip renders (Today/Yesterday/Nd ago/Mon DD)
   - [ ] Reading time renders (`N min read`, min 1)
   - [ ] HIGH IMPACT badge renders amber when importance = high
   - [ ] Source count + outlet count (when outlets < sources)
   - [ ] Risk pill renders when `signal.riskFlag === true`
   - [ ] Pills wrap gracefully on mobile

3. **Title + significance**
   - [ ] Title renders at `text-2xl` desktop / `text-xl` mobile, no clamp
   - [ ] Significance block renders with `bg-muted/50 border rounded-lg p-4`
   - [ ] Valence border renders red/green/none per `sentimentValence`

4. **Action teaser**
   - [ ] Renders below significance when `actionHint` present
   - [ ] Label "ACTION" in amber; content as single line
   - [ ] "Full actions ↓" link scrolls to `#action-section`
   - [ ] Hidden when `actionHint` absent (section still renders with graceful-empty)

5. **SITUATION / IMPACT / ACTION / OUTLOOK**
   - [ ] All four sections always render (no silent-missing)
   - [ ] IMPACT shows `· For {personalizationScope}` badge when present
   - [ ] ACTION renders "No action required — informational signal" when empty
   - [ ] OUTLOOK renders "No forward-looking signals beyond current state" when empty
   - [ ] Each bullet in ACTION / IMPACT starts with bolded role/function prefix

6. **SOURCES + Intelligence Assist**
   - [ ] SOURCES renders clickable blocks per design-theme.md spec
   - [ ] Intelligence Assist shows 3 prompt buttons (2 fixed + 1 contextual)
   - [ ] Mobile sticky "Ask" bar renders when IA below viewport (authenticated, mobile only)

### Content quality (cross-ref field quality spec)

7. **Significance**
   - [ ] < 50% trigram overlap with title (schema refinement passes)
   - [ ] Names a consequence, threshold, or downstream effect
   - [ ] 1–3 sentences, 60–360 chars

8. **SITUATION bullets**
   - [ ] Each bullet distinct from title and from other bullets (> 0.5 Jaccard flag = regen)
   - [ ] Each has concrete fact (date, number, quote, named mechanism)

9. **IMPACT bullets**
   - [ ] Each names a role/function/segment audience
   - [ ] At least one quantified where evidence supports
   - [ ] `personalizationScope` emitted when personalization applied

10. **ACTION bullets**
    - [ ] Each starts with role prefix (Legal:, CTO:, etc.)
    - [ ] Imperative verb in position 2
    - [ ] No hedging (Consider, Think about, Review the possibility)

11. **Metadata reliability**
    - [ ] `publishedAt` never null (fallback chain works)
    - [ ] `sourceOutlets` always populated

### Visual / Responsive

12. **Typography / spacing**
    - [ ] All section labels at `text-xs font-semibold uppercase tracking-wider`
    - [ ] Section gaps `mt-8` desktop, `mt-6` mobile
    - [ ] Bullets at `text-sm leading-relaxed`

13. **Semantic colors**
    - [ ] Amber reserved for HIGH IMPACT + ACTION label + risk pill + valence (opportunity also uses status-healthy green)
    - [ ] No red except valence-risk border and existing destructive semantics

14. **Mobile**
    - [ ] All interactive elements ≥ 44px touch target
    - [ ] Metadata row wraps gracefully
    - [ ] Sticky IA bar implements IntersectionObserver
    - [ ] Same interaction model as desktop

### Accessibility

15. **Contrast / focus**
    - [ ] All text meets WCAG AA 4.5:1
    - [ ] Focus-visible rings on all interactive elements
    - [ ] Risk pill has `aria-label={riskReason}`
    - [ ] Valence border has no semantic meaning required (color is ADDITIVE to text content)

16. **Keyboard / screen reader**
    - [ ] "Ask something specific" is `<button>` (v2 accessibility fix)
    - [ ] Response collapse uses `aria-expanded`/`aria-controls`
    - [ ] Anonymous sign-up overlay uses focus trap / inert

### Anonymous

17. **Show-don't-gate**
    - [ ] All signal content visible to anonymous users
    - [ ] IA prompt clicks trigger sign-up overlay with `returnUrl`
    - [ ] Bottom CTA block after all content
    - [ ] Back link hidden

---

## Appendix: Why v3 and not v2-revision

The existing `signal-detail-page-design-v2.md` is a solid spec that was partially implemented. v3 is distinct because:

1. **v3 identifies AI-content quality as the binding constraint**, not layout. The companion `ai-field-quality-spec.md` is load-bearing for v3's success.
2. **v3 adds `personalizationScope` labeling** — a concept absent from v2.
3. **v3 makes ACTION + OUTLOOK always-rendered** — v2 allowed silent-missing.
4. **v3 inherits the brief-page v2 pattern** of inline risk chips (valence border + "⚠ Watch" pill), where v2 specified valence but didn't define how to use it at brief-card level.

v2 remains valid as a reference for Intelligence Assist internals (response blocks, skeleton loading, profile collection, tier upgrade) — unchanged in v3.

---

## Research Sources

v2 citations retained. New sources for v3:

- [AI Field Quality Spec](../technical/ai-field-quality-spec.md) — companion prompt-tuning reference for every field on this page
- [Brief Page Design v2](./brief-page-design-v2.md) — upstream redesign that drives brief-card parity (shared risk chips, temporal chips, source diversity)
- [NN/g Information Scent](https://www.nngroup.com/articles/information-scent/)
- [McKinsey Pyramid Principle (Minto 1987/2010)](<https://en.wikipedia.org/wiki/Pyramid_Principle_(Barbara_Minto)>)
- [Baymard Institute B2B Interface Standards (2023)](https://baymard.com/)
- [HBR "How to Brief Executives" (2019)](https://hbr.org/)
- [Bloomberg Terminal alert design](https://www.bloomberg.com/company/stories/how-bloomberg-terminal-ux-designers-conceal-complexity/)
- Core design philosophy, design theme, shared UX reference (all unchanged)
