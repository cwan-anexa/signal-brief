# Brief Page Design v2: Drop the Summary, Strengthen the Signals

**Supersedes:** digest-page-design-v2.md (v1 design lineage, digest-era taxonomy)
**Design Mode:** Critical Redesign — strategic simplification
**Date:** 2026-04-22

---

## Context

The current brief page (shipped as the v2 preview / v0.dev rendering) leads with a 4-row "Executive Summary" block (BOTTOM LINE · WHY IT MATTERS · ACTION NEEDED · LOOK AHEAD) above the signal list. Critical review against the live rendering and core design philosophy surfaced three compounding problems:

1. **Irreducible redundancy.** Any TL;DR short enough to read in one pass restates the HIGH IMPACT signal immediately below. Making it longer to avoid duplication defeats its own purpose.
2. **Dishonest scope.** A brief with N signals gets a summary that is, in practice, a spotlight on the 1–2 HIGH IMPACT signals only. Other signals are absent from the synthesis. The label "EXECUTIVE SUMMARY" over-promises.
3. **Low density for the target audience.** On a laptop fold, the summary alone consumes ~340px and pushes all but ~1 signal below the fold. Executives with a 5–8 second scanning window see less than one signal in their decision window.

**The rethink:** Drop the Executive Summary block entirely. Invest the reclaimed vertical space into strengthening per-signal information so each signal is self-sufficient. Follow the convention of Axios Smart Brevity, Morning Brew, Reuters Daily Briefing, and Bloomberg Terminal — all of which eliminated meta-summaries in favor of strong per-item BLUFs and smart ordering.

**What this v2 IS:** An honest ordered signal list with per-signal information enriched to carry the full weight previously shared with the summary.
**What this v2 IS NOT:** A radical paradigm shift. Stacked single-column layout, HIGH IMPACT tiering, amber semantics, and signal detail drill-down are all retained.

---

## Design Comparison Summary

| Dimension                     | V1 (current)                              | V2 (new)                                                                      | Selection        |
| ----------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------- | ---------------- |
| Layout                        | Stacked single-column, max-w-3xl          | Stacked single-column, max-w-3xl                                              | **V1 kept**      |
| Executive Summary             | 4-row block (~340px), always visible      | **Dropped entirely**                                                          | **V2**           |
| Summary ↔ Signal linking      | None                                      | N/A (no summary)                                                              | N/A              |
| HIGH IMPACT signal disclosure | Full card (title + significance + action) | Full card, enriched (see §5)                                                  | **V2**           |
| UPDATES signal disclosure     | Full card (title + significance)          | Collapsed row → tap to expand in-place                                        | **V2 (new)**     |
| Mobile interaction            | Compact list → navigate to detail page    | Same unified pattern as desktop (tap row → expand-in-place → "Open signal →") | **V2 (unified)** |
| Risk surfacing                | "LOOK AHEAD" row inside summary           | Inline amber "⚠ Watch" pill per signal (AI-flagged)                           | **V2**           |
| Temporal context              | Brief-level timestamp only                | Per-signal temporal chip ("Today" / "Yesterday" / "3d ago")                   | **V2 (new)**     |
| Source attribution            | Count only ("5 sources")                  | Count + diversity ("5 sources · 3 outlets" or top domains)                    | **V2 (new)**     |

## Changes from v1

| #   | Change                                                  | Section    | Why                                                                                                                                                                                                             | Trade-off                                                                                                                                                                 |
| --- | ------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Drop Executive Summary block entirely                   | §4.2       | Unavoidable redundancy with HIGH IMPACT signal; dishonest scope; consumes the fold. Axios / Morning Brew / Reuters / Bloomberg precedent.                                                                       | Loses the "structured 4-field executive frame" look. Mitigated by stronger signal cards.                                                                                  |
| 2   | Collapsed UPDATES rows with tap-to-expand-in-place      | §4.4, §5.2 | User can triage all 4–10 signals in one screen, expand only relevant ones without losing scroll context. NN/g accordion research supports inline expansion for scannable content.                               | UPDATES don't show full significance at a glance — mitigated by always-visible 1-line significance preview.                                                               |
| 3   | Unified interaction on mobile and desktop               | §8         | User requested cross-platform durability. One mental model; one component; less test surface.                                                                                                                   | Old mobile pattern (tap row → navigate directly) gone. Replaced by tap → expand → optional "Open signal". Slightly more taps to reach detail page but keeps scan context. |
| 4   | Per-signal temporal chip                                | §5.1.5     | Executives need to know "is this new to me?" without cross-referencing brief timestamp.                                                                                                                         | Adds one more element per card (~20px). Offset by summary removal.                                                                                                        |
| 5   | Source diversity indicator                              | §5.1.6     | "5 sources" alone hides whether coverage is 5 outlets or 1 outlet × 5 pieces. Diversity is a credibility signal.                                                                                                | Additional AI/ingestion work to compute; requires source grouping by domain.                                                                                              |
| 6   | Inline per-signal risk pill ("⚠ Watch")                 | §5.1.7     | Risk surfacing moved from summary LOOK AHEAD row to signal-level cue. Risk appears where the risk is, not as a separate abstraction.                                                                            | AI must flag risk per signal reliably. Unflagged risk = missed signal. Mitigated by design: risk pill is additive, not required.                                          |
| 7   | Tighter BLUF writing guidance for titles + significance | §6         | With no summary, signal cards carry the full BLUF weight. Headline-style titles and active-voice significance improve consumption.                                                                              | Requires AI prompt tuning. Handled separately.                                                                                                                            |
| 8   | Brief header: AI topic label over raw user prompt       | §4.1       | Current title echoes the user's natural-language setup ("Track what the latest technology is available for..."). A concise topic label ("AI-Assisted Video Generation") is stronger at-a-glance identification. | Requires AI to synthesize a topic label at brief-creation or ingestion time. Falls back to user prompt if label is absent.                                                |

---

## 1. Context & Problem

### User need

Executives with a pre-configured brief need, in 5–8 seconds:

