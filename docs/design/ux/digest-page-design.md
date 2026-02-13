# Digest Page Redesign: UX/UI Design Document

**Status:** UX Design Phase
**Target Audience:** C-suite, company executives, decision makers, professionals, SMB owners
**Branch:** `feat/status-focused-trackers-page` (builds on existing work)

---

## Context & Problem

The current digest page (`/digest/[id]`) is a minimal feed view: a generic "Your Feed" header with topic pills, followed by a 3-column card grid of developments. The shared digest page (`/share/[token]`) is a completely separate implementation with different components. Both fail the target audience:

1. **No navigation context** — No back link to trackers page; no indication of which tracker produced this digest
2. **No hierarchy or prioritization** — Developments render in API array order with equal visual weight. Executives scanning 5-10 developments can't identify what matters most.
3. **Card grid is wrong for scanning** — A 3-column grid forces Z-pattern eye movement. For time-pressured decision makers, a **vertical list** enables faster top-to-bottom scanning (F-pattern — Nielsen Norman Group, 2006).
4. **Share exists but is buried** — Share button is inside the header card, not prominent enough for the "scan → share to team" workflow
5. **No executive summary** — The `summary` field exists in schema but renders as plain text. Executives need a structured overview for quick triage.
6. **Two separate implementations** — `/digest/[id]` uses `DigestView` + `DevelopmentCard`; `/share/[token]` uses inline JSX with `DevelopmentCard asLink={false}`. Same content, different rendering = maintenance debt.
7. **Weak viral conversion** — Share page has a generic CTA ("Want your own personalized news digest?") that doesn't leverage the content the user just read.

### What the digest page must do

The digest page sits between the **trackers page** (dashboard: "is my tracker healthy?") and the **development detail page** (deep dive: "what happened and why?"). Its job is **triage**: help the user scan developments, identify what's important, and decide where to drill down.

For **anonymous users via shared links**, the same page doubles as a **product showcase** — demonstrating the depth and quality of intelligence briefs to drive sign-ups.

---

## Design Principles: Decision Over Noise

**Core value proposition:** Reduce mental load through automation and clear hierarchy. Every piece of content should drive a decision.

