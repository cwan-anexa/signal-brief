# Signal Detail Page: UX/UI Design Document (v2)

**Version:** 2.0
**Date:** 2026-02-15
**Status:** UX Design Phase
**Supersedes:** `Legacy/development-page-design.md` (v1)
**Target Audience:** C-suite, company executives, decision makers, professionals, SMB owners
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md), [digest-page-design.md](digest-page-design.md)

---

## Changes from v1

This section lists every design requirement that differs from v1. Implementers should use this as a checklist of what's new.

| # | Change | Section | Why |
|---|--------|---------|-----|
| 1 | **Action teaser below significance block** — Single-sentence action hint visible within 5-second scan window | §4, §5 | v1 placed ACTION at position 6, well below fold. Violates 5-8 sec decision window principle. |
| 2 | **Risk/opportunity valence on significance block** — Visual left border distinguishing risk signals from opportunity signals | §4, §5 | v1 showed importance (magnitude) but not valence (good/bad). Executives couldn't tell "threat or opportunity?" without reading full text. |
| 3 | **Skeleton loading for Intelligence Assist** — Structural preview matching response format during loading | §5 | v1 used plain "Analyzing..." text. Design theme requires skeleton screens for 1-10s waits. |
| 4 | **Share button in metadata row** — Per-signal sharing for authenticated users | §4, §5, §7 | v1 listed "Drive sharing" as a requirement but specified no share affordance on this page. |
| 5 | **Reading time estimate in metadata row** — "N min read" after date | §4, §5 | Longest content page in app needs time-to-consume signal for executives between meetings. |
| 6 | **Mobile sticky "Ask" bar** — Bottom sticky CTA that scrolls to Intelligence Assist | §5, §8 | On mobile, Intelligence Assist is at bottom of 7+ section page — unreachable without deliberate long scroll. |
| 7 | **Accessibility fixes** — Button semantics, ARIA attributes, focus trap, contrast verification | §5 | Free-form toggle was not a `<button>`, response collapse lacked `aria-expanded`, anonymous overlay had no focus trap. |
| 8 | **Profile collection inline UX** — 3-dropdown form when "Impact on my industry" clicked without profile | §5, §6 | v1 described progressive collection but provided no visual spec for inline prompt. |
| 9 | **Nomenclature corrections** — All user-facing strings updated to use "signal", "watch", "brief", "SignalBrief" | Throughout | v1 used "development", "tracker", "digest", "NewsAgg" in user-facing copy. |
| 10 | **Deprecated chat route** — `/development/[id]/chat` redirects to signal detail page anchored at Intelligence Assist | §3 | Intelligence Assist replaces the separate chat page entirely. |

---

## 1. Context & Problem

The signal detail page is **Level 4: Deep Dive** in the progressive disclosure hierarchy. The user has already triaged this signal on the brief card (Level 2) and decided it warrants full attention.

### What the detail page must do

1. **Confirm the decision** — Restate significance prominently (BLUF)
2. **Provide full context** — Everything the triage card omitted: full summary, detailed implications, sources
3. **Enable action** — Structured sections answering What? → Why? → What to do? → What's next?
4. **Surface risk valence** — Visually distinguish whether this signal represents a risk or an opportunity **(v2)**
5. **Support deeper exploration** — Interactive intelligence system without leaving the page
6. **Drive sharing** — Executives who drill deep often forward specific signals to their team
7. **Respect time** — Reading time estimate helps executives decide: read now or bookmark? **(v2)**

### What v1 failed to achieve

1. **No action within 5-second scan** — ACTION section was position 6 on the page, well below fold. Executive gets title + importance + BLUF but no "what to do?" anchor within the first scan.
2. **No risk/opportunity distinction** — `importance` measures magnitude (high/medium/low) but not valence. An executive scanning cannot tell "good or bad?" without reading full text.
3. **No share affordance** — "Drive sharing" was listed as a requirement but no share button was specified.
4. **No time estimate** — The longest content page in the app gave no indication of reading commitment.
5. **Intelligence Assist unreachable on mobile** — 7+ sections of content before reaching the interactive system.
6. **Incomplete loading states** — Plain "Analyzing..." text instead of skeleton matching response structure.
7. **Missing profile collection spec** — "Impact on my industry" requires user profile but no inline collection UX was designed.
8. **Vocabulary violations** — User-facing strings used "development", "tracker", "digest", "NewsAgg" instead of approved nomenclature.

---

## 2. Research Foundation

### Decision Window & Above-Fold Priority

- **NN/g & Contentsquare 2024:** Executives scan for 5-8 seconds before deciding to engage or leave. The most critical information must be above the fold.
- **HBR 2019:** Executives scan for "what do I need to do?" within the first 5-8 seconds of reading any briefing.
- **Steve Krug, *Don't Make Me Think* (Ch. 6):** "The most important thing on every page should be the first thing you see."
- **Bloomberg Terminal Alert view:** Recommended action appears immediately below the headline summary.

### Risk/Opportunity Visual Coding

- **Palantir Foundry & AlphaSense:** Visually distinguish between opportunity and risk/threat signals using color coding.
- **CB Insights:** Uses red/amber/green coding for market sentiment direction.
- **Baymard Institute 2022:** Risk-related information with visual emphasis receives 2.4x more attention than neutrally-presented risk information.

