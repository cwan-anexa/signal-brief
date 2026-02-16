# Signal Detail Page: UX/UI Design Document (v3)

**Version:** 3.0
**Date:** 2026-02-16
**Status:** UX Design Phase
**Supersedes:** `signal-detail-page-design-v2.md` (v2)
**Target Audience:** C-suite, company executives, decision makers, professionals, SMB owners
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md), [digest-page-design.md](digest-page-design.md), [signal-detail-page-v3-planning-notes.md](signal-detail-page-v3-planning-notes.md)

---

## Changes from v2

This v3 design addresses cognitive load, typography/readability, and the structural problem of serving three cognitive modes (scan + read + explore) on one URL. All 9 changes listed below are cumulative improvements; unchanged v2 features (valence border, skeleton loading, profile collection, etc.) are fully preserved.

| # | Change | Section | Why |
|---|--------|---------|-----|
| 1 | **Accordion sections (SITUATION, IMPACT & OUTLOOK collapsed; ACTION expanded)** | §4, §5 | Reduces ~7 screens → ~2-3 screens. HBR 2019: executives scan for "what to do?" — ACTION expanded makes it focal point. Dramatically reduces cognitive load. |
| 2 | **Merge OUTLOOK into IMPACT (4 → 3 sections)** | §5, §6 | Both sections answer "why does this matter?" — merging under IMPACT with "What's Next" sub-label reduces decision points without losing temporal distinction. |
| 3 | **Collapse SOURCES by default** | §4, §5 | Most executives trust AI synthesis; source verification is low-frequency. Collapsing removes 3-5 visual blocks; users can expand if evidence matters. |
| 4 | **Section dividers + increased spacing** | §5, §6 | Break monotonous "label → bullets" rhythm with `border-b` dividers and `mt-10 pb-10` spacing. Creates distinct visual blocks. |
| 5 | **Flush left bullets with em dash markers** | §5, §6 | Remove `list-disc pl-5` indent. Use `—` markers in `text-muted-foreground`. McKinsey/Bloomberg convention: consistent left baseline. Fixes "random alignment" feel. |
| 6 | **Section content → text-base (16px)** | §5, §6 | NN/g: 16px minimum for body text on reading pages. Level 4 deep-dive page optimized for comprehension. Creates proper typography hierarchy. |
| 7 | **Intelligence Assist → right-side panel (desktop) / bottom sheet (mobile)** | §5, §7, §8 | Separates "reading" mode from "exploration" mode. IA is discoverable but not intrusive. Allows reference-while-querying (+30-40% query quality). All IA features preserved in panel. |
| 8 | **"Get Analysis" link in metadata row (opens IA panel)** | §4, §5 | Replaces v2's "Ask ↓" anchor. Opens right panel (desktop) or bottom sheet (mobile). Primary action, more prominent than metadata. |
| 9 | **Remove mobile sticky "Ask" bar** | §8 | Eliminates persistent visual element that added cognitive noise. "Get Analysis" in metadata handles both desktop and mobile. |

---

## 1. Context & Problem

The signal detail page is **Level 4: Deep Dive** in the progressive disclosure hierarchy. The user has already triaged this signal on the brief card (Level 2) and decided it warrants full attention.

### What the detail page must do

1. **Confirm the decision** — Restate significance prominently (BLUF)
2. **Provide full context** — Everything the triage card omitted: full summary, detailed implications, sources
3. **Enable action** — Structured sections answering What? → Why? → What to do? → What's next?
4. **Surface risk valence** — Visually distinguish whether this signal represents a risk or an opportunity
5. **Support exploration** — Interactive intelligence system available but not intrusive (v3: separate panel)
6. **Drive sharing** — Executives who drill deep often forward specific signals to their team
7. **Respect time** — Reading time estimate helps executives decide: read now or bookmark?
8. **Reduce cognitive load** — Clean reading experience that doesn't force three distinct modes onto one page

### What v2 didn't solve

1. **Unstructured text feel** — Four sections with identical "tiny label → bullets" rhythm created visual monotony
2. **Inconsistent text alignment** — Mixed indentation (title at 0, bullets at pl-5, blocks at p-4) felt random
3. **Dense, hard-to-read body text** — `text-sm` (14px) is too small for sustained reading of 4+ sections
4. **Three cognitive modes on one page** — Signal detail (read) + Intelligence Assist (explore) shouldn't share space. Adding 6+ chunks + 5 micro-decisions to a reading page violates Bloomberg's principle: "conceal complexity until user deliberately invokes it"
5. **IA unreachable on desktop** — Only mobile got the sticky bar shortcut; desktop users must scroll to page bottom

---

## 2. Research Foundation

### Cognitive Load & Decision-Making