1. **Decision-first information architecture** — Every section answers the executive's questions in order: What? → Why? → What do I do? → What's next? No fluff, no synthesis-by-the-reader.
2. **Scan, then drill** — Enable F-pattern scan in under 10 seconds for 5-10 items. (Nielsen Norman Group: users spend 80% of viewing time on left-aligned content in F-shaped patterns)
3. **Signal over noise** — Only show data that aids the triage decision. Full summaries, source lists, and detailed context belong on the development detail page. (Hick's Law: decision time increases logarithmically with choices)
4. **Synthesized over raw** — The AI synthesizes facts into significance; readers should never see raw bullets on the digest card. Parsing raw information adds mental load.
5. **Progressive disclosure** — Digest summary (overview) → development cards (triage) → development detail (deep dive) → sources (evidence). Each level serves a different question.
6. **Clear hierarchy** — Visual weight signals importance. HIGH IMPACT cards get amber borders + "HIGH IMPACT" section headers. ACTION rows get amber labels. Top development gets more prominence than #5. (Gestalt visual hierarchy; Material Design emphasis levels)
7. **Show, don't gate** — Anonymous users see 100% of content. Sign-up gates at action points only (follow, clone, ask). Consistent with explore page principle. (Brixon Group 2025: 43% of B2B buyers prefer anonymous browsing)

---

## Architecture Decision: One Component, Two Contexts

The authenticated digest page (`/digest/[id]`) and anonymous share page (`/share/[token]`) render **the same content** with different chrome. Instead of two separate implementations, use a single shared `DigestContent` component with a `viewContext` prop.

### What changes by context

| Element | Authenticated (`/digest/[id]`) | Anonymous (`/share/[token]`) |
|---|---|---|
| Back navigation | "← Back to Trackers" → `/trackers` | Hidden (no trackers page) |
| Share button | Visible (generate share link) | Hidden (already on shared link) |
| "Shared Brief" badge | Hidden | Shown (signals snapshot) |
| Header auth buttons | Hidden | "Sign Up" + "Sign In" buttons |
| Development drill-down | Links to `/development/[id]?digestId=...` | Same links — anon users can drill down (product showcase) |
| Inline mid-content CTA | Hidden | Subtle banner between 2nd and 3rd card |
| Bottom section | None (user is in the product) | Full sign-up conversion CTA |

### Anonymous conversion: 3-touchpoint strategy

Research shows users need 3-7 touchpoints before converting (HubSpot). Only 50-60% of users scroll past the midpoint (Chartbeat, 2023). The design uses 3 escalating CTAs at different scroll depths to maximize conversion without being pushy:

1. **Header (top, always visible):** Utility-style Sign Up / Sign In. Low friction, always present.
2. **Inline banner (mid-scroll):** After 2nd development card. Subtle, doesn't gate content. Catches users who scan a few items and leave.
3. **Bottom CTA (end of content):** Full persuasive block with intelligence recipe quote. Captures high-intent users who read everything.

### What stays identical

- Header with tracker title + generation timestamp + metrics row
- Executive summary block
- Development list with importance grouping
- Card content (title, bullets, source count)
- All typography, spacing, colors, responsive behavior

### ViewContext type

```typescript
type DigestViewContext =
  | { mode: "authenticated"; onBack: () => void }
  | { mode: "anonymous" };
```

---

## Design Decision: Importance Scoring

### Recommendation: Yes — AI-generated 3-tier importance, displayed as visual signal

**Rationale:**

1. **Faster triage** — Executives scanning 5-10 items need "read this first" signals. Bloomberg Terminal, Morning Brew, The Skimm all use visual hierarchy (bold headers, "BREAKING" labels) to guide attention. (NN/g: visual hierarchy reduces task completion time by 20-40%)
2. **Trusted ordering** — When items look identical, users assume random order. An explicit signal communicates "the AI assessed this as high-impact" — building trust. (Cialdini's Authority Principle)
3. **Shareable prioritization** — When an exec shares a digest, importance signals tell their team "focus on these two" without a cover email.

**3-tier system** (not 5 or 10):
- With 5-10 developments per digest, 3 tiers provide sufficient differentiation
- Miller's Law (7±2) applies to categories. Decision makers think "must-read / should-read / can-skip" — not percentiles
- Precedent: Bloomberg uses 3 urgency levels; Slack uses 3 notification priorities

**What we're NOT doing:**
- No numeric scores (executives don't want to interpret 7.3 vs 6.8)
- No user-configurable criteria (over-engineering for current maturity)
- No "trending" signals (requires historical data we don't have)

---

## Executive Summary: Decision-First Framework

The executive summary is the **first thing decision makers read** before deciding whether to scan the developments. Harvard Business Review (2019) research shows executives read summary/abstract first, then selectively drill into sections.

**Core principle:** Every piece of content must drive a decision. The summary answers the four questions that executives actually ask in order:

1. **What's the most important thing?** (Bottom Line — BLUF)
2. **Why should I care?** (Why It Matters — business impact)
3. **What do I do?** (Action Needed — concrete next steps)
4. **What's coming next?** (Watch For — anticipation)

### What the AI should generate for `digest.summary`

**Structure:** 4 separate, labeled fields instead of a prose paragraph. Each answers one question:

1. **Bottom Line** (1-2 sentences) — The single most important takeaway. BLUF (Bottom Line Up Front) convention used by CIA PDB, McKinsey, BCG. If the executive reads nothing else, this is what they need to know.

2. **Why It Matters** (1-2 sentences) — Business and strategic implications. Frame patterns and themes as organizational impact, not academic observations. Why should a C-suite executive or decision maker care?

3. **Action Needed** (1 sentence) — Specific next steps. Who should do what. Be concrete — name teams, functions, or roles when possible (e.g., "Legal and compliance teams should begin...").

4. **What to Watch** (1 sentence) — Forward-looking signals. What developments, enforcement deadlines, or decisions are coming next that the reader should monitor.

### Example output

**Bottom Line:**
SEC finalized new AI disclosure requirements affecting all public companies, with a Q3 2026 compliance deadline.

**Why It Matters:**
Regulators and incumbents are both accelerating AI governance — creating compliance burden for public companies but competitive opportunity for early movers.

**Action Needed:**
Legal and compliance teams should begin gap analysis against the new disclosure framework immediately.

**What to Watch:**
Enforcement guidance expected in Q3; Google's compliance agent pilot results will signal market pricing.

### Why this framework works

- **Bottom Line** = what happened — matches executive briefing convention
- **Why It Matters** = business relevance — execs care before they act (bridges the information-to-decision gap)
- **Action Needed** = decision catalyst — converts information into ownership
- **What to Watch** = anticipation — execs don't just react, they prepare
- **Zero redundancy** — no duplicate "scope" (header shows metrics); no generic "pattern" (merged into business impact)

### If the AI finds no significant developments

Summary should read: "No significant developments found for this period. Your tracker will check again on its next scheduled run."

---

## Page Structure

### Section 1: Digest Header

**Authenticated view:**
```
+--------------------------------------------------------------------+
| ← Back to Trackers                                                  |
+--------------------------------------------------------------------+
| Tracker Title                                                       |
| Friday, February 14, 2026 · 6:00 AM                               |
|                                                                     |
| 7 developments  ·  34 sources  ·  Daily                [Share]      |
+--------------------------------------------------------------------+
```

**Anonymous (shared) view:**
```
+--------------------------------------------------------------------+
| [NewsAgg logo]                              [Sign Up]  [Sign In]    |
+--------------------------------------------------------------------+
| ┌─ Shared Brief ─┐                                                 |
| Tracker Title                                                       |
| Friday, February 14, 2026 · 6:00 AM                               |
|                                                                     |
| 7 developments  ·  34 sources  ·  Daily                             |
+--------------------------------------------------------------------+
```

#### UI Element Specifications

**Back link (authenticated only):**
- Text: "← Back to Trackers" (← is `ArrowLeft` icon from lucide-react, `size-4`)
- Font: `text-sm font-medium text-muted-foreground`
- Hover: `hover:text-foreground transition-colors`
- Spacing: `mb-4` below back link before tracker title
- Links to `/trackers`

**"Shared Brief" badge (anonymous only):**
- Uses `Badge` component, `variant="secondary"`
- Font: `text-xs font-medium`
- Background: `bg-primary/10 text-primary`
- Spacing: `mb-2` below badge before tracker title

**Anonymous header bar:**
- Logo links to `/` (landing page)
- "Sign Up" button: `Button variant="default" size="sm"` — primary CTA
- "Sign In" button: `Button variant="ghost" size="sm"` — secondary
- Both redirect with `returnUrl` param so users land back on this digest after auth

**Tracker title:**
- Font: `text-2xl font-bold tracking-tight text-foreground` (desktop)
- Mobile: `text-xl font-bold tracking-tight`
- Single line, `truncate` on overflow
- Color: `text-foreground` (hsl var from theme)

**Generation timestamp:**
- Font: `text-sm text-muted-foreground`
- Format: Full date + time — NOT relative time. "Friday, February 14, 2026 · 6:00 AM"
- Why full date: Shared links are opened hours/days later. "2h ago" is meaningless on a link opened next week. Full timestamps are unambiguous. (NN/g "Date Stamps" guidelines: use absolute dates for content that persists beyond the current session)
- The `·` separator uses `text-muted-foreground/50` for subtle visual separation

**Metrics row:**
- Font: `text-sm text-muted-foreground`
- Format: `{N} developments · {N} sources · {Cadence}`
- Icons: None — text-only keeps the row compact and scannable. The metrics row on the trackers page uses icons because cards are small; the digest header has enough horizontal space for text labels.
- `·` separators: `mx-1.5` horizontal margin, `text-muted-foreground/50`
- Cadence shows as text: "Daily", "Weekly", or "Manual"

**Share button (authenticated only):**
- Reuses existing `ShareButton` component from `src/components/ShareButton.tsx`
- Position: Right-aligned in metrics row, same vertical line
- `variant="outline" size="sm"`
- Icon: `Share2` from lucide-react, `size-4`, `mr-1.5`

**Header container:**
- No `Card` wrapper — plain content block to reduce visual nesting
- Spacing: `pb-6 border-b border-border mb-6` — bottom border separates header from content
- Max width inherited from page container: `max-w-3xl mx-auto`

---

### Section 2: Executive Summary

```
+--------------------------------------------------------------------+
| Executive Summary                                                   |
|                                                                     |
| BOTTOM LINE     SEC finalized new AI disclosure requirements       |
|                 affecting all public companies, with a Q3 2026     |
|                 compliance deadline.                               |
|                                                                     |
| WHY IT MATTERS  Regulators and incumbents are both accelerating   |
|                 AI governance — creating compliance burden but     |
|                 competitive opportunity for early movers.          |
|                                                                     |
| ACTION NEEDED   Legal and compliance teams should begin gap        |
|                 analysis against the new disclosure framework      |
|                 immediately.                                       |
|                                                                     |
| WATCH FOR       Enforcement guidance expected in Q3; Google's      |
|                 compliance agent pilot results will signal market  |
|                 pricing.                                           |
+--------------------------------------------------------------------+
```

#### UI Element Specifications

**Section label:**
- Text: "Executive Summary"
- Font: `text-xs font-medium uppercase tracking-wider text-muted-foreground`
- Spacing: `mb-2`
- Why uppercase + tracking: Follows the convention of section labels in financial reports and analyst briefs. Small caps/uppercase at small sizes signals "this is a structural label, not content." (Edward Tufte, *The Visual Display of Quantitative Information*)

**Summary container:**
- Background: `bg-muted/50` with `rounded-lg` and `p-4`
- Same visual treatment as the "intelligence recipe" block on explore page cards — creates cross-page visual consistency
- Border: `border border-border/50` — subtle boundary, lighter than card borders

**Labeled rows (Decision-First layout):**
- Container: `flex flex-col gap-3` — each row is a field
- Mobile responsiveness: `gap-3` on desktop; `gap-3` on mobile (same spacing, text reflows)

**Each row structure:**
- Layout: `flex gap-3` — label on left, content on right
- Mobile (`< sm`): `flex-col gap-1` — label above content
- Label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap` with `min-w-[110px] shrink-0 pt-0.5` (pt-0.5 aligns label baseline with content first line)
  - Text: "BOTTOM LINE", "WHY IT MATTERS", "ACTION NEEDED", "WATCH FOR"
  - ACTION NEEDED label: `text-amber-600 dark:text-amber-400` (subtle emphasis, reinforces the decision-driving nature)
- Content: `text-sm leading-relaxed text-foreground flex-1`

**Spacing:**
- `mb-8` below summary before development list

**If no summary:** Section is completely hidden (no empty state). Same pattern as explore page's "Following" section.

---

### Section 3: Development List (core triage interface)

**Layout: Single-column vertical list, NOT a grid.**

```
+--------------------------------------------------------------------+
| HIGH IMPACT                                                         |
+--------------------------------------------------------------------+
| ┌────────────────────────────────────────────────────────────────┐  |
| │▌ SEC Finalizes AI Disclosure Requirements        5 sources    │  |
| │▌                                                              │  |
| │▌ New rules require all public companies to disclose AI usage   │  |
| │▌ in operations — non-compliance risks $500K+ penalties with a  │  |
| │▌ Q3 2026 deadline.                                             │  |
| │▌                                                              │  |
| │▌ ACTION  Legal and compliance teams should begin gap analysis  │  |
| └────────────────────────────────────────────────────────────────┘  |
|                                                                     |
| ┌────────────────────────────────────────────────────────────────┐  |
| │▌ Google Enterprise AI Agents for Compliance      8 sources    │  |
| │▌                                                              │  |
| │▌ Google launched a new AI agent product targeting financial    │  |
| │▌ compliance teams. Early pilots show 40% reduction in review   │  |
| │▌ time — directly competing with existing RegTech solutions.    │  |
| │▌                                                              │  |
| │▌ ACTION  Competitive and product teams should evaluate agent   │  |
| │▌         capabilities and market positioning.                  │  |
| └────────────────────────────────────────────────────────────────┘  |
|                                                                     |
+--------------------------------------------------------------------+
| UPDATES                                                             |
+--------------------------------------------------------------------+
| ┌────────────────────────────────────────────────────────────────┐  |
| │ Regional Banks Report 30%+ AI Cost Savings       3 sources    │  |
| │                                                                │  |
| │ Two mid-size regional banks reported significant cost savings  │  |
| │ from AI deployment in loan processing and fraud detection —    │  |
| │ a signal that wider industry adoption is accelerating.         │  |
| │                                                                │  |
| │ ACTION  Finance and operations teams should benchmark AI tools │  |
| │         against their current cost baseline.                   │  |
| └────────────────────────────────────────────────────────────────┘  |
+--------------------------------------------------------------------+
```

#### Why single-column list over 3-column grid

1. **F-pattern scanning** (Nielsen Norman Group, 2006): Users scan content-heavy pages in F-shaped patterns — strong horizontal reading at top, then vertical scanning down the left edge. Single-column aligns with this. Multi-column grids force Z-pattern scanning which is slower and causes items to be skipped.

2. **Executive reading behavior** (NN/g, "How People Read Online," 2020): Decision makers spend 10-20 seconds on a page before deciding to engage. A vertical list lets them scan titles + first bullet in that window. A grid requires processing 3 items per visual row.

3. **Information density:** Each card shows title + 2-4 bullets + metadata. At ~300px wide (3-col grid), bullets truncate and titles wrap to 2-3 lines. Full-width (~700px) accommodates text without truncation.

4. **Precedent:** Bloomberg Terminal feed, Morning Brew, The Information, Stratechery — single-column for triage. Grids are for discovery (explore page), not reading.

#### Importance Tier Grouping

**"HIGH IMPACT" section header:**
- Font: `text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400`
- Left decoration: `border-l-2 border-amber-500 pl-2` on the label itself
- Spacing: `mt-0 mb-3` (first section has no top margin)
- Only shown when at least one development has `importance: "high"`

**"UPDATES" section header:**
- Font: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`
- No left decoration
- Spacing: `mt-8 mb-3`
- Groups `medium` and `low` importance developments

**When all developments have same tier:** No section headers — flat list. Grouping only appears when there's meaningful differentiation.

**Sort order:** High → Medium → Low. Within each tier, AI's original array order preserved.

#### Development Card Design (list item)

**Core principle:** Cards show "what happened" + "why it matters" + "what to do" — everything an exec needs to triage in 5 seconds, without raw fact-bullets that require mental synthesis.

```
+--------------------------------------------------------------------+
|▌ SEC Finalizes AI Disclosure Requirements          5 sources      |
|▌                                                                   |
|▌ New rules require all public companies to disclose AI usage in    |
|▌ operations — non-compliance risks $500K+ penalties with a Q3     |
|▌ 2026 deadline.                                                    |
|▌                                                                   |
|▌ ACTION  Legal and compliance teams should begin gap analysis      |
+--------------------------------------------------------------------+
```

**Card container:**
- Component: `Card` from shadcn/ui
- Background: `bg-card` (default card background)
- Border: `border border-border` (default)
- Hover: `transition-shadow hover:shadow-md` — same as explore and trackers cards
- Border radius: `rounded-lg`
- Padding: `p-4 sm:p-5`
- Spacing between cards: `space-y-3`
- **Entire card is clickable** (wrapped in `<Link>` to `/development/[id]?digestId=[digestId]`). Works for both authenticated and anonymous users.
- Cursor: `cursor-pointer`

**High-impact accent (conditional):**
- Left border: `border-l-4 border-amber-500` (replaces default left border)
- Why amber, not red: Red signals danger/error in UI convention (Material Design, Apple HIG). Amber signals "attention needed" without alarm — appropriate for importance ranking vs error states. Bloomberg and Reuters use amber/gold for "priority" content.

**Title row:**
- Layout: `flex items-start justify-between gap-3`
- Title font: `text-base font-semibold text-foreground leading-snug`
- Title: `line-clamp-2 flex-1` (2 lines max, then truncate)
- Source count: `Badge variant="secondary"` with `text-xs font-medium`, `shrink-0`
  - Text: "{N} sources" (e.g., "5 sources")
  - If 1 source: "1 source" (singular)

**Significance statement (NEW):**
- From `development.significance` (1-2 sentences synthesizing facts + business impact)
- Container: `mt-2.5`
- Font: `text-sm leading-relaxed text-muted-foreground`
- No bullets — flowing prose that does the synthesis for the reader
- **Philosophy:** The AI has already distilled facts into significance. Show the thinking result, not the raw ingredients (bullets). Executives see "New rules require... with penalties..." not enumerated facts.

**Action hint row (NEW):**
- Layout: `flex items-start gap-2 mt-3 pt-3 border-t border-border/50`
- Label: "ACTION" — `text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400`
- Content: `text-sm text-foreground`
- Single line, no truncation — action statements are concise by design
- **Purpose:** Every card ends with a decision point. "ACTION" label reinforces that this card is actionable, not just informational.

**Spacing and flow:**
1. Title + source count (top)
2. Significance statement (middle) — what happened + why it matters
3. ACTION hint row (bottom) — what to do

**What's removed from current DevelopmentCard:**
- **Bullet points** — Replaced with `significance` synthesized statement. Raw facts require mental parsing; significance requires zero additional thinking.
- **"Read More →" footer** — Card is already fully clickable (`<Link>` wrapper + hover shadow). The affordance is redundant noise.
- **Image** — Removed from list view. Images add vertical space without aiding triage. They belong on development detail page.
- **Per-card timestamp** — Removed. All developments are generated at the same time as the digest. Showing "Updated 2h ago" on every card is redundant — the digest-level timestamp in the header covers freshness.
- **Topic pills** — Removed. Within a single digest, all developments share the tracker's scope. Redundant.
- **Publisher name** — Removed from card. Source attribution is for detail page. Source *count* is sufficient for triage signal.

---

### Section 4: Inline Mid-Content CTA (anonymous users only)

Inserted between the 2nd and 3rd development card (or after the last card if fewer than 3 developments). Catches the 40-50% of users who don't scroll to the bottom.

```
+--------------------------------------------------------------------+
| ┌────────────────────────────────────────────────────────────────┐  |
| │  34 sources distilled into what matters    → Sign up free      │  |
| └────────────────────────────────────────────────────────────────┘  |
+--------------------------------------------------------------------+
```

#### UI Element Specifications

**Container:**
- Background: `bg-transparent` — no background, blends into the list
- Border: `border border-dashed border-border/60 rounded-lg`
- Why dashed border: Visually distinguishes from development cards (solid border) without being heavy. Signals "this is not content" — a meta-element. Dashed borders are a common convention for promotional inserts in content feeds (Medium, Substack).
- Padding: `py-3 px-4`
- Layout: `flex items-center justify-between` (text left, link right)
- Spacing: Same `space-y-3` gap as between development cards — it occupies a card slot visually

**Text:**
- Font: `text-sm text-muted-foreground`
- Copy: `"{N} sources distilled into what matters"` — uses the actual total source count from the digest (e.g., "34 sources distilled into what matters"). Dynamic, concrete, and reinforces the signal-over-noise theme the reader just experienced. The word "distilled" implies intelligence and synthesis, not mere aggregation.
- No bold, no large text — subtlety is key for executive audience

**CTA link:**
- Text: "Sign up free →"
- Font: `text-sm font-medium text-primary`
- Hover: `hover:text-primary/80 hover:underline`
- Links to `/auth/sign-up?returnUrl={current_share_url}`
- Arrow: `→` character, `ml-0.5`
- NOT a button — a text link keeps the element lightweight

**Mobile:**
- Layout: `flex-col items-start gap-1.5` (text above, link below)
- Full width

**Placement logic:**
- If developments.length >= 3: insert after index 1 (between 2nd and 3rd card)
- If developments.length < 3: insert after last card (before bottom CTA)
- Never shown to authenticated users

---

### Section 5: Bottom CTA (anonymous users only)

```
+--------------------------------------------------------------------+
| ┌────────────────────────────────────────────────────────────────┐  |
| │                                                                │  |
| │  This brief was created by an AI tracker monitoring:           │  |
| │  "Track when major banks or fintechs announce AI products      │  |
| │  that could replace financial advisors..."                     │  |
| │                                                                │  |
| │  Build your own tracker — describe any topic in plain English  │  |
| │  and get intelligence briefs delivered automatically.           │  |
| │                                                                │  |
| │            [Get Started Free]     [Explore More Briefs]        │  |
| │                                                                │  |
| └────────────────────────────────────────────────────────────────┘  |
+--------------------------------------------------------------------+
```

#### UI Element Specifications

**Container:**
- Background: `bg-muted/50`
- Border: `border border-border rounded-lg`
- Padding: `p-6 sm:p-8`
- Spacing: `mt-12` above (significant separation from development list)
- Text alignment: `text-center`

**"This brief was created by..." line:**
- Font: `text-sm text-muted-foreground`
- Spacing: `mb-3`

**Intelligence recipe quote:**
- Uses the tracker's `description` field (same as explore page's "intelligence recipe" block)
- Font: `text-sm italic text-foreground`
- Truncated: `line-clamp-2` (tease, not full prompt)
- Wrapped in `"..."` quotation marks
- Spacing: `mb-4`

**"Build your own tracker..." line:**
- Font: `text-base font-medium text-foreground`
- Spacing: `mb-6`

**Primary CTA — "Get Started Free":**
- `Button variant="default" size="lg"`
- Font: `text-sm font-semibold`
- Links to `/auth/sign-up?returnUrl={current_share_url}`

**Secondary CTA — "Explore More Briefs":**
- `Button variant="outline" size="lg"`
- Font: `text-sm font-medium`
- Links to `/explore`
- Spacing: `ml-3` from primary button (inline on desktop, stacked on mobile)

**Why this CTA design works:**
- Referencing the tracker's actual intelligence recipe **connects the quality they just experienced** to the product capability — "this impressive analysis was generated by a plain-English instruction." Same "aha moment" principle as the explore page card design.
- Two CTAs serve different intent levels: "Get Started" for high-intent (ready to sign up), "Explore More" for low-intent (want to see more before committing). Mouseflow research shows dual-CTA outperforms single-CTA by 23% when CTAs serve different intent levels.
- End-of-content CTA captures high-intent users who read the full digest (scroll-depth-triggered, "earned CTA" — Mouseflow)

---

### Section 6: Empty State (no developments)

```
+--------------------------------------------------------------------+
| No developments found                                               |
|                                                                     |
| This brief didn't find any relevant developments for this period.  |
| This can happen when:                                              |
| • The topic had no significant news in this timeframe              |
| • Sources haven't published new content yet                        |
|                                                                     |
| Your tracker will check again on its next scheduled run.           |
|                                          [← Back to Trackers]       |
+--------------------------------------------------------------------+
```

#### UI Element Specifications

**Container:**
- Background: `bg-muted/50 rounded-lg`
- Padding: `p-8 sm:p-12`
- Text alignment: `text-center`

**Heading:**
- Font: `text-lg font-semibold text-foreground`
- Spacing: `mb-2`

**Description:**
- Font: `text-sm text-muted-foreground leading-relaxed`
- Bullet list: left-aligned within centered container, `text-left inline-block`

**Back button (authenticated only):**
- `Button variant="outline" size="default"`
- Text: "← Back to Trackers" with `ArrowLeft` icon
- Spacing: `mt-6`

**Anonymous empty state:** Replace "Your tracker will check again..." with "Explore more intelligence briefs to find topics relevant to your business." + link to `/explore`

---

## Mobile Responsive Behavior

| Element | Desktop (≥1024px) | Tablet (768-1023px) | Mobile (<768px) |
|---------|---------|--------|--------|
| Page container | `max-w-3xl mx-auto px-4` | `px-4` full width | `px-4` full width |
| Header back link | Text link, inline | Text link, inline | Text link, inline |
| Tracker title | `text-2xl` | `text-xl` | `text-xl` |
| Metrics row | Single line with `·` | Single line | Wraps to 2 lines if needed |
| Share button | Inline in metrics row | Inline | Full width, below metrics, `mt-3` |
| Executive summary | Full width block | Full width | Full width, `text-sm` |
| Development cards | Full width, `p-5` | Full width, `p-4` | Full width, `p-4` |
| Card title | `text-base` | `text-base` | `text-sm font-semibold` |
| Card bullets | Full text visible | Full text | `line-clamp-2` per bullet |
| Bottom CTA buttons | Inline (`flex-row gap-3`) | Inline | Stacked (`flex-col gap-2 w-full`) |
| Anonymous header | Logo left, buttons right | Same | Logo left, buttons stacked or hamburger |

**Max content width:** `max-w-3xl mx-auto` (768px) — narrower than the 4xl (896px) in the explore page because digest content is text-heavy prose, not a card grid. Optimal line length: 50-75 characters per line (Robert Bringhurst, *The Elements of Typographic Style*). At `text-sm` (~14px) with average character width of ~8px, 768px ÷ 8px ≈ 96 chars — with padding (~64px total) → ~88 chars. `max-w-3xl` keeps us closer to the 75-char optimal.

---

## Why This Card Structure Reduces Mental Load

**Problem with raw bullets:**
- Executives see: "New AI agent product... Pilot shows 40% reduction... Direct competitor..."
- They must mentally: "Okay, so what? Why does this matter? What do I do?"
- Mental load: 3+ steps before reaching a decision

**Solution with synthesized significance + action:**
- Executives see: "Google launched an AI agent targeting financial compliance. Early pilots show 40% reduction in review time — directly competing with existing RegTech solutions." + "ACTION: Competitive and product teams should evaluate agent capabilities."
- They must mentally: Skim synthesis (done by AI) + register the action
- Mental load: 1 step. Decision ready.

**The AI's job shifts:** Instead of outputting raw facts, synthesize them into:
- **Significance** — "what happened + why it matters" in flowing prose
- **actionHint** — "what should I do about this" as a concrete next step

The digest card is no longer a "here are the facts" interface — it's a "here's the intelligence" interface. Parsing and synthesis happen server-side, not in the reader's head.

---

## Schema Changes Required

**Add `ExecutiveSummarySchema` and update `summary` field in `src/contracts/digest.ts`:**

```typescript
export const ExecutiveSummarySchema = z.object({
  bottomLine: z.string(),
  whyItMatters: z.string(),
  actionNeeded: z.string(),
  whatToWatch: z.string(),
});

export type ExecutiveSummary = z.infer<typeof ExecutiveSummarySchema>;

// In DigestResponseSchema:
summary: z.union([z.string(), ExecutiveSummarySchema]).optional(),
```

**Add card-level fields to `KeyDevelopment` in `src/contracts/digest.ts`:**

```typescript
significance: z.string().optional(),  // 1-2 sentence synthesis for card display
actionHint: z.string().optional(),    // 1 sentence action item for card
```

- Both optional with no defaults — existing digests without these fields parse fine
- Set by AI during digest generation (update prompt instructions)
- Provide the "thinking is already done for you" automation value

**No database migration needed** — `content` JSONB column stores the full digest. Changes are purely in Zod contract and AI prompt.

---

## Navigation Flow

**Authenticated user:**
```
Trackers Page (/trackers)
  → Click "View Brief" on StatusTrackerCard
    → Digest Page (/digest/[id])
      → "← Back to Trackers" → /trackers
      → "Share" → Share dialog → generates /share/[token] link
      → Click development card → /development/[id]?digestId=[digestId]
        → "← Back to Brief" → /digest/[id]
        → "Ask a Question" → Chat page
```

**Anonymous user (via shared link):**
```
Shared Link (/share/[token])
  → Digest Page (same component, anonymous context)
    → Click development card → /development/[id]?digestId=[digestId]
      → "Ask a Question" → Redirect to /auth/sign-in?returnUrl=...
    → "Get Started Free" → /auth/sign-up?returnUrl=...
    → "Explore More Briefs" → /explore
    → "Sign Up" / "Sign In" (header) → /auth/sign-up or /auth/sign-in
```

---

## Key Differences: Digest Page vs Other Pages

| Aspect | Trackers Page | Explore Page | Digest Page |
|--------|--------------|--------------|-------------|
| **Purpose** | Status monitoring | Discovery & inspiration | Triage & drill-down |
| **Layout** | Card grid | Card grid | Single-column list |
| **Primary action** | View Brief / Generate | Follow / View Brief | Click card to drill (entire card clickable) |
| **Card data** | Status, cadence, next run | Category, recipe, followers | Title + synthesized significance + action hint |
| **Card synthesis** | None (status is factual) | None (recipe is instruction) | **YES** — AI synthesizes facts into significance |
| **Secondary action** | Dropdown menu | Follow button | Share digest |
| **Summary** | Compact stats bar | None | Structured 4-field executive summary (Decision-First) |
| **Anonymous support** | No (requires auth) | Yes (full catalog) | Yes (shared links, full content visible) |

---

## Schema and Implementation Changes Summary

**Schema updates** (`src/contracts/digest.ts`):
- Add `ExecutiveSummarySchema` with 4 fields: `bottomLine`, `whyItMatters`, `actionNeeded`, `whatToWatch`
- Update `summary` field in `DigestResponseSchema` to accept union: `z.union([z.string(), ExecutiveSummarySchema]).optional()`
- Add to `KeyDevelopmentSchema`:
  - `significance: z.string().optional()` — 1-2 sentence synthesis for card
  - `actionHint: z.string().optional()` — 1 sentence action item for card
  - `importance` field already exists; no changes needed

**AI changes** (`src/lib/ai/` files):
- Update `DigestOutputSchema` to output structured `summary` object (4 fields)
- Update JSON schema in `src/lib/ai/schemas/digest.ts` for structured output
- Update prompt in `src/lib/ai/prompts/digest.ts`:
  - Rewrite EXECUTIVE SUMMARY section to output 4-field structure
  - Add `significance` and `actionHint` instructions to development output format
- Update mapping in `src/lib/ai/generate-digest.ts` to pass through new fields

**Component updates** (digest page only; other pages unchanged):
- `ExecutiveSummary.tsx` — Handle both string (legacy) and structured (new) formats; render as labeled rows when structured
- `DigestDevelopmentCard.tsx` — Replace bullets with `significance` statement + `actionHint` row; remove "Read More →" footer
- `DigestDevelopmentList.tsx` — Pass new props through to cards

**Files referenced but NOT modified by digest redesign:**
- `ShareButton.tsx`, `DevelopmentDetailContent.tsx`, `DevelopmentCard.tsx` (explore page), all API routes, database schema

---

## Verification (Executive Summary + Development Card Redesign)

**Design verification:**
1. **Executive summary rendering:** Structured summary displays as 4 labeled rows (BOTTOM LINE, WHY IT MATTERS, ACTION NEEDED, WATCH FOR) on desktop; labels stack above content on mobile
2. **Labeled row spacing:** Label has `min-w-[110px]` and `pt-0.5` to align baselines; content reflows naturally
3. **ACTION NEEDED emphasis:** Label uses `text-amber-600 dark:text-amber-400` (matches high-impact accent color)
4. **Legacy fallback:** Old digests with string summary still render as single `<p>` tag (backwards compat)

**Development card:**
5. **Card shows significance statement:** Displays 1-2 sentence synthesis instead of bullet list
6. **ACTION hint row:** Labeled "ACTION" with `text-amber-600` label, 1-sentence action below, separated by `border-t`
7. **Read More footer removed:** Card shows no footer text; entire card is clickable via `<Link>` wrapper
8. **High-impact accent:** Cards with `importance: "high"` show `border-l-4 border-amber-500`
9. **Importance grouping:** High-impact cards under "HIGH IMPACT" header; medium/low under "UPDATES"
10. **Same-tier digests:** When all have same importance, no section headers — flat list

**Functional verification:**
11. **Authenticated flow:** Navigate trackers → View Brief → digest page shows structured summary + synthesized cards
12. **Back navigation:** "← Back to Trackers" works
13. **Drill-down:** Click development card → navigates to `/development/[id]?digestId=...`
14. **Share flow:** Share button generates link → open in incognito → anonymous view renders correctly
15. **Anonymous view:** No back link, no share button, "Shared Brief" badge, cards clickable, bottom CTA visible

**Quality assurance:**
16. **Mobile responsive:** Summary labels stack above content (`< sm`); card significance reflowed; ACTION row single-line
17. **Type check:** `pnpm tsc --noEmit` passes
18. **Tests pass:** Unit tests for ExecutiveSummary, DigestDevelopmentCard, DigestDevelopmentList
19. **Build:** `pnpm build` succeeds