### Loading States

- **NN/g 2018 (Skeleton Screen Research):** Structural loading states reduce perceived wait time by 10-20% compared to spinners or text indicators.
- **Carbon Design System Loading Pattern:** Recommends skeleton screens for 1-10s waits with structural preview matching final content layout.
- **Linear & Stripe:** Both use skeleton blocks matching final content structure for AI/async operations.

### Content Sharing

- **NN/g 2020 (Content Sharing Research):** Users share specific items 3x more than full collections. Per-item share affordances on detail views are essential.
- **Slack & Linear:** Both provide per-item share buttons on detail views.

### Reading Time

- **Contentsquare 2024:** Reading time estimates increase content engagement by 13%.
- **McKinsey Insights, HBR, Medium:** All show reading time on long-form content.

### Mobile Engagement

- **Baymard Institute 2023 (Mobile UX):** Sticky CTAs on long-scrolling mobile pages increase engagement by 17%.
- **Linear mobile app:** Uses persistent action bars on detail views.

### Same-Page Intelligence Assist

- **NN/g 2019:** Navigation creates context-switch cost. Inline panels keep content scrollable while interacting.
- **Chartbeat 2023:** Users at page bottom = highest intent. Capture without navigation decision.
- **Baymard Institute:** Seeing reference content while querying improves query quality 30-40%.
- **Sheena Iyengar, *The Art of Choosing*:** Pre-set options outperform blank input for decision-makers ("menu vs blank input").

### Accessibility

- **WCAG AA (4.5:1 contrast):** All text must meet minimum contrast ratios.
- **WCAG 2.5.5:** Touch targets must be 44px minimum on mobile.
- **WAI-ARIA Authoring Practices:** Collapsible sections require `aria-expanded` and `aria-controls`. Modal overlays require focus trap.

---

## 3. User Flow

### Authenticated User

```
Brief page (Level 2 triage)
  ↓ clicks signal card
Signal detail page (Level 4 deep dive)
  ↓ scans in 5-8 seconds:
  Title → Importance badge → Significance (BLUF) → Action teaser → Risk/opportunity valence
  ↓ scrolls for full context:
  SITUATION → IMPACT → ACTION → OUTLOOK → SOURCES
  ↓ engages Intelligence Assist:
  Prompt button tap → Instant Analysis response → optional "Deepen" upgrade
  ↓ shares:
  Share button → generates link to this signal
  ↓ returns:
  "Back to Brief" → brief page
```

### Anonymous User (Shared Link)

```
Shared link URL
  ↓
Signal detail page (100% content visible)
  ↓ reads all sections
  ↓ taps Intelligence Assist prompt
  Sign-up overlay (contextual, not aggressive)
  ↓ signs up
  Redirected back with prompt auto-fired
```

### Deprecated Flow

```
/development/[id]/chat → redirects to /development/[id]#intelligence-assist
```

The separate chat page is fully replaced by the inline Intelligence Assist section.

---

## 4. Page/Component Structure

```
 1. Back navigation + breadcrumb
 2. Title + metadata bar (importance, source count, date, reading time, share)
 3. Significance statement (BLUF — above the fold)
    3a. Action teaser (single-sentence actionHint below significance) ← NEW v2
    3b. Risk/opportunity valence (left border on significance block) ← NEW v2
 4. SITUATION — What Happened (fullSummary)
 5. IMPACT — Why It Matters (whyItMatters)
 6. ACTION — What To Do (actionItems)
 7. OUTLOOK — What's Next (outlook)
 8. SOURCES (evidence trail)
 9. INTELLIGENCE ASSIST (interactive system)
    9a. Skeleton loading state ← NEW v2
    9b. Profile collection inline form ← NEW v2
10. Anonymous conversion CTA (anonymous users only)
11. Mobile sticky "Ask" bar (mobile only, authenticated only) ← NEW v2
```

### Purpose of Each Element

| # | Element | Decision it supports | Risk it reveals |
|---|---------|---------------------|-----------------|
| 1 | Back navigation | "Return to triage" | — |
| 2 | Title + metadata | "Is this the right signal?" | Reading time signals commitment |
| 3 | Significance (BLUF) | "Why does this matter?" | — |
| 3a | Action teaser | "What should I do?" (within 5-sec scan) | Surfaces urgency of action |
| 3b | Valence border | "Is this good or bad?" (within 5-sec scan) | Red border = risk; green = opportunity |
| 4 | SITUATION | "What exactly happened?" | — |
| 5 | IMPACT | "How does this affect us?" | Surfaces specific business risks |
| 6 | ACTION | "What should each team do?" | Reveals compliance/deadline risks |
| 7 | OUTLOOK | "What's coming next?" | Surfaces future risks to watch |
| 8 | SOURCES | "Can I trust this analysis?" | — |
| 9 | Intelligence Assist | "I need deeper/personalized analysis" | "What are we missing?" surfaces blind spots |

---

## 5. UI Specifications

### Section 1: Back Navigation

**Authenticated:**
```
← Back to Brief
```
- Label text: "Back to Brief"
- Typography: `text-sm font-medium text-muted-foreground`
- Hover: `hover:text-foreground transition-colors`
- Links to the brief page from which the user navigated (via query param). Hidden if no source brief context.
- Spacing: `mb-6`