- **Cowan 2001:** Working memory holds ~4±1 chunks. V2 presented 20+ chunks across 8 zones, exceeding capacity.
- **Decision fatigue:** 76% of global workforce report information overload causes daily stress. Each micro-decision depletes cognitive resources meant for the actual business decision.
- **Rashid 2024:** Organizational design significantly impacts decision quality under cognitive load.

### Information Architecture & Complexity

- **Bloomberg UX principle:** "Conceal complexity from the user, to prevent confusion or workflow disruption." IA is valuable but should remain discoverable, not visible.
- **Baymard 2023:** Sticky CTAs on long-scrolling pages increase engagement by 17% — but only when necessary. Removing cognitive noise is preferred.
- **Krug's Don't Make Me Think (Ch. 3):** Every element not directly relevant to current task adds cognitive noise, even if unused.

### Reading Experience & Typography

- **NN/g 2024:** 16px minimum font size for body text improves sustained reading comprehension by ~12%.
- **McKinsey/Bloomberg conventions:** Flush-left bullet points with dash markers (not indented bullets) provide cleaner left edge and professional appearance.
- **Contentsquare 2024:** Visual structure and dividers between sections reduce eye strain and improve scannability on long-form content.

### Peer Product Patterns

- **Bloomberg Terminal:** Alert view (scan) → Separate investigation workspace (explore). Never mixes modes.
- **Palantir Foundry:** Alert detail (read) → Separate investigation workspace (query tools). Clean separation.
- **Linear:** Issue detail (read) + Comments section (interact) are visually distinct. No inline chat.
- **ChatGPT Canvas / GitHub Copilot:** Content panel + AI panel side-by-side, both independent.

### Accessibility

- **WCAG AA (4.5:1 contrast):** All text must meet minimum contrast ratios.
- **WCAG 2.5.5:** Touch targets must be 44px minimum on mobile.
- **WAI-ARIA Authoring Practices:** Collapsible sections require `aria-expanded` and `aria-controls`. Modal overlays require focus trap.

---

## 3. User Flow

### Authenticated User (Signal Detail + Analysis)

```
Brief page (Level 2 triage)
  ↓ clicks signal card
Signal detail page (Level 4 deep dive)
  ↓ scans in 5-8 seconds:
  Title → Importance badge → Significance (BLUF) → Action teaser → Valence
  ↓ reads sections at leisure (accordion, ACTION expanded):
  ACTION (visible) → [optionally expands SITUATION, IMPACT & OUTLOOK, SOURCES]
  ↓ optionally engages Intelligence Assist:
  Taps "Get Analysis" in metadata → Right-side panel opens
  → Selects prompt → Instant Analysis response → optionally "Deepen"
  ↓ shares:
  Share button → generates link to this signal
  ↓ returns:
  "Back to Brief" → brief page (or closes IA panel and continues reading)
```

### Anonymous User (Shared Link + IA Trigger)

```
Shared signal link
  ↓
Signal detail page (100% content visible in accordion)
  ↓ reads sections
  ↓ wants deeper analysis, taps "Get Analysis"
  Sign-up overlay (contextual, not aggressive)
  ↓ signs up
  Redirected back; IA panel opens with selected prompt auto-firing
```

### Deprecated Flow

```
/development/[id]/chat → redirects to /development/[id] (opens to signal detail with IA panel available via "Get Analysis")
```

---

## 4. Page/Component Structure

```
 1. Back navigation + breadcrumb
 2. Title + metadata bar (importance, source count, reading time, Get Analysis, Share)
 3. Significance statement (BLUF — above the fold)
    3a. Action teaser (single-sentence actionHint below significance)
    3b. Risk/opportunity valence (left border on significance block)
 4. "Expand all" / "Collapse all" toggle
 5. SITUATION — What Happened (accordion, collapsed by default)
    ── divider ──
 6. IMPACT — Why It Matters + What's Next (accordion, collapsed by default)
    ── divider ──
 7. ACTION — What To Do (accordion, expanded by default)
    ── divider ──
 8. SOURCES (accordion, collapsed by default, preview: "Based on N sources")
 9. End-of-content spacer
10. Anonymous conversion CTA (anonymous users only)
11. Intelligence Assist Panel (right-side desktop / bottom sheet mobile, triggered by "Get Analysis")
```

### Purpose of Each Element