1. Confirmation they're on the right brief (topic orientation)
2. The most important development since last check (BLUF)
3. Whether action is needed, and what action
4. A scannable index of everything else covered
5. The ability to drill into any signal for depth

**Current failure modes (v1):**

- "Executive Summary" block dominates the fold. Ratio of summary-pixels : signal-pixels above the fold on a 900px laptop is roughly 2:1. This is backwards: the brief IS the signals, not the summary.
- The summary inescapably restates HIGH IMPACT. Reader processes the same development twice.
- Lesser signals (UPDATES) are visually weighted equally to HIGH IMPACT below the fold — the tier hierarchy degrades the further you scroll.
- No per-signal temporal cue. Reader can't tell a 3-hour-old development from a 3-day-old one without cross-referencing the brief timestamp.

### What this design must do

- Place the **most important signal** above the fold with full BLUF context (title + significance + action).
- Let the user **scan the entire brief** (4–10 signals) above or just below the fold, on both desktop and mobile.
- Preserve **drill-down to signal detail** as a first-class affordance.
- Make the **shared-brief experience** (anonymous viewing) fully self-contained without the crutch of a summary.

---

## 2. Research Foundation

### Briefing-format conventions (applied)

| Source                                                                                                                         | Pattern                                                                 | How we apply it                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [Axios Smart Brevity](https://www.axios.com/about/smartbrevity)                                                                | No meta-summary. Each item: headline + "Why it matters" line + context. | Our signal card = title + significance + (HIGH IMPACT) action. No summary above. |
| [Morning Brew cheat sheet](https://www.newsletterexamples.co/p/want-to-design-a-morning-brew-style-email-here-s-a-cheat-sheet) | Stories ordered by importance. Top story = TL;DR.                       | HIGH IMPACT tier = above-the-fold TL;DR. No extra summary needed.                |
| [Reuters Daily Briefing](https://www.reuters.com/newsletters/)                                                                 | Headlines list with sub-headers.                                        | UPDATES collapsed rows follow this pattern.                                      |
| [CIA President's Daily Brief convention](https://www.cia.gov/readingroom/collection/presidents-daily-brief)                    | Per-item BLUF. No cross-item synthesis.                                 | Each signal card is a mini PDB item.                                             |
| [Bloomberg Terminal design](https://www.bloomberg.com/company/stories/how-bloomberg-terminal-ux-designers-conceal-complexity/) | High-density headlines; drill to detail.                                | Signal list aims for Bloomberg density without visual noise.                     |

### UX research (applied)

- **[NN/g Information Scent](https://www.nngroup.com/articles/information-scent/)**: Preview snippets beat titles alone for triage. UPDATES rows therefore include a 1-line significance preview when collapsed, not just titles.
- **[NN/g Accordions on Desktop](https://www.nngroup.com/articles/accordions-on-desktop/)** & **[Accordions on Mobile](https://www.nngroup.com/articles/mobile-accordions/)**: Inline accordions are effective when the visible label carries enough information scent. Our row preview (title + 1-line synthesis + source + temporal chip) meets that bar.
- **[NN/g Text Scanning Patterns 2024](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)**: "Layer cake" pattern (bold headings + skim body) for content-heavy pages. HIGH IMPACT cards use this by default; expanded UPDATES rows replicate it.
- **[NN/g Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)**: Show what's needed to decide; defer the rest. Collapsed UPDATES honor this; explicit "Open signal →" link defers depth without hiding it.
- **[Contentsquare 2024 Digital Experience Benchmark](https://contentsquare.com/insights/digital-experience-benchmark/)**: ~50% of users never scroll past the mid-page. Placing 3–4 signals (including HIGH IMPACT) above the fold puts a complete triage picture into the no-scroll zone for the first time.
- **[WCAG 2.5.5 Target Size](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html)**: Expandable rows must meet 44px minimum tap target on mobile. Our collapsed row is 72px (padding included).
- **[NN/g Accordion Icons](https://www.nngroup.com/articles/accordion-icons/)**: Chevron signifier is strongest; rotates to indicate state. We use a right-chevron that rotates to down-chevron on expand.
- **[Hick's Law](https://lawsofux.com/hicks-law/)**: Every additional visible decision prolongs reaction. Removing the redundant summary ACTION row + collapsing UPDATES cuts visible decision points roughly in half.

### Product-philosophy alignment

- **Core-design-philosophy §5 (Layout follows purpose)**: Triage pages use single-column. Retained.
- **§6 (Remove redundant data aggressively)**: Dropping the summary directly executes this principle.
- **§7 (Visual hierarchy)**: Amber for attention/risk; HIGH IMPACT accent bar; muted UPDATES header. Retained and reinforced.
- **§9 (Synthesized over raw)**: Per-signal significance must stay synthesized. Reinforced by writing guidance.

---

## 3. User Flow

### Authenticated flow

1. User navigates from `/briefs` → signal list → brief delivery at `/brief/[id]`.
2. **Header** (~140–170px) confirms topic, freshness, scope. User scans for "is this the brief I want?"
3. **HIGH IMPACT signal card** (~180px): user reads title → significance → action in under 10 seconds. This is the BLUF for "what matters today."
4. **UPDATES rows** (collapsed, ~60–72px each): user scans titles + 1-line synthesis + temporal chips. Decides which (if any) to expand.
5. On tap/click of a collapsed UPDATES row → inline expansion reveals full significance + action (if any) + "Open signal →" link. Scroll context preserved.
6. On "Open signal →" or click on HIGH IMPACT card body → navigate to `/signal/[id]?briefId=...` for full detail (SITUATION, IMPACT, OUTLOOK, sources).
7. Back-link returns to `/briefs`.

### Anonymous (shared-link) flow

1. User lands on `/brief/[id]` via shared URL.
2. Header shows "Shared Brief" badge + Sign Up / Sign In buttons inline (no back link — origin unknown).
3. Same signal list experience. Full content visible (Show-Don't-Gate principle).
4. Inline CTA appears after the 2nd signal (between HIGH IMPACT and UPDATES, or after 2nd UPDATES if no HIGH IMPACT).
5. Bottom CTA after last signal.
6. Click on any signal → signup funnel with returnUrl.

### Risk surfacing within the flow

- Signals flagged with risk (deadline, compliance, contradiction, outlier) display inline amber "⚠ Watch" pill in the row/card header.
- No separate risk panel. Risk cue travels with the signal. When reader encounters the risky signal in scanning flow, the pill is the signal that "something needs attention here."

---

## 4. Page Structure

### 4.1 Brief Header

**Layout** (unchanged structure, refined content):

```
┌──────────────────────────────────────────────────────────┐
│ ← Back to My Briefs                         [Share]     │   (auth) OR [Sign Up] [Sign In] (anon)
│                                                          │
│ [Shared Brief badge]  (anonymous only)                   │
│                                                          │
│ AI-Assisted Video Generation                             │   ← AI topic label (text-2xl font-bold)
│ Tracking: Track what the latest technology is available… │   ← User prompt (text-xs muted, line-clamp-1)
│ Wednesday, April 22, 2026 · 1:34 PM                      │   ← Absolute timestamp
│                                                          │
│ 4 signals · 12 sources · 7 outlets · Manual              │   ← Metrics row
└──────────────────────────────────────────────────────────┘
```

**Key additions:**

- **AI topic label** replaces user-prompt-as-title. The AI emits a 2–6 word topic label at brief creation/ingestion. Fallback: if no label exists, use the user prompt.
- **Tracking: [prompt]** as muted subtitle (`text-xs text-muted-foreground line-clamp-1`). Lets power users verify what the brief is actually tracking without dominating the header.
- **Outlet count** added to metrics ("7 outlets") — reveals source diversity at brief level.

**Layout change**: Back-link and Share button move to a single inline utility row above the title. Saves ~30px vertical.

**Responsive behavior**: unchanged — metrics wrap on mobile; Share button moves below metrics when width is insufficient.

### 4.2 Executive Summary — REMOVED

The 4-row Executive Summary block from v1 is deleted entirely. No replacement UI above the signal list.

**Reasoning (from §1):** irreducible redundancy with HIGH IMPACT signal, dishonest scope across multi-signal briefs, disproportionate consumption of the fold. Removal follows Axios / Morning Brew / Reuters / Bloomberg / CIA PDB convention.

**What happens to each former summary field:**

| Former field             | Where it lives now                                               | Reasoning                                                                                                   |
| ------------------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| BOTTOM LINE              | HIGH IMPACT signal title + significance                          | The BOTTOM LINE was always a restatement of the #1 signal. It IS the signal now.                            |
| WHY IT MATTERS (bullets) | Per-signal `significance` prose                                  | Per-signal WHY is more honest than cross-signal synthesis. Bullets deprecated.                              |
| ACTION NEEDED            | HIGH IMPACT signal's `action` row                                | ACTION was already duplicated at card level. Kept at card level only.                                       |
| LOOK AHEAD               | Per-signal "⚠ Watch" pill + signal detail page's OUTLOOK section | Forward-looking info lives where the forward-looking signal actually is, not in a cross-signal abstraction. |

### 4.3 Signal List — HIGH IMPACT section

```
┌─────────────────────────────────────────────────────────┐
│ │HIGH IMPACT                                             │   (tier label, amber)
│ └─────────────────────────────────────────────────────── │
│ ┌───────────────────────────────────────────────────────┐│
│ │▌ Today · ⚠ Watch                    5 src · 3 outlets ││   ← NEW: temporal + risk + source diversity
│ │▌                                                      ││
│ │▌ Adobe ships commercially-safe Firefly video model,   ││   ← Headline-style title
│ │▌ expands enterprise APIs                              ││
│ │▌                                                      ││
│ │▌ New Firefly Video Model is publicly offered as a     ││   ← Significance (2–3 lines, active voice)
│ │▌ commercially-safe beta alongside Generative Extend   ││
│ │▌ APIs — Adobe's first production-safe video model.    ││
│ │▌                                                      ││
│ │▌ ─────────────────────────────────────────────────── ││
│ │▌ ACTION  Have Instructional Design lead + IT review   ││   ← Action row (amber label)
│ │▌         Firefly's beta workflow; pilot with 1–2      ││
│ │▌         teams using the web app.                     ││
│ └───────────────────────────────────────────────────────┘│
│                                                         │
└─────────────────────────────────────────────────────────┘
```

**Tier label:** `│ HIGH IMPACT` with amber left-bar accent and uppercase tracked type. Displayed only when a HIGH IMPACT tier exists. Retained from v1.

**HIGH IMPACT card anatomy (fully specified):**

| Element                     | Position                                 | Purpose                                                            | Retained from v1?                         |
| --------------------------- | ---------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------- |
| Amber left accent bar (4px) | Container left edge                      | Tier cue                                                           | Retained                                  |
| Temporal chip               | Top-left of card header                  | "Today" / "Yesterday" / "Nd ago" at a glance                       | **NEW**                                   |
| Risk pill ("⚠ Watch")       | Right of temporal chip (when applicable) | Flags signals with deadline/risk content                           | **NEW**                                   |
| Source badge                | Top-right of card header                 | "5 sources · 3 outlets" (count + diversity)                        | **Enhanced** (diversity added)            |
| Title                       | Below header row                         | Headline-style AI-generated; text-base font-semibold; line-clamp-2 | Retained (guidance tightened)             |
| Significance                | Below title                              | 2–3 line synthesized prose; active voice                           | Retained (guidance tightened)             |
| Hairline divider            | Below significance                       | Visual separator before ACTION                                     | Retained                                  |
| ACTION row                  | Below divider                            | Label ("ACTION", amber) + concrete action                          | Retained                                  |
| Optional: Watch-for line    | Below ACTION                             | 1-line forward-looking cue, when present                           | **NEW** (extracted from signal's outlook) |

**When multiple HIGH IMPACT signals exist:** each gets its own full card, stacked `space-y-3`. HIGH IMPACT is the "always-expanded" tier.

**Zero-HIGH-IMPACT briefs:** If a brief has no HIGH IMPACT signals (rare but possible), the first UPDATES signal auto-expands inline so the user still sees one synthesized signal without interaction. All others remain collapsed.

### 4.4 Signal List — UPDATES section

```
┌─────────────────────────────────────────────────────────┐
│ UPDATES                                                 │   (tier label, muted)
│ ────────                                                │
│ ┌───────────────────────────────────────────────────────┐│
│ │ Adobe adds new Firefly video tools, Generative       ▸││   ← Collapsed row (chevron right)
│ │ Extend beta, and enterprise APIs                      ││
│ │ Adobe unlocks Firefly Video Model for unlimited       ││   ← 1-line significance preview (line-clamp-1)
│ │ generations, introduces Generative Extend for…        ││
│ │ Today · 4 src · 3 outlets                             ││   ← Temporal + source meta
│ └───────────────────────────────────────────────────────┘│
│ ┌───────────────────────────────────────────────────────┐│
│ │ Runway Gen-4.5 motion quality & world-model research ▸││
│ │ Runway's Gen-4.5 emphasizes motion quality and…       ││
│ │ Yesterday · 3 src · 2 outlets                         ││
│ └───────────────────────────────────────────────────────┘│
│ ┌───────────────────────────────────────────────────────┐│
│ │ Helios long-video research and Sora watermark plans  ▾││   ← EXPANDED state
│ │ Helios researches longer video generation techniques  ││
│ │ while OpenAI plans Sora shutdown/watermark changes.   ││
│ │ 2d ago · 2 src · 2 outlets                            ││
│ │                                                       ││
│ │ Research labs continue to publish longer-video and    ││   ← Full significance (when expanded)
│ │ watermarking techniques. Sora plans may affect        ││
│ │ downstream enterprise compliance tooling.             ││
│ │                                                       ││
│ │ ACTION  Monitor Sora watermark enforcement timeline   ││   ← Action row if present
│ │                                                       ││
│ │                             Open signal →             ││   ← Explicit detail-page link
│ └───────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

**Tier label:** `UPDATES` (uppercase, muted foreground). Displayed only when UPDATES tier exists AND a HIGH IMPACT tier also exists. In an all-UPDATES brief, the tier label is suppressed (flat list).

**Collapsed row anatomy:**

| Element                | Position             | Purpose                                         |
| ---------------------- | -------------------- | ----------------------------------------------- |
| Title                  | Top of row           | Signal title, single line (`line-clamp-1`)      |
| Chevron                | Right edge           | Indicates expandable; rotates on expand         |
| Significance preview   | Below title          | First ~1 line of significance (`line-clamp-1`)  |
| Meta row               | Bottom of row        | Temporal chip · source count · outlet diversity |
| Risk pill (if flagged) | Adjacent to meta row | Amber "⚠ Watch" when AI flags risk              |

**Row height:** ~72px collapsed (meets WCAG 44px minimum and provides touch-comfortable spacing on mobile).

**Expanded state:**

When a row is expanded, the content below the meta row replaces collapsed state with:

| Element                 | Position                                   |
| ----------------------- | ------------------------------------------ |
| Full significance       | Below meta row, full prose                 |
| ACTION row (if present) | Below significance, hairline divider above |
| "Open signal →" link    | Bottom-right, accent color                 |

Expanded row height: ~180–240px depending on content. Inline accordion — no navigation, scroll context preserved.

**Expansion behavior:**

- Click/tap anywhere on the collapsed row → expands.
- Click/tap on row header area while expanded → collapses.
- Click on "Open signal →" link → navigates to `/signal/[id]?briefId=...` (does NOT collapse; user leaves the page).
- Only ONE row expanded at a time by default (accordion behavior). Expanding a new row collapses the prior. This prevents unbounded vertical growth and respects [NN/g accordion guidance](https://www.nngroup.com/articles/accordions-on-desktop/) on single-expansion for content focus.
- Keyboard: `Enter` / `Space` on focused row toggles expansion; `Tab` moves to next row when collapsed OR to "Open signal →" link when expanded.

### 4.5 Inline CTA (Anonymous Only)

Unchanged placement logic from v1:

- After the 2nd signal in the list (HIGH IMPACT #2, or UPDATES #1 if only 1 HIGH IMPACT, etc.).
- If brief has fewer than 3 signals, placed after the last signal.
- Style unchanged: dashed-border insert with "See more briefs like this" CTA.

### 4.6 Bottom CTA (Anonymous Only)

Unchanged from v1. Persuasive block with tracker description context + sign-up CTA.

### 4.7 Empty State

Unchanged from v1. Helpful, non-apologetic copy. Different variants for authenticated vs anonymous.

---

## 5. UI Specifications

### 5.1 HIGH IMPACT Card

**5.1.1 Container**

- `Card` from shadcn/ui with `rounded-md border border-border shadow-sm`
- `p-4 sm:p-5`
- Amber left bar: `border-l-4 border-highlight`
- Click target: entire card (outside ACTION action text) is a link to `/signal/[id]?briefId=...`
- Hover: `transition-shadow hover:shadow-md`
- Focus-visible: `focus-visible:ring-2 focus-visible:ring-ring/50`

**5.1.2 Card header row**

Flex row (`flex items-center gap-2 flex-wrap mb-2`):

- Temporal chip (left)
- Risk pill (conditional, adjacent to temporal)
- Spacer (`flex-1`)
- Source badge (right)

**5.1.3 Temporal chip**

- Typography: `text-xs font-medium text-muted-foreground`
- Content: `"Today"`, `"Yesterday"`, `"Nd ago"` (≤ 7 days), `"Mon Apr 14"` (≥ 7 days)
- No border / no background — plain text
- Calculated client-side from `signal.publishedAt` (or ingestion time if unavailable)

**5.1.4 Title**

- Typography: `text-base font-semibold leading-snug text-foreground`
- Clamp: `line-clamp-2`
- Spacing: `mb-2`
- Writing guidance: headline-style (active verb, concrete subject). AI prompt: "Write in news-headline style: lead with the actor, use active voice, 8–16 words, avoid hedging."

**5.1.5 Significance**

- Typography: `text-sm leading-relaxed text-muted-foreground`
- Spacing: `mb-3`
- Writing guidance: 2–3 sentences, active voice, synthesized not listed. AI prompt: "In 2–3 sentences, state what changed and why it matters to a time-poor executive. Active voice. No bullets. No hedging modifiers."

**5.1.6 Source badge**

- Component: `Badge variant="secondary"`
- Typography: `text-xs font-medium`
- Content: `"5 sources"` when outlet count equals source count; `"5 sources · 3 outlets"` when outlet count < source count
- Outlet count = unique `source.domain` hostnames
- Fallback: if outlet metadata missing, show `"5 sources"` only

**5.1.7 Risk pill (conditional)**

- Component: inline pill `bg-highlight/10 text-highlight text-xs font-medium px-2 py-0.5 rounded-md`
- Content: `"⚠ Watch"` (U+26A0 or Lucide `AlertTriangle size-3`)
- Show only when AI flags `signal.riskFlag === true` with associated `signal.riskReason` (shown as `title` attribute for tooltip)
- Never show for signals without risk — additive, never forced

**5.1.8 ACTION row**

- Container: `flex items-start gap-2 mt-3 pt-3 border-t border-border/50`
- Label: `text-xs font-semibold uppercase tracking-wider text-highlight` ("ACTION")
- Content: `text-sm text-foreground` — concrete, names roles/teams where possible
- Writing guidance: imperative voice, ≤ 20 words, names a role. AI prompt: "Write a concrete action naming who should do what. Imperative voice. Name the role or team. ≤ 20 words."

**5.1.9 Optional Watch-For line**

- Container: `flex items-start gap-2 mt-2` (no divider)
- Label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground` ("WATCH FOR")
- Content: `text-sm text-muted-foreground italic` — forward-looking signal
- Shown only when `signal.watchFor` exists AND signal is HIGH IMPACT

### 5.2 UPDATES Collapsed Row

**5.2.1 Container (collapsed)**

- `Card` with `rounded-md border border-border` (no left accent)
- `p-3 sm:p-4`
- Cursor: `pointer`
- Hover: `hover:bg-muted/30 transition-colors`
- Focus-visible: `focus-visible:ring-2 focus-visible:ring-ring/50`
- Role: `button`, `aria-expanded="false"`, `aria-controls="signal-{id}-details"`

**5.2.2 Collapsed row layout**

```
┌────────────────────────────────────────────────────────┐
│ Title line (text-sm font-medium, line-clamp-1)       ▸│
│ Significance preview (text-xs muted, line-clamp-1)    │
│ Temporal · 3 src · 2 outlets   [⚠ Watch if flagged]   │
└────────────────────────────────────────────────────────┘
```

Grid structure:

- `grid grid-cols-[1fr_auto] gap-2 items-start`
- Text column (left): title / significance preview / meta row stacked with `gap-1`
- Chevron (right): `ChevronRight size-4 text-muted-foreground self-center`, rotates 90° on expand

**5.2.3 Expanded state**

- Container: same card; `aria-expanded="true"`; chevron rotates
- Additional content appears below meta row with `border-t border-border/30 mt-3 pt-3`
- Full significance: `text-sm leading-relaxed text-foreground`
- ACTION row (conditional): same styling as HIGH IMPACT ACTION row
- "Open signal →" link: bottom-right, `text-sm font-medium text-accent hover:underline`, aria-label "Open full signal detail page"

**5.2.4 Meta row typography**

- `text-xs text-muted-foreground`
- Separators: `·` with `text-muted-foreground/50`
- Risk pill inline at end when applicable

**5.2.5 Expansion animation**

- `150ms ease-out`
- `transition-all` on max-height and opacity
- `prefers-reduced-motion: reduce` → instant toggle (no animation)

**5.2.6 Accordion behavior (one-at-a-time)**

- State managed at list level (parent component owns `expandedId`)
- Opening a new row collapses the previously opened row
- Collapsing the currently open row leaves all collapsed (null state)
- HIGH IMPACT cards are independent — not part of the accordion; always fully visible

### 5.3 Tier Section Headers

**5.3.1 HIGH IMPACT header**

- Layout: `flex items-center gap-2 mb-3`
- Inner container: `border-l-2 border-highlight pl-2`
- Label: `text-xs font-semibold uppercase tracking-wider text-highlight` ("High Impact")
- Shown only when `highImpact.length > 0 && updates.length > 0`

**5.3.2 UPDATES header**

- Wrapper: `mb-3 mt-8` (top margin only when HIGH IMPACT preceded it)
- Label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground` ("Updates")
- Shown only when both tiers present; suppressed in all-UPDATES briefs (flat list)

### 5.4 Brief Header

**5.4.1 Utility row (top)**

- Flex: `flex items-center justify-between mb-3`
- Left: Back link (authenticated) OR nothing (anonymous)
- Right: Share button (authenticated) OR Sign Up / Sign In buttons (anonymous)
- Back link typography: `text-sm font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5` with `ArrowLeft size-4`

**5.4.2 Shared Brief badge (anonymous only)**

- `Badge variant="secondary"` with `bg-primary/10 text-primary`
- `mb-2`
- Content: "Shared Brief"

**5.4.3 Topic label (title)**

- Typography: `text-2xl font-bold tracking-tight text-foreground`
- Clamp: `line-clamp-2`
- Content: `brief.topicLabel || brief.trackerTitle` (fallback to raw prompt if no label)

**5.4.4 Tracking subtitle (conditional)**

- Shown only when `brief.topicLabel` differs from `brief.trackerTitle`
- Typography: `text-xs text-muted-foreground mt-0.5`
- Format: `"Tracking: {brief.trackerTitle}"`
- Clamp: `line-clamp-1`

**5.4.5 Timestamp**

- Typography: `text-sm text-muted-foreground mb-3`
- Format: `"Wednesday, April 22, 2026 · 1:34 PM"` (absolute — matches v1)

**5.4.6 Metrics row**

- Layout: `flex items-center gap-1.5 text-sm text-muted-foreground flex-wrap`
- Content: `"4 signals · 12 sources · 7 outlets · Manual"`
- Separators: `·` with `text-muted-foreground/50`
- When `outletCount === sourceCount`, omit the outlets token (no new info)

### 5.5 Container

- Page container: `max-w-3xl mx-auto px-4 py-6` (unchanged)
- Section spacing: `space-y-3` between cards; `mt-8` between HIGH IMPACT section and UPDATES section (unchanged)

---

## 6. Content Strategy

### 6.1 What lives where

| Data                  | HIGH IMPACT card | UPDATES row (collapsed) | UPDATES row (expanded) | Signal detail page                    |
| --------------------- | ---------------- | ----------------------- | ---------------------- | ------------------------------------- |
| Title                 | ✓                | ✓                       | ✓                      | ✓                                     |
| Temporal chip         | ✓                | ✓                       | ✓                      | ✓ (absolute timestamp)                |
| Risk pill             | ✓ (when flagged) | ✓ (when flagged)        | ✓                      | ✓ (expanded to full risk section)     |
| Source count          | ✓                | ✓                       | ✓                      | Full source list                      |
| Outlet diversity      | ✓                | ✓                       | ✓                      | Full source list (with domains)       |
| Significance (1-line) | —                | ✓                       | —                      | —                                     |
| Significance (full)   | ✓                | —                       | ✓                      | Replaced by SITUATION/IMPACT sections |
| Action                | ✓                | —                       | ✓ (if present)         | ✓ (expanded action items)             |
| Watch-for (1-line)    | ✓ (when present) | —                       | —                      | ✓ (OUTLOOK section)                   |
| Raw facts             | —                | —                       | —                      | ✓ (SITUATION section)                 |
| Full sources          | —                | —                       | —                      | ✓                                     |

### 6.2 Writing guidance for AI-generated content

**Title (all signals):**

- News-headline style: active verb + concrete subject + specific object
- 8–16 words target
- Avoid hedging modifiers ("possibly", "may", "could") unless the signal itself is speculative
- Avoid buzzwords (smart, revolutionary, AI-powered, etc.)

**Significance (all signals):**

- 2–3 sentences
- Lead with the impact-carrying verb ("Adobe ships…" not "Firefly Video Model is now available…")
- Synthesize — no bullets; no raw facts
- Include one concrete consequence for the user's vertical when extractable

**Action (HIGH IMPACT only; optional on UPDATES):**

- Imperative voice
- Names a role/team ("Legal review…", "IT + Instructional Design…")
- ≤ 20 words
- Concrete — "begin gap analysis" not "consider reviewing"

**Watch-for (HIGH IMPACT only, conditional):**

- 1 line
- Forward-looking — names a signal to monitor
- Extracted from signal's OUTLOOK section when signal-level outlook exists

**Topic label (brief header):**

- 2–6 words
- Noun phrase, not a question or instruction
- Derived at brief-creation or ingestion; cached on `briefConfig`

### 6.3 Risk surfacing rules

- Signal gets `riskFlag: true` when AI detects:
  - Deadline language (Q\_ 2026, by [date], within N weeks)
  - Compliance / regulatory language (SEC, EU, GDPR, etc.)
  - Contradiction between sources (≥2 sources with conflicting claims)
  - Outlier signal (only 1 source, or 1 source contradicts many)
- Every `riskFlag: true` signal must have `riskReason: string` (shown on hover/focus for accessibility)
- Risk is additive — never required. A brief with zero risk pills is valid.

### 6.4 Progressive disclosure logic

| Context                        | State                                        | Why                                                          |
| ------------------------------ | -------------------------------------------- | ------------------------------------------------------------ |
| Page load                      | HIGH IMPACT fully visible; UPDATES collapsed | Most users need HIGH IMPACT first; UPDATES by choice         |
| No HIGH IMPACT in brief        | First UPDATES row auto-expanded              | Empty fold would feel broken; first signal deserves the spot |
| User tap UPDATES row           | Expand; collapse any previously expanded     | One-at-a-time prevents unbounded growth                      |
| User tap "Open signal →"       | Navigate to detail page                      | Explicit drill-down affordance                               |
| User tap HIGH IMPACT card body | Navigate to detail page                      | Entire HIGH IMPACT card is the link                          |

---

## 7. Anonymous vs Authenticated Variants

### Shared architecture

One component, `viewContext` prop discriminator:

```typescript
type BriefViewContext =
  | { mode: "authenticated"; onBack: () => void }
  | { mode: "anonymous" };
```

### Differences

| Element              | Authenticated                      | Anonymous                                         |
| -------------------- | ---------------------------------- | ------------------------------------------------- |
| Back link            | "← Back to My Briefs"              | Hidden                                            |
| Auth buttons         | Hidden                             | "Sign Up" + "Sign In" in utility row              |
| Shared Brief badge   | Hidden                             | Visible above title                               |
| Share button         | Visible in utility row             | Hidden                                            |
| Signal cards         | Click → `/signal/[id]?briefId=...` | Click → signup funnel with `returnUrl`            |
| "Open signal →" link | Visible when expanded              | Visible when expanded, routes through signup gate |
| Inline CTA           | Hidden                             | After 2nd signal                                  |
| Bottom CTA           | Hidden                             | After last signal                                 |

### Show-Don't-Gate

All signal content (titles, significance, actions, temporal chips, source badges, watch-for lines) is visible to anonymous users. Only **interactive state-requiring actions** trigger sign-up.

---

## 8. Mobile Responsive Behavior

### Design principle: durable across platforms

The v2 design uses **a single interaction model for desktop and mobile**, adjusting only density and padding at breakpoints. This was a user-directed constraint.

### Desktop (≥768px)

| Element                       | Spec                                   |
| ----------------------------- | -------------------------------------- |
| Page padding                  | `px-4 py-6`                            |
| HIGH IMPACT card padding      | `p-5`                                  |
| UPDATES collapsed row padding | `p-4`                                  |
| UPDATES expanded row padding  | `p-4 pb-4` (content border-top inside) |
| Section spacing               | `space-y-3`                            |
| Tier section gap              | `mt-8`                                 |
| Chevron size                  | `size-4`                               |
| Metrics row                   | Single line, flex-wrap                 |

### Mobile (<768px)

| Element                       | Spec                                                         |
| ----------------------------- | ------------------------------------------------------------ |
| Page padding                  | `px-4 py-4`                                                  |
| HIGH IMPACT card padding      | `p-4`                                                        |
| UPDATES collapsed row padding | `p-3`                                                        |
| UPDATES expanded row padding  | `p-3 pb-3`                                                   |
| Section spacing               | `space-y-2` (tighter)                                        |
| Tier section gap              | `mt-6`                                                       |
| Chevron size                  | `size-4` (unchanged — 4px matters less than 16px in density) |
| Tap target                    | Full card surface ≥ 72px (WCAG AAA exceeded)                 |
| Metrics row                   | Flex-wrap to 2 lines when needed                             |
| Header utility row            | Flex-wrap: back link and auth buttons stack if needed        |

### Touch interaction

- **HIGH IMPACT card**: tap anywhere → navigate to signal detail (unchanged from desktop click behavior)
- **UPDATES collapsed row**: tap anywhere → expand-in-place (accordion)
- **UPDATES expanded row**: tap header area → collapse; tap "Open signal →" link → navigate
- No hover states on mobile — focus-visible ring on keyboard (external keyboard users); tap feedback handled by native touch styling
- Minimum tap target: 72px (collapsed row), meets WCAG 2.5.5 Level AAA

### Breakpoint summary

| Viewport | HIGH IMPACT card                             | UPDATES row               | Interaction       | Summary block |
| -------- | -------------------------------------------- | ------------------------- | ----------------- | ------------- |
| ≥768px   | Full card with all elements                  | Collapsed → tap to expand | Click/tap unified | **None**      |
| <768px   | Full card with all elements (padded tighter) | Collapsed → tap to expand | Tap unified       | **None**      |

### Why no mobile-specific pattern (departure from v1)

V1's prior design shipped a mobile-specific compact headline list that navigated directly to the signal detail page on tap. That pattern had two drawbacks:

1. **Two mental models** (desktop cards vs mobile list) — inconsistent across devices.
2. **Destroyed scroll context** — tap → full-page navigation means returning to the brief loses scroll position.

The v2 unified accordion pattern preserves scroll context on both platforms and gives mobile users the same in-place triage experience as desktop.

---

## 9. Verification Checklist

### Structural

1. **Brief header**
   - [ ] Topic label renders as title when `brief.topicLabel` is present
   - [ ] "Tracking: [prompt]" subtitle renders when label differs from prompt
   - [ ] Absolute timestamp format: `"Wednesday, April 22, 2026 · 1:34 PM"`
   - [ ] Metrics row: `"N signals · N sources · N outlets · {cadence}"`
   - [ ] Outlets token omitted when `outletCount === sourceCount`

2. **Executive Summary block**
   - [ ] Not rendered. Component removed. Search codebase for `ExecutiveSummary` confirms no usages remain on the brief page.

3. **Signal list — HIGH IMPACT**
   - [ ] Tier header renders only when both HIGH IMPACT and UPDATES exist
   - [ ] Amber left-bar accent (`border-l-4 border-highlight`)
   - [ ] Card header includes: temporal chip + (optional) risk pill + source badge
   - [ ] Title renders with `line-clamp-2`
   - [ ] Significance renders below title
   - [ ] ACTION row renders below hairline divider when action exists
   - [ ] Watch-for line renders below ACTION when watch-for exists
   - [ ] Entire card is a link to `/signal/[id]?briefId=...`

4. **Signal list — UPDATES**
   - [ ] Tier header renders only when both tiers exist; suppressed in all-UPDATES briefs
   - [ ] Collapsed row shows: title + 1-line significance preview + meta row + chevron
   - [ ] Tap expands; chevron rotates 90°
   - [ ] Expanded row shows: full significance + action (if present) + "Open signal →" link
   - [ ] Only one row expanded at a time (accordion behavior)
   - [ ] "Open signal →" navigates to detail page; does not collapse

5. **Zero HIGH IMPACT edge case**
   - [ ] First UPDATES row auto-expands when no HIGH IMPACT signals exist
   - [ ] All other UPDATES remain collapsed

### Interaction

6. **Expand/collapse**
   - [ ] Click/tap anywhere on collapsed row expands it
   - [ ] Click/tap on row header while expanded collapses it
   - [ ] Opening a new row collapses the previously open one
   - [ ] Keyboard: `Enter`/`Space` toggles; `Tab` moves between rows
   - [ ] Focus-visible ring on all interactive elements
   - [ ] `aria-expanded` and `aria-controls` wired correctly

7. **Navigation**
   - [ ] HIGH IMPACT card body → `/signal/[id]?briefId=...`
   - [ ] "Open signal →" link → `/signal/[id]?briefId=...`
   - [ ] Back link (authenticated) → `/briefs`
   - [ ] Back link not rendered for anonymous mode
   - [ ] Share button not rendered for anonymous mode

### Visual

8. **Typography**
   - [ ] Brief title: `text-2xl font-bold tracking-tight`
   - [ ] HIGH IMPACT signal title: `text-base font-semibold leading-snug`
   - [ ] UPDATES title: `text-sm font-medium`
   - [ ] Significance: `text-sm leading-relaxed text-muted-foreground`
   - [ ] Section labels: `text-xs font-semibold uppercase tracking-wider`
   - [ ] Meta rows: `text-xs text-muted-foreground`

9. **Color semantics**
   - [ ] Amber (`text-highlight`) used only for: HIGH IMPACT accent bar, HIGH IMPACT tier label, ACTION label, risk pill
   - [ ] No red — red reserved for destructive/error
   - [ ] Primary color used only for interactive elements (links, CTAs)
   - [ ] Muted-foreground used for all secondary/structural text

### Accessibility

10. **WCAG compliance**
    - [ ] All text meets 4.5:1 contrast (AA)
    - [ ] All UI components meet 3:1 contrast (AA)
    - [ ] Tap targets ≥ 44px on mobile (WCAG 2.5.5)
    - [ ] Focus indicators visible on all interactive elements
    - [ ] `aria-label` on icon-only elements (chevron, Share button when icon-only)
    - [ ] Risk pill has `aria-label` with `riskReason` when displayed
    - [ ] `prefers-reduced-motion: reduce` disables expand animation

### Responsive

11. **Desktop (≥768px)**
    - [ ] HIGH IMPACT card padding `p-5`
    - [ ] UPDATES row padding `p-4`
    - [ ] Page container `max-w-3xl mx-auto`

12. **Mobile (<768px)**
    - [ ] HIGH IMPACT card padding `p-4`
    - [ ] UPDATES row padding `p-3`
    - [ ] Page container full width with `px-4`
    - [ ] Metrics row wraps to 2 lines when needed
    - [ ] Header utility row stacks when needed
    - [ ] Same interaction model as desktop (expand-in-place; no navigate-on-tap)

### Content

13. **AI-generated content quality**
    - [ ] Titles follow headline-style guidance (active verb, 8–16 words, no hedging)
    - [ ] Significance synthesized, not bulleted, active voice
    - [ ] Actions are imperative, name a role, ≤ 20 words
    - [ ] Watch-for is 1 line forward-looking
    - [ ] Topic label is 2–6 word noun phrase

14. **Risk flagging**
    - [ ] `riskFlag: true` signals display "⚠ Watch" pill
    - [ ] Every flagged signal has `riskReason` attached (for tooltip/a11y)
    - [ ] Signals without risk display no pill (not a grey/disabled pill — nothing)

### Anonymous

15. **Show-don't-gate**
    - [ ] All signal content visible to anonymous users
    - [ ] Inline CTA placed after 2nd signal
    - [ ] Bottom CTA placed after last signal
    - [ ] Shared Brief badge visible above title
    - [ ] Clicking any signal routes through signup with `returnUrl`

---

## Dependencies & Implementation Notes

### Schema additions required

| Field                  | Type                            | Owner            | When emitted                                  |
| ---------------------- | ------------------------------- | ---------------- | --------------------------------------------- |
| `brief.topicLabel`     | `string \| undefined`           | AI pipeline      | At brief creation (ingestion/user submission) |
| `signal.publishedAt`   | `string (ISO) \| undefined`     | Source ingestion | Per signal                                    |
| `signal.sourceOutlets` | `string[]` (unique domain list) | Source ingestion | Per signal                                    |
| `signal.riskFlag`      | `boolean`                       | AI pipeline      | Per signal                                    |
| `signal.riskReason`    | `string \| undefined`           | AI pipeline      | When `riskFlag: true`                         |
| `signal.watchFor`      | `string \| undefined`           | AI pipeline      | Optional, HIGH IMPACT only                    |

Backward compatibility: when these fields are missing, UI falls back gracefully (no temporal chip → no chip; no risk flag → no pill; no outlets → show count only; no topic label → use raw prompt).

### Components to modify

| Component                                                   | Change                                                                        |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `src/components/brief/ExecutiveSummary.tsx`                 | Remove from render path (keep file until dead-code cleanup)                   |
| `src/components/preview/digest/DigestContentBodyV2.tsx`     | Remove `<ExecutiveSummary>` render                                            |
| `src/components/preview/digest/DigestDevelopmentCardV2.tsx` | Add temporal chip, source-diversity badge, risk pill, optional watch-for line |
| `src/components/preview/digest/DigestDevelopmentListV2.tsx` | Unify desktop + mobile: remove `md:` split; add accordion state hook          |
| `src/components/preview/digest/DigestMobileListItem.tsx`    | Deprecate / delete (replaced by unified accordion)                            |
| `src/components/brief/BriefPageHeader.tsx`                  | Add topic label rendering + tracking subtitle + outlets in metrics            |
| NEW: `src/components/brief/SignalRow.tsx`                   | Expandable accordion row for UPDATES                                          |

### AI prompt updates (separate engineering task)

- Add `topicLabel` generation at brief creation
- Add `publishedAt` extraction from source metadata
- Add `riskFlag` + `riskReason` classifier (heuristic or model-based)
- Strengthen title + significance + action writing guidance in Stage B2

---

## Research Sources

### Briefing format conventions

- [Axios Smart Brevity](https://www.axios.com/about/smartbrevity) — per-item "Why it matters", no meta-summary
- [Morning Brew cheat sheet — Newsletter Examples](https://www.newsletterexamples.co/p/want-to-design-a-morning-brew-style-email-here-s-a-cheat-sheet)
- [Reuters Daily Briefing](https://www.reuters.com/newsletters/) — headlines + sub-headers
- [CIA PDB convention — CIA Reading Room](https://www.cia.gov/readingroom/collection/presidents-daily-brief) — per-item BLUF, no cross-item synthesis
- [Bloomberg Terminal UX — Bloomberg](https://www.bloomberg.com/company/stories/how-bloomberg-terminal-ux-designers-conceal-complexity/)

### UX research

- [Information Scent — NN/g](https://www.nngroup.com/articles/information-scent/)
- [Accordions on Desktop — NN/g](https://www.nngroup.com/articles/accordions-on-desktop/)
- [Accordions on Mobile — NN/g](https://www.nngroup.com/articles/mobile-accordions/)
- [Accordion Icons — NN/g](https://www.nngroup.com/articles/accordion-icons/)
- [Text Scanning Patterns 2024 — NN/g](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- [Progressive Disclosure — NN/g](https://www.nngroup.com/articles/progressive-disclosure/)
- [Digital Experience Benchmark 2024 — Contentsquare](https://contentsquare.com/insights/digital-experience-benchmark/)
- [WCAG 2.5.5 Target Size](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html)
- [Hick's Law — Laws of UX](https://lawsofux.com/hicks-law/)

### Core philosophy alignment

- [core-design-philosophy.md](./core-design-philosophy.md) — §5 (layout), §6 (remove redundant data), §7 (visual hierarchy), §9 (synthesized over raw)
- [design-theme.md](./design-theme.md) — typography, color tokens, spacing scale