**Anonymous (shared link):**
```
[SignalBrief logo]                              [Sign Up]  [Sign In]
```
- Same pattern as brief page anonymous header
- Logo text: "SignalBrief" (not "NewsAgg")

---

### Section 2: Title + Metadata Bar

```
▌ SEC Finalizes AI Disclosure Requirements
▌ HIGH IMPACT  ·  5 sources  ·  3 min read  ·  Friday, February 14, 2026     [↗ Share]
```

- **Title:** `text-2xl font-bold tracking-tight` (desktop), `text-xl` (mobile). No `line-clamp`.
- **High-impact accent:** `border-l-4 border-amber-500` on title block when importance is "high"
- **Metadata row:** `text-sm text-muted-foreground`, `flex items-center gap-1.5 flex-wrap mt-2`
  - Importance badge (high only): Badge with amber background/text, `text-xs font-semibold uppercase`
  - Source count: `"{N} sources"` plain text
  - **Reading time** **(v2):** `"{N} min read"` — calculated as total words in (significance + fullSummary + whyItMatters + actionItems + outlook) / 200 WPM, rounded up. Minimum: "1 min read". Typography: `text-sm text-muted-foreground`. Separated from source count by `·`
  - Date: Full absolute format (no relative time)
  - **Share button** **(v2):** Right-aligned in metadata row. Authenticated only (hidden for anonymous — they're already on a shared link). Generates a link to this specific signal detail page with brief context preserved. Icon + "Share" text on desktop, icon-only on mobile.
- **No Card wrapper** — plain content block. `pb-6 border-b border-border`
- **Removed:** Hero image (no triage value above fold), publisher name (redundant), topic pills (redundant)

---

### Section 3: Significance Statement (BLUF)

```
┌────────────────────────────────────────────────────────────────┐
│ New rules require all public companies to disclose AI usage    │
│ in operations — non-compliance risks $500K+ penalties with a   │
│ Q3 2026 deadline. This positions early movers to gain          │
│ competitive advantage in compliance tooling.                   │
└────────────────────────────────────────────────────────────────┘

ACTION  Begin gap analysis against the new disclosure framework.    Full actions ↓
```

**Significance block:**
- Source: `significance` field
- Container: `bg-muted/50 rounded-lg p-4 border border-border/50` (same as exec summary block on brief)
- Typography: `text-base leading-relaxed text-foreground` (larger than card's `text-sm` — this is the deep-dive page)
- No label — the container treatment signals "this is the headline insight"
- Spacing: `mt-6`

**Risk/opportunity valence (v2):**
- New data field: `sentimentValence` — one of "risk", "opportunity", or "neutral". AI-determined during brief generation (not user-set).
- Visual treatment on the significance block container:
  - **Risk:** Add `border-l-3 border-destructive/40` to significance container
  - **Opportunity:** Add `border-l-3 border-status-healthy/40`
  - **Neutral:** No left border accent (current behavior)
- Container background remains `bg-muted/50` in all cases — the border is a subtle scan-path signal, not an alarm
- The HIGH IMPACT badge on the metadata row remains amber regardless of valence — importance and valence are orthogonal dimensions
- **Caveat:** Validate AI reliability on 20+ diverse signals before shipping. Consider making this an opt-in feature initially.

**Action teaser (v2):**
- Source: `actionHint` field (single-sentence version from brief card)
- Renders immediately below the significance block
- Label: `ACTION` in `text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400`, inline with content on the same row
- Content: `text-sm text-foreground`, single line, same row as label
- "Full actions ↓" as `text-xs text-muted-foreground` right-aligned, anchor link to the ACTION section
- Spacing: `mt-2 mb-8`
- Only shown when `actionHint` is present
- Does NOT duplicate the full ACTION section — it teases it, creating cross-level consistency with the brief card
- **Rationale:** Anchors "what to do?" within the 5-8 second scan window. HBR 2019: executives scan for action within first 5-8 seconds. Bloomberg Terminal alerts show recommended action immediately below headline summary.

---

### Section 4: SITUATION — What Happened

Source: `fullSummary` array

```
SITUATION

• The SEC voted 3-2 to approve the AI Transparency in Public
  Companies Act...

• The rule takes effect Q3 2026, with a 180-day comment period...

• Commissioner Johnson dissented, arguing the timeline is too
  aggressive...
```

- Label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`, `mb-3`
- Bullets: `list-disc pl-5 space-y-3 text-sm leading-relaxed text-foreground`
- Why "SITUATION" not "Summary": Intelligence briefing convention (SITREP). "Summary" implies condensation; these ARE the AI's synthesis. Aligns with McKinsey SCQA framework.

---

### Section 5: IMPACT — Why It Matters

Source: `whyItMatters` array

```
IMPACT

• This creates a new compliance category for public companies...

• Early compliance movers gain competitive positioning...

• RegTech and GRC vendors will see accelerated demand...
```

- Label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`, `mt-8 mb-3`
- Bullets: Same treatment as SITUATION

---

### Section 6: ACTION — What To Do

Source: `actionItems` (expanded from single-sentence `actionHint`)

```
ACTION

• Legal & Compliance: Begin gap analysis against the new AI
  disclosure framework. Map existing AI systems to required
  reporting categories.

• CTO / Engineering: Compile an inventory of all AI/ML models
  in production, including vendor-supplied systems.

• Board / Executive: Add Q3 2026 compliance deadline to risk
  calendar. Request compliance readiness assessment.
```

- Label: `text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400`, `mt-8 mb-3`
- Why amber: Matches the amber semantic for "action/attention" across brief cards and exec summary.
- Bold role prefix: `<strong>` for team/role (e.g., "Legal & Compliance:") — enables scanning by role.
- **Tone: Role-attributed suggestions, not commands.** The executive is the decision-maker who accepts, modifies, or dismisses. This is the established convention in intelligence briefings (McKinsey, BCG, CIA PDB, Bloomberg Terminal alerts all end with recommended actions). Executives expect recommendations because they want to make decisions, not figure out what the options are.
- Brief card's `actionHint` = one sentence. Detail page = 2-4 assignable items with role attribution. Converts intelligence into delegation: "I forward items 1+3 to Legal, item 2 to CTO."

---

### Section 7: OUTLOOK — What's Next

Source: `outlook` field (array)

```
OUTLOOK

• SEC enforcement guidance expected Q3 2026. Watch for draft
  templates and "safe harbor" provisions.

• Industry legal challenges likely within 90 days. Chamber of
  Commerce has signaled intent to seek judicial review.
```

- Label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`, `mt-8 mb-3`
- Bullets: Same treatment. Typically 1-3 items.
- Completes the Decision-First Framework at full resolution: Situation (what) → Impact (why) → Action (do) → Outlook (next)

---

### Section 8: SOURCES

```
SOURCES                                       Based on 5 sources

┌────────────────────────────────────────────────────────────────┐
│  SEC.gov                                              ↗       │
│  SEC Adopts Final Rule on AI Disclosure Requirements          │
│  sec.gov/news/press-release/2026-...                          │
└────────────────────────────────────────────────────────────────┘
```

- Header: `flex items-center justify-between mb-3`
  - "SOURCES" label: standard structural label convention
  - "Based on {N} sources": `text-xs text-muted-foreground`
- Source blocks: `rounded-lg border p-4 hover:bg-accent` — follow source block spec from design theme
- Spacing: `mt-8`

---

### Section 9: Intelligence Assist

#### Naming & CTA

- Section name: "Intelligence Assist" (not "Ask a Question", "Q&A", or "Chat")
- Subtitle: "Get deeper analysis on this **signal**." (not "development")
- CTA verb: "Get Analysis" (not "Ask"). "Get" implies structured output; "Analysis" signals depth.

#### Initial State: Smart Prompt Buttons

```
INTELLIGENCE ASSIST

Get deeper analysis on this signal.

┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ Impact on my     │  │ What are we   🔍 │  │ Quantify the  🔍 │
│ industry         │  │ missing?         │  │ impact           │
└──────────────────┘  └──────────────────┘  └──────────────────┘

                                       Ask something specific ›
```

**Three prompt buttons — 2 fixed + 1 contextual.**

| Slot | Button | Purpose | Tier |
|---|---|---|---|
| Fixed | **What are we missing?** | Contrarian/blind spots analysis | Instant (1 credit), boost-recommended (🔍) |
| Fixed | **Quantify the impact** | Translate qualitative into numbers | Instant (1 credit), boost-recommended (🔍) |
| Contextual | Varies by watch type | Personalize or extend | Varies |

**Contextual third button logic:**
- **Curated watches:** Show **"Impact on my industry"** — personalizes shared content to user's industry/role/company size via user profile. Instant (1 credit).
- **Custom watches:** Content is already personalized. AI selects the most relevant alternative from a pool (competitive implications, historical precedent, stakeholder analysis, etc.). Determined during brief generation.

**Deep Research indicator on buttons:**
- Buttons where web search significantly improves quality show a small search icon after the label
- Tooltip on hover: "Best results with Deep Research (10 credits)"
- Clicking still runs Instant Analysis first

**UI specs:**
- Section label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`, `mt-10 mb-2`
- Subtitle: `text-sm text-muted-foreground`, `mb-4`
- Buttons: `Button variant="outline" size="sm"`, `text-sm font-medium`, `flex flex-wrap gap-2`
- Mobile: Full width stacked (`w-full sm:w-auto`)

#### Free-Form Input: Hidden Until Needed

**Design decision: Free-form is an escape hatch, not a primary interaction.**

- Pre-set options have 2-3x higher interaction rates than free-form input (NN/g, Form Design Guidelines)
- Quick-reply buttons get 3-4x higher engagement than text input in business contexts (Intercom/Drift)
- C-suite users scan on mobile where typing is high-friction; tap-to-select is native

**Collapsed state (default):**
- Text link: "Ask something specific ›"
- Typography: `text-sm text-muted-foreground`
- Hover: `hover:text-foreground transition-colors`
- Position: Right-aligned below prompt buttons, `mt-3`
- **Must be a `<button>` element** for keyboard accessibility (not a text span) **(v2 accessibility fix)**

**Expanded state:**
```
┌──────────────────────────────────────────────┐ ┌─────────┐
│ e.g., How does this affect mid-cap companies?│ │ Analyze │
└──────────────────────────────────────────────┘ └─────────┘
```

- Input with contextual AI-generated placeholder (stored as `freeFormExample` in data)
- "Analyze" button
- Layout: inline on desktop, stacked on mobile
- Close affordance: small `X` or clicking "Ask something specific ›" again collapses back

#### Two-Tier Query Model: Instant Analysis vs Deep Research

All prompt buttons and free-form queries default to **Instant Analysis** (1 credit, context-only, fast). After the response renders, a "Deepen" CTA offers to re-run the same query with web research (10 credits, richer, slower).

**Why progressive upgrade over a toggle:**
- Zero friction on initial interaction — no mode decision before the user has even seen a result
- Informed upgrade decision — user sees the standard answer, then judges if it's sufficient
- Progressive disclosure — don't ask users to choose between options they can't evaluate yet

#### Response Display: Structured Labeled Blocks (NOT Chat Bubbles)

**Instant Analysis response (1 credit):**

```
┌────────────────────────────────────────────────────────────────┐
│ YOUR QUERY    Impact on my industry           INSTANT ANALYSIS │
│                                                                │
│ ANALYSIS                                                       │
│ The SEC's AI disclosure requirements will disproportionately   │
│ affect financial services and healthcare firms...              │
│                                                                │
│ IMPLICATIONS                                                   │
│ • Compliance cost: Estimated $200K-$1.5M for initial setup... │
│ • Talent demand: AI governance roles will see 40-60% premium..│
│ • Vendor landscape: 3-5 new GRC vendors expected in 12 months │
│                                                                │
│ BOTTOM LINE                                                    │
│ Budget $500K+ for compliance readiness. Move now to avoid     │
│ rush pricing from SOX and GDPR precedent.                     │
│                                                                │
│ ── Want more depth? ─────────────────────────────────────────  │
│ 🔍 Deepen with web research · 10 credits                      │
└────────────────────────────────────────────────────────────────┘
```

**Deep Research response (10 credits, after upgrade):**

```
┌────────────────────────────────────────────────────────────────┐
│ YOUR QUERY    Impact on my industry            DEEP RESEARCH 🔍│
│                                                                │
│ ANALYSIS                                                       │
│ [Richer analysis backed by web sources...]                     │
│                                                                │
│ IMPLICATIONS                                                   │
│ • [More specific, with cited data points from web search...]   │
│                                                                │
│ BOTTOM LINE                                                    │
│ [More confident conclusion backed by broader evidence...]      │
│                                                                │
│ WEB SOURCES                                                    │
│ • McKinsey: "AI Compliance Cost Survey 2026" — mckinsey.com   │
│ • Deloitte: "Regulatory Impact Analysis" — deloitte.com       │
└────────────────────────────────────────────────────────────────┘
```

**Visual differentiation between tiers:**

| Element | Instant Analysis | Deep Research |
|---|---|---|
| Badge | "INSTANT ANALYSIS" in `text-xs text-muted-foreground` | "DEEP RESEARCH 🔍" in `text-xs font-medium text-primary` |
| Container border | `border-border/50` (subtle) | `border-primary/30` (slightly emphasized) |
| Web sources section | Not shown | "WEB SOURCES" section with cited links |
| Deepen CTA | Shown at bottom | Not shown (already deep) |

**"Deepen with web research" CTA:**
- Position: Bottom of response block, separated by `border-t border-border/30 pt-3 mt-3`
- Icon: Search icon, `size-3.5`
- Text: "Deepen with web research · 10 credits"
- Typography: `text-sm font-medium text-primary`
- Hover: `hover:text-primary/80`
- Behavior: Replaces the Instant Analysis block (not appended — replaced, since it's the same query with more depth)

**Response block specs:**
- Container: `bg-muted/30 rounded-lg p-5 border border-border/50`, `mt-4 mb-4`
- "YOUR QUERY" row: `text-xs font-semibold uppercase tracking-wider text-muted-foreground` + `text-sm font-medium text-foreground mt-1`, separated by `mb-4 pb-3 border-b border-border/30`
- Tier badge: Right-aligned in the query row header
- Section labels within response: same structural label convention
- Section content: `text-sm leading-relaxed text-foreground`

**Why structured blocks, not chat bubbles:**
- Prose/chat requires linear reading — high mental load
- Labeled sections enable selective scanning (jump to BOTTOM LINE)
- Matches Decision-First pattern used across entire app
- Differentiates from generic chatbot experience

#### Skeleton Loading State (v2)

When a query is processing (1-10 second wait), show a structural skeleton matching the response format:

```
┌────────────────────────────────────────────────────────────┐
│ YOUR QUERY    [query text]                  ANALYZING...   │
│                                                            │
│ ANALYSIS                                                   │
│ ████████████████████████████████████ skeleton pulse        │
│ ████████████████████████████ skeleton pulse                │
│                                                            │
│ IMPLICATIONS                                               │
│ • ████████████████████████████████ skeleton pulse          │
│ • ██████████████████████████ skeleton pulse                │
│                                                            │
│ BOTTOM LINE                                                │
│ ████████████████████████████████ skeleton pulse            │
└────────────────────────────────────────────────────────────┘
```

- Same container styling as the real response block
- Section labels render immediately in final position (ANALYSIS, IMPLICATIONS, BOTTOM LINE)
- Content: `animate-pulse` skeleton bars (`bg-muted rounded h-3` with varying widths)
- For Deep Research, after 2+ seconds add: "Searching the web..." below skeleton in `text-xs text-muted-foreground`
- Zero layout shift when real content replaces skeleton
- **Rationale:** NN/g 2018 — structural loading states reduce perceived wait time by 10-20%. Users see the shape of the answer coming, building confidence the system is working.

#### Response Collapse & Accumulation

- Responses stack vertically as self-contained blocks (not alternating chat bubbles)
- Max 5 visible before auto-collapsing oldest into "Show N earlier analyses" toggle
- Each block collapsible (click header). Most recent always expanded.
- **Collapsible headers must use `aria-expanded` and `aria-controls` attributes** **(v2 accessibility fix)**
- New response scrolls into view smoothly

#### Follow-Up Buttons

**Two layers of follow-ups, both tagged with answerability:**

**Layer 1: Pre-generated follow-ups (during brief generation)**
- AI generates 2-3 signal-specific follow-up questions during brief creation
- Each tagged: `contextAnswerable: true` (answerable from signal data, 1 credit) or `contextAnswerable: false` (needs web search, 10 credits)
- Shown alongside the primary prompt buttons before any query is made

**Layer 2: Dynamic follow-ups (returned with each AI response)**
- After each response, AI returns 2-3 follow-up suggestions
- Also tagged with `contextAnswerable`
- Specific to what the AI just said — they extend that particular thread

**Visual treatment:**
```
┌──────────────┐  ┌──────────────────┐  ┌─────────────────────┐
│ SOX vs this  │  │ Compliance tools 🔍│  │ Prioritize this vs  │
│ regulation   │  │                    │  │ existing projects   │
└──────────────┘  └──────────────────┘  └─────────────────────┘
```

- Context-answerable (1 credit): Normal `Button variant="outline" size="sm"`, no icon
- Needs web search (10 credits): Same button + search icon after label text

#### Profile Collection Inline UX (v2)

When a user clicks "Impact on my industry" without a profile set:

```
┌────────────────────────────────────────────────────────────┐
│ To personalize this analysis, tell us about yourself:      │
│                                                            │
│ Industry  [Financial Services     ▾]                       │
│ Role      [VP/Director            ▾]                       │
│ Size      [51-500 employees       ▾]                       │
│                                                            │
│                              [Skip]  [Get Analysis]        │
└────────────────────────────────────────────────────────────┘
```

- Appears inline within Intelligence Assist section, replacing the prompt buttons temporarily
- Container: `bg-muted/30 rounded-lg p-5 border border-border/50`
- 3 Select dropdowns, each full-width, `space-y-3`
- **"Skip"** runs query without profile context (uses watch description as fallback)
- **"Get Analysis"** saves profile + runs query
- Profile persists to settings for all future queries across the app
- Only shown once — after profile saved, never appears again
- **Rationale:** Captures the 3 most valuable personalization dimensions (industry/role/scale) at the exact moment the user wants personalized output — highest-intent collection point.

**Profile fields:**

| Field | Type | Examples |
|---|---|---|
| Industry | Select (predefined list) | Financial Services, Healthcare, Technology, Manufacturing, Legal, Government |
| Role | Select (predefined list) | C-Suite/Executive, VP/Director, Manager, Analyst, Founder/Owner, Legal/Compliance |
| Company size | Select | 1-50, 51-500, 501-5000, 5000+ |

**How profile feeds into Intelligence Assist:**
- Profile (industry, role, company size) is included in the AI prompt context for ALL Intelligence Assist queries, not just "Impact on my industry"
- Makes even generic prompts like "What are we missing?" more relevant — the AI can frame blind spots in terms of the user's sector and scale
- Fallback when profile empty: uses the watch's description to infer domain context. Less precise, but functional. The prompt button is always shown; quality of response scales with available context.

---

### Section 10: Anonymous Conversion CTA

- Shown only for anonymous users, after all content sections
- Watch recipe + dual CTA (same pattern as brief page anonymous CTA)
- "Explore more watches" + "Sign up free"

---

### Mobile Sticky "Ask" Bar (v2)

- **Viewports below 768px only**
- Slim sticky bar at bottom: `bg-background/95 backdrop-blur-sm border-t border-border px-4 py-3`
- Content: "Ask about this signal" + right arrow icon
- Tapping smooth-scrolls to Intelligence Assist section
- Only shown when Intelligence Assist is NOT in viewport (use IntersectionObserver pattern)
- Disappears once Intelligence Assist scrolls into view
- Touch target: 44px minimum height
- Authenticated only (anonymous users don't have access to Intelligence Assist)
- **Rationale:** Baymard Institute 2023 — sticky CTAs on long-scrolling mobile pages increase engagement by 17%. On mobile, Intelligence Assist is 7+ sections below fold.

---

### Accessibility Requirements (v2)

| Element | Requirement | WCAG Reference |
|---------|------------|----------------|
| "Ask something specific" toggle | Must be a `<button>` element (not a text `<span>`) for keyboard accessibility | 2.1.1 Keyboard |
| Response block collapse/expand | Headers must use `aria-expanded` + `aria-controls` | 4.1.2 Name, Role, Value |
| Anonymous sign-up overlay | Must implement focus trap or apply `inert` attribute to content behind overlay | 2.4.3 Focus Order |
| Section skip navigation | Anchor links for SITUATION, ACTION, SOURCES, INTELLIGENCE ASSIST sections | 2.4.1 Bypass Blocks |
| Amber label color | Verify `text-amber-600` (light) and `text-amber-400` (dark) pass 4.5:1 contrast against all backgrounds in all palettes | 1.4.3 Contrast |
| Mobile sticky bar | Touch target must be 44px minimum height | 2.5.5 Target Size |
| All interactive elements | Focus ring: `ring-[3px]` in `--ring` color (40% opacity) must be visible | 2.4.7 Focus Visible |

---

## 6. Content Strategy

### What content appears where (progressive disclosure)

| Data | Brief card (Level 2) | Signal detail (Level 4) |
|------|---------------------|------------------------|
| Title | Yes | Yes |
| Synthesized significance | Yes | Yes (BLUF container) |
| Action hint (1 sentence) | Yes (end of card) | Yes (action teaser below BLUF) |
| Valence (risk/opportunity) | No | Yes (border color on significance) |
| Reading time | No | Yes (metadata row) |
| Full summary bullets | No | Yes (SITUATION) |
| Full impact analysis | No | Yes (IMPACT) |
| Full action items (role-attributed) | No | Yes (ACTION) |
| Outlook | No | Yes (OUTLOOK) |
| Source list | Count only | Full list with clickable blocks |
| Intelligence Assist | No | Yes (interactive) |
| Share | Brief-level share | Signal-level share |

### Risk Signal Elevation

- **Valence border** (risk/opportunity) is visible within first scan — no scrolling required
- **Action teaser** surfaces "what to do" within 5-second window
- **"What are we missing?"** prompt button explicitly surfaces blind spots and counterarguments
- **IMPACT section** surfaces specific business risks with quantified impacts
- **OUTLOOK section** surfaces future risks ("watch for") with timelines

### Progressive Disclosure Logic

- Significance and action teaser visible without scrolling (above fold)
- SITUATION → IMPACT → ACTION → OUTLOOK → SOURCES require scroll (full context)
- Intelligence Assist is at page bottom (highest-intent users)
- On mobile, sticky bar provides shortcut to Intelligence Assist without scrolling past all content

### Hidden/Shown by User State

| Element | When shown |
|---------|-----------|
| Risk/opportunity border | Only when `sentimentValence` is "risk" or "opportunity" (not "neutral") |
| Action teaser | Only when `actionHint` field is present |
| Reading time | Always (calculated from content length) |
| Share button | Authenticated users only |
| Profile collection form | First time "Impact on my industry" clicked without profile |
| Mobile sticky bar | Mobile only + authenticated + Intelligence Assist below viewport |
| Anonymous CTA | Anonymous users only, after all content |
| "Deepen" CTA | Only on Instant Analysis responses (not on Deep Research) |

---

## 7. Anonymous vs Authenticated Variants

| Element | Authenticated | Anonymous |
|---|---|---|
| Back navigation | "Back to Brief" link | Hidden |
| Header | App navigation | "SignalBrief" logo + "Sign Up" + "Sign In" |
| Full page content (all sections) | Visible | Visible (100% — show, don't gate) |
| Share button | Visible in metadata row | Hidden |
| Reading time | Visible | Visible |
| Risk/opportunity valence | Visible | Visible |
| Action teaser | Visible | Visible |
| Intelligence Assist | Functional (AI responds) | Visible but triggers sign-up overlay on click |
| Mobile sticky "Ask" bar | Visible (mobile only) | Hidden |
| Bottom CTA | Hidden | Watch recipe + dual CTA |

**Anonymous Intelligence Assist overlay:**
- UI looks identical to authenticated state
- On any prompt click, a subtle overlay appears: "Sign up to get analysis on any signal. Free to start."
- Links include `returnUrl` + `?prompt={promptKey}` so the selected prompt auto-fires after auth
- **Overlay must implement focus trap** — `inert` attribute on underlying section content, or explicit focus trap **(v2 accessibility fix)**

---

## 8. Mobile Responsive Behavior

| Element | Desktop (1024px+) | Mobile (<768px) |
|---|---|---|
| Page container | `max-w-3xl mx-auto px-4` | `px-4` full width |
| Title | `text-2xl` | `text-xl` |
| Metadata row | Single line with share button right-aligned | Wraps to 2 lines; share icon-only |
| Significance block | `p-4` | `p-3` |
| Action teaser | Single line: label + content + "Full actions ↓" | Stacks: label above content; "Full actions ↓" below |
| Intelligence Assist prompts | `flex-wrap` horizontal | Stacked vertical `flex-col w-full` |
| Free-form input + button | Inline `flex-row` | Stacked `flex-col` |
| Profile collection form | Inline in Intelligence Assist | Same (full-width dropdowns) |
| Response blocks | `p-5` | `p-4` |
| Follow-up buttons | `flex-wrap` horizontal | Stacked `flex-col w-full` |
| Anonymous CTA buttons | Inline `flex-row gap-3` | Stacked `flex-col gap-2 w-full` |
| **Sticky "Ask" bar** | **Not shown** | **Shown (authenticated, when IA below viewport)** |

**Touch targets:** All interactive elements on mobile must meet 44px minimum height (WCAG 2.5.5).

---

## 9. Verification Checklist

### Page Structure
1. Significance statement (BLUF) appears above fold before bullet lists
2. Four labeled sections render: SITUATION, IMPACT, ACTION, OUTLOOK
3. All section labels use `text-xs font-semibold uppercase tracking-wider`
4. ACTION label uses amber color; action items use role-attributed suggestion tone
5. High-importance signals show `border-l-4 border-amber-500`

### Above-Fold Decision Support (v2)
6. Action teaser (`actionHint`) visible below significance block, within 5-second scan window
7. Risk/opportunity valence border visible on significance block when `sentimentValence` is "risk" or "opportunity"
8. Reading time estimate shown in metadata row (format: "N min read")

### Sharing (v2)
9. Share button visible on signal detail page for authenticated users
10. Share button hidden for anonymous users

### Intelligence Assist
11. Shows exactly 3 prompt buttons: contextual "Impact on my industry" (or alternative), "What are we missing?", "Quantify the impact"
12. Deep Research-recommended buttons show search icon; all run Instant-first
13. Pre-generated follow-ups shown alongside prompt buttons, tagged context-answerable vs web-search-needed
14. AI responses display as structured labeled blocks (not chat bubbles)
15. Response block shows "Deepen with web research · 10 credits" CTA at bottom
16. Deep Research response replaces Instant with richer content + WEB SOURCES section + tier badge
17. Dynamic follow-ups returned with each response, also tagged with answerability
18. "Impact on my industry" uses user profile when available; falls back to watch description
19. Free-form input hidden by default; expands via "Ask something specific ›" link with contextual AI-generated placeholder

### Loading States (v2)
20. Intelligence Assist loading uses skeleton blocks matching ANALYSIS/IMPLICATIONS/BOTTOM LINE structure
21. Section labels visible immediately during loading; content replaced by pulse-animated skeleton bars
22. Deep Research loading shows "Searching the web..." after 2+ seconds
23. Zero layout shift when real content replaces skeleton

### Profile Collection (v2)
24. Inline 3-dropdown form appears when "Impact on my industry" clicked without profile
25. "Skip" option available (falls back to watch description)
26. Profile saved after "Get Analysis" and never prompted again

### Nomenclature
27. All user-facing strings use "signal" (not "development"), "watch" (not "tracker"), "brief" (not "digest")
28. Error messages use approved vocabulary: "Signal not found in current brief"
29. Anonymous header shows "SignalBrief" branding
30. Intelligence Assist subtitle reads "Get deeper analysis on this signal"

### Accessibility (v2)
31. "Ask something specific" toggle is a keyboard-accessible `<button>` element
32. Response block collapse/expand uses `aria-expanded` and `aria-controls`
33. Anonymous sign-up overlay implements focus trap or `inert` on underlying content
34. Amber label color passes WCAG AA (4.5:1) in all palettes, both modes
35. All mobile touch targets meet 44px minimum height

### Mobile (v2)
36. Sticky "Ask about this signal" bar appears on mobile when Intelligence Assist is below viewport
37. Sticky bar disappears when Intelligence Assist scrolls into view
38. Sticky bar hidden for anonymous users

### Cross-Cutting
39. Anonymous users see 100% content; Intelligence Assist triggers sign-up overlay
40. Legacy signals without new fields render gracefully (sections hidden when absent)
41. `/development/[id]/chat` redirects to `/development/[id]#intelligence-assist`
42. Mobile responsive at all breakpoints
43. Build succeeds with no type errors

---

## Data Requirements

### Signal data additions (for brief generation)

| Field | Type | Description |
|---|---|---|
| `actionItems` | Array of strings (1-4) | Expanded action items with role attribution |
| `outlook` | Array of strings (1-3) | Forward-looking signals |
| `sentimentValence` | Enum: "risk" / "opportunity" / "neutral" | AI-determined during brief generation |
| `suggestedFollowUps` | Array of objects (max 3) | Pre-generated follow-up questions with `label`, `promptKey`, `contextAnswerable` |
| `freeFormExample` | String | AI-generated example question for free-form input placeholder |

All fields optional — existing signals without them render gracefully (sections/features hidden when absent).

### User profile (separate concern)

| Field | Type | Examples |
|---|---|---|
| `industry` | String (select) | Financial Services, Healthcare, Technology, etc. |
| `role` | String (select) | C-Suite/Executive, VP/Director, Manager, etc. |
| `companySize` | String (select) | 1-50, 51-500, 501-5000, 5000+ |

**Integration:** Stored in user profile (settings page). Collected during onboarding or progressively via inline form. Used as AI prompt context for all Intelligence Assist queries.

---

## AI Prompt Context (Intelligence Assist)

Context fed to AI per query:
1. Full signal data (title, fullSummary, whyItMatters, significance, actionHint, sources, importance)
2. Watch context (description — the intelligence recipe)
3. User profile (industry, role, company size — when available)
4. User's selected prompt or free-form text
5. Query tier: "context-only" (Instant Analysis) or "web-search" (Deep Research)
6. Response format instruction: labeled sections (ANALYSIS, IMPLICATIONS, BOTTOM LINE)
7. Conversation history (for follow-ups)