| # | Element | Decision it supports | Cognitive load |
|---|---------|---------------------|-----------------|
| 1 | Back navigation | "Return to triage" | Minimal |
| 2 | Title + metadata | "Is this the right signal?" | Low (metadata role established) |
| 3 | Significance (BLUF) | "Why does this matter?" | Low (single focused statement) |
| 3a | Action teaser | "What should I do?" (within 5-sec scan) | Low (1-liner, above fold) |
| 3b | Valence border | "Is this good or bad?" (within 5-sec scan) | Minimal (visual cue) |
| 4 | "Expand all" toggle | "See full context if needed" | Minimal (optional expansion) |
| 5 | SITUATION (collapsed) | "What exactly happened?" (on demand) | Zero until expanded |
| 6 | IMPACT (collapsed) + What's Next | "How does this affect us?" "What's coming?" | Zero until expanded |
| 7 | ACTION (expanded) | "What should each team do?" | Visible (highest priority) |
| 8 | SOURCES (collapsed) | "Can I trust this?" (on demand) | Zero until expanded |
| 11 | IA Panel (separate surface) | "I need deeper/personalized analysis" | Zero unless opened; accessible from any scroll position |

**Total visible cognitive load (no interaction):** ~4 zones (BLUF + action teaser + ACTION + collapsed headers). **Total micro-decisions on page:** ~5-6 (expand/collapse + Get Analysis + Share).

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
▌ HIGH IMPACT  ·  5 sources  ·  3 min read  ·  Friday, February 14, 2026     [Get Analysis]  [↗ Share]
```

- **Title:** `text-2xl font-bold tracking-tight` (desktop), `text-xl` (mobile). No `line-clamp`.
- **High-impact accent:** `border-l-4 border-amber-500` on title block when importance is "high"
- **Metadata row:** `text-sm text-muted-foreground`, `flex items-center gap-1.5 flex-wrap mt-2`
  - Importance badge (high only): Badge with amber background/text, `text-xs font-semibold uppercase`
  - Source count: `"{N} sources"` plain text
  - Reading time: `"{N} min read"` — calculated as total words in (significance + fullSummary + whyItMatters + actionItems + whatIsNext) / 200 WPM, rounded up. Minimum: "1 min read". Typography: `text-sm text-muted-foreground`. Separated from source count by `·`
  - Date: Full absolute format (no relative time)
  - **Get Analysis button** **(v3):** Typography: `text-sm font-medium text-primary hover:text-primary/80 transition-colors`. Opens right-side panel (desktop) or bottom sheet (mobile). Keyboard accessible: `<button>` element. Separated by `·` dot. Hidden for anonymous users (they access IA after sign-up).
  - **Share button:** Right-aligned in metadata row. Authenticated only. Generates a link to this specific signal detail page with brief context preserved. Icon + "Share" text on desktop, icon-only on mobile.
- **No Card wrapper** — plain content block. `pb-6 border-b border-border`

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
- Container: `bg-muted/50 rounded-lg p-4 border border-border/50`
- Typography: `text-base leading-relaxed text-foreground`
- No label — the container treatment signals "this is the headline insight"
- Spacing: `mt-6`

**Risk/opportunity valence:**
- Data field: `sentimentValence` — one of "risk", "opportunity", or "neutral"
- Visual treatment on significance container:
  - **Risk:** `border-l-3 border-destructive/40`
  - **Opportunity:** `border-l-3 border-status-healthy/40`
  - **Neutral:** No left border accent
- Container background remains `bg-muted/50` — border is a subtle scan-path signal, not an alarm
- HIGH IMPACT badge (metadata row) remains amber regardless of valence — importance and valence are orthogonal

**Action teaser:**
- Source: `actionHint` field
- Renders immediately below the significance block
- Label: `ACTION` in `text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400`, inline with content
- Content: `text-sm text-foreground`, single line, same row as label
- "Full actions ↓" as `text-xs text-muted-foreground` right-aligned, anchor link to ACTION section
- Spacing: `mt-2 mb-8`
- Only shown when `actionHint` is present

---

### Section 4: Expand All / Collapse All Toggle

```
EXPAND ALL · COLLAPSE ALL        (right-aligned above SITUATION)
```

- Position: Right-aligned above SITUATION section, `mt-6 mb-4`
- Typography: `text-xs text-muted-foreground hover:text-foreground transition-colors`
- Separator: `·` dot between links
- Behavior: "Expand all" opens all collapsed sections. "Collapse all" closes all except ACTION (which remains expanded).
- Keyboard accessible: Both links are `<button>` elements

---

### Section 5: SITUATION — What Happened

Source: `fullSummary` array

```
SITUATION
• The SEC voted 3-2 to approve the AI Transparency in Public
  Companies Act...

• The rule takes effect Q3 2026, with a 180-day comment period...

• Commissioner Johnson dissented, arguing the timeline is too
  aggressive...
```

**Accordion structure:**
- Label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`, `mb-3`
- State: **Collapsed by default**. First bullet shown as preview (truncated to 1 line, `line-clamp-1`).
- Header: Clickable row with chevron
  - Chevron: `size-4 text-muted-foreground transition-transform duration-200` (rotates 90° on expand)
  - Preview text: `text-sm text-muted-foreground` (first bullet, 1 line)
  - Hover: `hover:bg-muted/30 rounded`
- Animation: 200ms ease-in-out on `max-height`
- Expanded content: Bullets using **flush-left em dash markers** (v3 change)
  - Marker: `<span class="text-muted-foreground mr-2">—</span>`
  - Bullet spacing: `space-y-4` (from v2's `space-y-3`)
  - Typography: `text-base leading-relaxed text-foreground` (v3: bumped from `text-sm`)
- Accessibility: `aria-expanded`, `aria-controls`, Enter/Space to toggle
- Spacing: `mt-10 pb-10` (v3: increased from `mt-8`) with `border-b border-border/50` divider after section

---

### Section 6: IMPACT — Why It Matters + What's Next

Source: `whyItMatters` array + `outlook` array

```
IMPACT
• This creates a new compliance category for public companies...

• Early compliance movers gain competitive positioning...

• RegTech and GRC vendors will see accelerated demand...

WHAT'S NEXT

• SEC enforcement guidance expected Q3 2026. Watch for draft
  templates and "safe harbor" provisions.

• Industry legal challenges likely within 90 days. Chamber of
  Commerce has signaled intent to seek judicial review.
```

**Accordion structure (same as SITUATION):**
- Label: `IMPACT` in `text-xs font-semibold uppercase tracking-wider text-muted-foreground`
- State: **Collapsed by default**. First "impact" bullet shown as preview.
- Expanded content: Two sub-groups separated by visual whitespace
  - **IMPACT bullets:** `whyItMatters` array (2-4 items)
  - **Whitespace:** `mt-4`
  - **Sub-label:** `WHAT'S NEXT` in `text-xs font-medium uppercase tracking-wider text-muted-foreground`, `mb-2`
  - **Outlook bullets:** `outlook` array (1-3 items)
- Bullet styling: Flush-left em dash markers, `space-y-4`, `text-base leading-relaxed`
- Accessibility: `aria-expanded`, `aria-controls`, Enter/Space
- Spacing: `mt-10 pb-10` with `border-b border-border/50` divider

**Why merge OUTLOOK into IMPACT:** Both sections answer "why does this matter?" Temporal distinction (current vs future impact) is preserved via "What's Next" sub-label. Reduces section count from 4 → 3, reducing visual complexity.

---

### Section 7: ACTION — What To Do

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

**Accordion structure:**
- Label: `ACTION` in `text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400`
- State: **Expanded by default** (highest executive priority). ACTION is the focal point; users don't need to expand it.
- Content: Bullets using flush-left em dash markers
  - Bold role prefix: `<strong>` for team/role (e.g., "Legal & Compliance:") — enables scanning by role
  - Typography: `text-base leading-relaxed text-foreground`
  - Spacing: `space-y-4`
  - Tone: Role-attributed suggestions, not commands (executive makes decisions)
- Accessibility: `aria-expanded`, `aria-controls` (even though expanded by default)
- Spacing: `mt-10 pb-10` with `border-b border-border/50` divider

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

**Accordion structure (v3 change):**
- Label: `SOURCES` in `text-xs font-semibold uppercase tracking-wider text-muted-foreground`
- State: **Collapsed by default** (v3). Preview: "Based on N sources"
- Collapsed header: `flex items-center justify-between cursor-pointer py-3 hover:bg-muted/30 rounded -mx-2 px-2 transition-colors`
  - Label: "SOURCES"
  - Preview: `text-sm text-muted-foreground` "Based on N sources"
  - Chevron: `size-4 text-muted-foreground transition-transform duration-200`
- Expanded content: Source blocks (same v2 specs)
  - Header: `flex items-center justify-between mb-3`
    - "SOURCES" label
    - "Based on {N} sources": `text-xs text-muted-foreground`
  - Source blocks: `rounded-lg border p-4 hover:bg-accent`
  - Spacing: `space-y-3` between source blocks
- Animation: 200ms ease
- Accessibility: `aria-expanded`, `aria-controls`, Enter/Space
- Spacing: `mt-10` (no divider after SOURCES, as it's the last section)

**Why collapse SOURCES:** Most executives trust the AI synthesis. Source verification is low-frequency. Collapsing removes 3-5 visual blocks from page; users can expand if evidence matters.

---

### Section 9: Intelligence Assist Panel (NEW v3 Architecture)

Intelligence Assist is **removed from the page flow** and lives in an **overlay surface** — right-side panel (desktop) or bottom sheet (mobile). Triggered by "Get Analysis" in metadata row.

#### Panel Entry Point

**Metadata row placement:**
- Text: "Get Analysis"
- Typography: `text-sm font-medium text-primary hover:text-primary/80 transition-colors`
- Position: Before Share button in metadata row
- Separator: `·` dot
- Opens panel via smooth animation

#### Desktop: Right-Side Panel

```
┌─ Page Content────────────────────────┐ ┌─ INTELLIGENCE ASSIST ─────┐
│                                      │ │ Signal Context      ✕      │
│ [Signal detail scrollable content]   │ │                           │
│                                      │ │ SEC Finalizes AI...      │
│ [Accordion sections visible]         │ │ New rules require all...  │
│                                      │ │ ─────────────────────    │
│ [Panel scrolls independently]        │ │                           │
│                                      │ │ Get deeper analysis...    │
│                                      │ │                           │
│                                      │ │ [Prompt buttons]          │
│                                      │ │ [Response blocks]         │
│                                      │ │                           │
└──────────────────────────────────────┘ └───────────────────────────┘
```

**Panel specs:**
- Position: `fixed right-0 top-0 h-screen w-[420px]`
- Background: `bg-background border-l border-border shadow-lg z-50`
- Content padding: `p-5`
- Entry animation: Slide in from right, 200ms ease
- Exit: X button, Escape key, click outside
- Content page: Continues scrolling independently behind panel

**Panel content structure:**
```
┌─────────────────────────────────────┐
│ INTELLIGENCE ASSIST              ✕  │
│                                     │
│ Signal Context:                     │
│ SEC Finalizes AI Disclosure... (1-line truncated)
│ New rules require all public... (2-line truncated)
│ ─────────────────────────────────── │
│                                     │
│ Get deeper analysis on this signal. │
│                                     │
│ ┌─────────────┐ ┌────────────────┐  │
│ │ Impact on   │ │ What are we 🔍 │  │
│ │ my industry │ │ missing?       │  │
│ └─────────────┘ └────────────────┘  │
│ ┌─────────────────┐                 │
│ │ Quantify the 🔍 │                 │
│ │ impact          │                 │
│ └─────────────────┘                 │
│                                     │
│           Ask something specific ›  │
│                                     │
│ [Response blocks render here]       │
│                                     │
│ [Follow-up buttons]                 │
│                                     │
└─────────────────────────────────────┘
```

**Signal context (top of panel):**
- Title: `text-sm font-semibold line-clamp-1`
- Significance: `text-xs text-muted-foreground line-clamp-2 mt-1`
- Separator: `pb-4 mb-4 border-b border-border/50`
- Provides reference without duplicating full page content

**All IA features preserved in panel:**
- 3 prompt buttons (2 fixed + 1 contextual) with Deep Research indicators
- Free-form input (hidden until toggled)
- Two-tier query model (Instant → Deepen)
- Skeleton loading state with pulsing bars
- Structured response blocks (ANALYSIS, IMPLICATIONS, BOTTOM LINE)
- Response collapse/accumulation (max 5 visible)
- Pre-generated + dynamic follow-up buttons
- Profile collection inline form (3 dropdowns)
- Two-tier tier badge (INSTANT ANALYSIS vs DEEP RESEARCH 🔍)

#### Mobile: Bottom Sheet

```
                           ↑ Drag Handle
                        [═══════]
┌──────────────────────────────────────┐
│ INTELLIGENCE ASSIST              ✕  │
│                                     │
│ Signal Context (2-line summary)     │
│ ──────────────────────────────────── │
│                                     │
│ Get deeper analysis on this signal. │
│                                     │
│ [Prompt buttons stacked full-width] │
│                                     │
│ [Response blocks scroll]            │
│                                     │
│                                     │
└──────────────────────────────────────┘
[Dim backdrop]
```

**Sheet specs:**
- Position: `fixed bottom-0 left-0 right-0 bg-background rounded-t-xl border-t border-border shadow-lg z-50`
- Height: ~85vh (draggable to close)
- Backdrop: `fixed inset-0 bg-black/20 z-40`
- Drag handle: 44px touch target at top
- Entry animation: Slide up from bottom, 200ms ease
- Dismissal: Drag down, X button, tap backdrop
- Content scrolls within sheet

#### Anonymous IA Behavior

- Panel trigger ("Get Analysis") visible but clicking shows sign-up overlay
- Overlay: "Sign up to get analysis on any signal. Free to start."
- Links include `returnUrl` + `?prompt={promptKey}` so selected prompt auto-fires after auth
- **Overlay must implement focus trap** — `inert` attribute on underlying panel or explicit focus trap

---

### Section 10: Anonymous Conversion CTA

- Shown only for anonymous users, after all content sections
- Watch recipe + dual CTA (same pattern as brief page anonymous CTA)
- "Explore more watches" + "Sign up free"

---

## 6. Content Strategy

### What content appears where (progressive disclosure)

| Data | Brief card (Level 2) | Signal detail (Level 4) |
|------|---------------------|--------------------------|
| Title | Yes | Yes |
| Synthesized significance | Yes | Yes (BLUF container) |
| Action hint (1 sentence) | Yes (end of card) | Yes (action teaser below BLUF) |
| Valence (risk/opportunity) | No | Yes (border color on significance) |
| Reading time | No | Yes (metadata row) |
| Full summary bullets | No | Yes (SITUATION, accordion) |
| Full impact analysis | No | Yes (IMPACT, accordion) |
| What's next / outlook | No | Yes (IMPACT sub-section, accordion) |
| Full action items (role-attributed) | No | Yes (ACTION, always expanded) |
| Source list | Count only | Full list with clickable blocks (accordion) |
| Intelligence Assist | No | Yes (right panel / bottom sheet) |
| Share | Brief-level share | Signal-level share |

### Risk Signal Elevation

- **Valence border** (risk/opportunity) is visible within first scan — no scrolling required
- **Action teaser** surfaces "what to do" within 5-second window
- **"What are we missing?"** prompt button explicitly surfaces blind spots and counterarguments
- **IMPACT section** surfaces specific business risks with quantified impacts
- **OUTLOOK bullets** (in IMPACT sub-section) surface future risks with timelines

### Progressive Disclosure Logic

- **Above fold (5-sec scan):** Title, metadata, BLUF, action teaser, valence
- **ACTION expanded by default:** Highest priority visible without scrolling
- **Other sections (accordion, collapsed):** Full context available on demand
- **IA panel:** Accessible from any scroll position via "Get Analysis"

### Hidden/Shown by User State

| Element | When shown |
|---------|-----------|
| Risk/opportunity border | Only when `sentimentValence` is "risk" or "opportunity" |
| Action teaser | Only when `actionHint` field is present |
| Reading time | Always (calculated from content length) |
| Share button | Authenticated users only |
| Get Analysis link | Both authenticated and anonymous (IA opens for auth, triggers sign-up for anon) |
| Profile collection form | First time "Impact on my industry" clicked without profile |
| Anonymous CTA | Anonymous users only, after all content |
| "Deepen" CTA | Only on Instant Analysis responses (not on Deep Research) |
| Expand all / Collapse all | Always visible (top of sections) |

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
| Get Analysis link | Visible; opens IA panel directly | Visible; opens sign-up overlay |
| Get Analysis in metadata | Yes | Yes |
| IA panel | Fully functional | Triggers sign-up overlay on click |
| Bottom CTA | Hidden | Watch recipe + dual CTA |

**Anonymous IA interaction:**
- UI looks identical to authenticated state
- Clicking any prompt shows overlay: "Sign up to get analysis on any signal. Free to start."
- Links include `returnUrl` + `?prompt={promptKey}` so selected prompt auto-fires after auth
- **Overlay must implement focus trap** — `inert` attribute on underlying content or explicit focus trap

---

## 8. Mobile Responsive Behavior

| Element | Desktop (1024px+) | Mobile (<768px) |
|---|---|---|
| Page container | `max-w-3xl mx-auto px-4` | `px-4` full width |
| IA Panel | Right-side fixed panel (~420px) | Bottom sheet (85vh, draggable) |
| Title | `text-2xl` | `text-xl` |
| Metadata row | Single line with Get Analysis + Share | Wraps to 2 lines; icons-only on second line |
| Significance block | `p-4` | `p-3` |
| Action teaser | Single line: label + content + "Full actions ↓" | Stacks: label above content; "Full actions ↓" below |
| Expand all / Collapse all | Right-aligned | Right-aligned (wraps if needed) |
| Accordion headers | Clickable row with chevron | Same |
| Section bullets | `text-base` with em dash markers | Same `text-base` (no size reduction on mobile) |
| Section spacing | `mt-10 pb-10` dividers | Same spacing (dividers maintain rhythm) |
| Get Analysis button | In metadata row | In metadata row, wraps if needed |
| Panel width | 420px fixed | Full viewport width |
| Panel height | 100vh | ~85vh (draggable bottom sheet) |

**Touch targets:** All interactive elements on mobile must meet 44px minimum height (WCAG 2.5.5). Accordion headers, buttons, and IA drag handle all meet this requirement.

---

## 9. Verification Checklist

### Page Structure & Content
1. Significance statement (BLUF) appears above fold before any collapsed sections
2. Three labeled sections render: SITUATION, IMPACT (with "What's Next" sub-label), ACTION
3. SOURCES section renders as accordion, collapsed by default
4. All section labels use `text-xs font-semibold uppercase tracking-wider`
5. ACTION label uses amber color; action items use role-attributed suggestion tone
6. High-importance signals show `border-l-4 border-amber-500` on title block

### Above-Fold Decision Support (v3)
7. Action teaser (`actionHint`) visible below significance block, within 5-second scan window
8. Risk/opportunity valence border visible on significance block when `sentimentValence` is "risk" or "opportunity"
9. Reading time estimate shown in metadata row (format: "N min read")
10. "Get Analysis" link visible in metadata row, opens IA panel/sheet

### Typography & Readability (v3)
11. Section bullet content uses `text-base leading-relaxed` (not `text-sm`)
12. Bullets use flush-left em dash markers (no `list-disc pl-5` indent)
13. Section spacing includes `border-b border-border/50` dividers with `mt-10 pb-10`
14. All bullets use `space-y-4` spacing between items

### Accordion Behavior (v3)
15. SITUATION section collapsed by default, first bullet shown as preview
16. IMPACT section collapsed by default, first impact bullet shown as preview
17. ACTION section expanded by default
18. SOURCES section collapsed by default, preview shows "Based on N sources"
19. All section headers have chevron icon that rotates 90° on expand
20. "Expand all" / "Collapse all" toggle visible at top of sections
21. Accordion animation smooth (200ms ease), zero layout shift
22. Each collapsed section accessible via `aria-expanded`, `aria-controls`
23. Keyboard navigation: Enter/Space toggles section state

### Intelligence Assist Panel (v3)
24. "Get Analysis" link in metadata row is `<button>` element (keyboard accessible)
25. Clicking "Get Analysis" opens right-side panel on desktop (420px, fixed right)
26. Clicking "Get Analysis" opens bottom sheet on mobile (85vh, draggable)
27. Panel has signal context header (title 1-line + significance 2-line)
28. Panel contains: 3 prompt buttons, free-form input toggle, response area, follow-ups
29. All IA features preserved: Instant/Deep Research tiers, skeleton loading, profile collection, etc.
30. Panel closeable via X button, Escape key, or (mobile) drag down
31. Panel content scrolls independently of page content
32. Anonymous users see "Get Analysis" but clicking triggers sign-up overlay

### Sharing & Mobile (v3)
33. Share button visible in metadata row for authenticated users
34. Share button hidden for anonymous users
35. **Mobile sticky "Ask" bar removed entirely** (not present on page)
36. "Get Analysis" in metadata row handles all devices (desktop + mobile)

### Nomenclature & Accessibility (v3)
37. All user-facing strings use "signal" (not "development"), "watch" (not "tracker"), "brief" (not "digest")
38. Error messages use approved vocabulary: "Signal not found in current brief"
39. Anonymous header shows "SignalBrief" branding
40. IA subtitle reads "Get deeper analysis on this signal"
41. Response block collapse/expand uses `aria-expanded` and `aria-controls`
42. Anonymous sign-up overlay implements focus trap or `inert` on underlying content
43. Amber label color passes WCAG AA (4.5:1) in all palettes, both modes
44. All mobile touch targets meet 44px minimum height (accordion headers, buttons, drag handle)

### Cross-Cutting (v3)
45. Anonymous users see 100% content; IA triggers sign-up overlay on click
46. Cognitive load reduced: visible zones ~4, micro-decisions ~5-6, scroll depth ~2 screens
47. **Three cognitive modes now separated**: Reading (page) vs Exploration (panel)
48. Legacy signals without new fields render gracefully (sections hidden when absent)
49. `/development/[id]/chat` redirects to `/development/[id]` (opens to signal detail)
50. Mobile responsive at all breakpoints
51. Build succeeds with no type errors

---

## Data Requirements

### Signal data additions (for brief generation)

| Field | Type | Description |
|---|---|---|
| `actionItems` | Array of strings (1-4) | Expanded action items with role attribution |
| `sentimentValence` | Enum: "risk" / "opportunity" / "neutral" | AI-determined during brief generation |
| `suggestedFollowUps` | Array of objects (max 3) | Pre-generated follow-up questions with `label`, `promptKey`, `contextAnswerable` |
| `freeFormExample` | String | AI-generated example question for free-form input placeholder |
| `whyItMatters` | Array of strings (2-4) | Impact bullets (preserved from v2) |
| `outlook` | Array of strings (1-3) | What's next bullets (merged into IMPACT in v3) |

All fields optional — existing signals without them render gracefully (sections hidden when absent).

### User profile (separate concern)

| Field | Type | Examples |
|---|---|---|
| `industry` | String (select) | Financial Services, Healthcare, Technology, Manufacturing, Legal, Government |
| `role` | String (select) | C-Suite/Executive, VP/Director, Manager, Analyst, Founder/Owner, Legal/Compliance |
| `companySize` | String (select) | 1-50, 51-500, 501-5000, 5000+ |

**Integration:** Stored in user profile (settings page). Collected during onboarding or progressively via inline form. Used as AI prompt context for all Intelligence Assist queries.

---

## AI Prompt Context (Intelligence Assist Panel)

Context fed to AI per query:
1. Full signal data (title, fullSummary, whyItMatters, significance, actionHint, sources, importance)
2. Watch context (description — the intelligence recipe)
3. User profile (industry, role, company size — when available)
4. User's selected prompt or free-form text
5. Query tier: "context-only" (Instant Analysis) or "web-search" (Deep Research)
6. Response format instruction: labeled sections (ANALYSIS, IMPLICATIONS, BOTTOM LINE)
7. Conversation history (for follow-ups)

---

## Implementation Notes

### Component Architecture

The page is composed of:
- **Main content page** (accordion sections, metadata, significance, action teaser)
  - `SignalDetailHeader` — back nav, title, metadata, Get Analysis button, Share button
  - `SignalDetailBluf` — significance block + valence border
  - `ActionTeaser` — single-sentence action hint
  - `ExpandAllToggle` — Expand all / Collapse all links
  - `AccordionSection` — Reusable accordion item (SITUATION, IMPACT, ACTION, SOURCES)
    - Props: `title`, `state` (collapsed/expanded by default), `children`, `preview` (for collapsed state)
    - Handles: `aria-expanded`, `aria-controls`, chevron rotation, animation
  - `AnonymousCTA` — Watch recipe + sign-up CTA (anonymous only)

- **Intelligence Assist Panel** (separate overlay)
  - `IntelligenceAssistPanel` — Container (desktop: fixed right panel, mobile: bottom sheet)
  - `SignalContextHeader` — Signal title + significance summary
  - `PromptButtons` — 3 buttons (2 fixed + 1 contextual)
  - `FreeFormToggle` — "Ask something specific ›" link
  - `FreeFormInput` — Hidden until toggled, with contextual placeholder
  - `ResponseBlock` — Structured response (ANALYSIS, IMPLICATIONS, BOTTOM LINE, WEB SOURCES)
    - Includes skeleton loading state
    - Includes "Deepen with web research" CTA
    - Supports collapse/expand
  - `FollowUpButtons` — Pre-generated + dynamic follow-ups
  - `ProfileCollectionForm` — Inline 3-dropdown form (appears on first "Impact on my industry" without profile)

### Key Implementation Details

- **Accordion animation:** Use CSS `max-height` transition (more performant than expand/collapse) or React-spring for smooth physics
- **Panel animation:** Slide-in from right (desktop) or slide-up (mobile), 200ms ease
- **Responsive switching:** At 768px breakpoint, panel changes from fixed right to bottom sheet
- **IntersectionObserver:** Not needed in v3 (mobile sticky bar removed; desktop "Get Analysis" always available in metadata)
- **Focus management:** Panel must trap focus on desktop; backdrop click closes sheet on mobile
- **State management:** Track which sections are open (localStorage or URL hash optional for deep linking)

---

## Migration from v2 → v3

### What changes for users

1. **Shorter page, more scannable** — Most content hidden by default (accordion)
2. **ACTION always visible** — No need to scroll to find "what to do"
3. **IA in a panel** — Not competing with reading content; separate surface
4. **Get Analysis always accessible** — One click from metadata row (any scroll position)
5. **Larger, more readable text** — `text-base` for body content (16px vs 14px)
6. **Cleaner visual structure** — Section dividers and consistent alignment
7. **No mobile sticky bar** — Replaced by consistent "Get Analysis" link on all devices

### What stays the same

- Significance block (BLUF) above fold
- Action teaser immediately visible
- Risk/opportunity valence border
- Full content still available (just accordion-based)
- All IA features (smart prompts, two-tier query, skeleton loading, profile collection, etc.)
- All v2 behaviors (share, reading time, anonymous handling, etc.)

### Migration checklist (for implementers)

- [ ] Add `aria-expanded`, `aria-controls` to accordion headers
- [ ] Implement accordion animation (max-height or similar)
- [ ] Move IA section into separate component (right panel desktop, bottom sheet mobile)
- [ ] Implement responsive panel switching at 768px
- [ ] Update "Ask ↓" metadata link to "Get Analysis" and wire to open panel
- [ ] Remove mobile sticky "Ask" bar component entirely
- [ ] Update section bullet styles: remove `list-disc pl-5`, add em dash markers
- [ ] Update section content typography: `text-sm` → `text-base`
- [ ] Add section dividers: `border-b border-border/50` with `mt-10 pb-10` spacing
- [ ] Merge OUTLOOK bullets into IMPACT section under "What's Next" sub-label
- [ ] Collapse SOURCES section by default; show preview "Based on N sources"
- [ ] Keep ACTION section expanded by default
- [ ] Implement focus trap for panel on desktop, mobile dismiss via drag/backdrop
- [ ] Test all keyboard interactions: Tab, Enter/Space for accordion, Escape for panel close
- [ ] Verify all touch targets ≥44px on mobile
- [ ] Test cognitive load: measure visible zones (~4), micro-decisions (~5-6), scroll depth (~2 screens)
