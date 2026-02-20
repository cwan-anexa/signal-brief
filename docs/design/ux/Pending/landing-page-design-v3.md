# Landing Page Design v3: Custom-First, Outcome-Led

**Supersedes:** `landing-page-design-v2.md` (v2)
**Design Mode:** Iteration (user feedback on v2 preview)
**Version:** 3.0
**Date:** 2026-02-19
**Status:** Ready for Implementation

---

## Context

V2 landing page was implemented as a preview and reviewed against v1. User identified 6 issues that share a common root: **the page positions SignalBrief as a curated content platform rather than a custom watch platform.** The hero copy is mechanical, the product visual hides our differentiator (plain language watch prompts), Section 2 leads with pre-configured watches, and the trust line emphasizes curation.

V3 corrects the positioning: **custom watches are the product, curated watches are examples.**

**Reference:** [Core Design Philosophy](core-design-philosophy.md)

---

## Changes from V2

| # | Change | Section | Why |
|---|--------|---------|-----|
| 1 | Headline: "Clarity on what matters. Before you have to look for it." | §Hero | V2 "Describe what matters. We deliver the signal." is mechanism-first. Research: outcome-first headlines convert 85-217% better (CXL, Leadgen.lu 2024). New headline leads with outcome (clarity) + automation value (comes to you). Avoids overused "signal/noise" phrasing (CMSWire 2024). |
| 2 | Subheadline rewritten to complement new headline | §Hero | V2 subheadline started with "Set up a watch" (mechanism). New subheadline bridges outcome→mechanism: explains the watch concept without leading with it. |
| 3 | ProductVisual adds watch prompt (intelligence recipe block) | §Hero | V2 visual shows brief output but not the plain language watch description that generated it. Without it, the product looks like any news condensing app. The watch prompt IS the differentiator — it must be visible above fold. |
| 4 | Trust line removes "50+ curated watches" emphasis | §Hero | Curated watches are templates, not our core value prop. Positioning them above fold under CTAs signals "curated content app." Replace with custom-first language. |
| 5 | Section 2 renamed from "Intelligence Recipes" to "What will you track?" | §Showcase | "Intelligence Recipes" sounds like a cooking app. New heading is a question that invites personalization — puts the user's intent first. |
| 6 | Section 2 restructured: custom-first, curated as "Example watches" | §Showcase | V2 leads with pre-configured watches, then shows "Create Your Own" CTA card at bottom. This frames custom watches as an afterthought. V3 inverts: lead with the custom watch value prop, then show curated watches labeled "Example watches" as capability demonstrations. |
| 7 | Final CTA bottom line rewritten | §Final CTA | V2 copy "One watch. Daily signals. A structured brief before your first meeting. Noise distilled. Risks defined. Actions clear." is fragmented staccato. Rewrite as cohesive prose that reads like an actual bottom line assessment. |

---

## Page Structure

Same 4-section structure as v1/v2:

```
0. Marketing Header (sticky, auth-aware) — NO CHANGES
1. ABOVE THE FOLD: Hero with live product sample — UPDATED
2. PROOF: Watch showcase — UPDATED (renamed + restructured)
3. CREDIBILITY: Usage metrics + pricing — UPDATED (minor)
4. DECISION: Final CTA — UPDATED (copy rewrite)
5. Footer — NO CHANGES
```

---

## Section Design

### Section 0: Marketing Header

**No changes from v2.** Sticky auth-aware nav with mobile Sheet menu.

**Existing file:** `src/components/marketing/MarketingHeader.tsx`

---

### Section 1: Hero (Above the Fold)

**Purpose:** In 5-8 seconds, the executive must understand: (1) what this is (clarity delivered to you), (2) who it's for (decision-makers), (3) what they get (structured briefs from their own watch), and (4) what to do next.

**Layout:** Two-zone — left text (50%), right product sample (50%). On mobile: see Mobile section below.

**Copy:**

- **Headline:** `Clarity on what matters. Before you have to look for it.`
  - Class: `text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]`
  - **Theme exception:** Hero headline intentionally exceeds app typography scale (`text-2xl` page title) — marketing hero requires larger display type for conversion impact.
  - **Rationale:** First sentence = outcome (clarity on YOUR concerns). Second = automation value (zero-effort delivery, differentiates from search-based tools like AlphaSense). Outcome-first per CXL research: benefit-driven headlines convert 85-217% better than feature/mechanism-driven (Leadgen.lu 2024).

- **Subheadline:** `Describe what matters to your business in plain language. Get a structured daily brief with what changed, why it matters, and what to do next.`
  - Class: `text-base sm:text-lg text-muted-foreground leading-relaxed max-w-lg mt-5`
  - **Change from v2:** Restores "what matters to your business" from v1 (outcome-oriented). Adds "in plain language" to surface the differentiator. "Daily brief" names the delivery format. Rest names the Decision-First framework output.

- **CTAs:**
  - `Get Started Free` → `/sign-up` — `Button size="lg"` primary
  - `Explore Briefs` → `/explore` — `Button variant="outline" size="lg"`
  - Layout: `flex flex-col sm:flex-row gap-3 mt-8`

- **Trust line (CHANGED):** `{X}+ briefs delivered · Plain language setup · Free to start`
  - Class: `text-sm text-muted-foreground mt-6 flex flex-wrap items-center gap-x-2`
  - **Change from v2:** Removes "50+ curated watches" — this positioned us as a curated content app. Replaced with "Plain language setup" (surfaces the differentiator) and "Free to start" (friction removal).
  - **Live metric:** Keep `{X}+ briefs delivered` when count >= 100 (same ISR-cached server query as v2).
  - **Fallback (count < 100):** `Plain language setup · Decision-ready briefs · Free to start`

**Product Visual (CHANGED):**

The ProductVisual currently shows the brief output (BOTTOM LINE, WHY IT MATTERS, etc.) but NOT the watch prompt that generated it. This makes it indistinguishable from any news condensing app. The watch's plain language description IS the "aha moment" — it must be visible.

**New: Add intelligence recipe block above brief content.**

The ProductVisual header section expands to include the watch prompt between the title/date and the brief content:

```
+----------------------------------------------+
| AI Disruption in Financial Services           |  <- Watch title
| Tuesday, February 18, 2026 . 6:00 AM         |  <- Date
|----------------------------------------------|
| | "Track when major banks or fintechs        |  <- Watch prompt (intelligence recipe block)
| |  announce AI products that could            |     bg-muted border-l-3 border-accent
| |  replace financial advisors or              |     italic text-sm
| |  compliance teams. Focus on                 |
| |  deployment timelines and regulatory        |
| |  response."                                 |
|----------------------------------------------|
| BOTTOM LINE                                   |  <- Brief content (existing)
| Major banks accelerating AI adoption...       |
|                                               |
| WHY IT MATTERS                                |
| Financial services transformation...          |
|                                               |
| ACTION NEEDED                                 |
| Review current AI readiness...                |
|                                               |
| WATCH FOR                                     |
| SEC guidance on AI disclosure...              |
+----------------------------------------------+
```

**Watch prompt block specs:**
- Container: `mx-4 mt-3 mb-0` (sits between header and brief content)
- Label above block: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5` — "WATCHING FOR"
- Block: `bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground` (standard intelligence recipe styling from design theme S5)
- Sample text: `"Track when major banks or fintechs announce AI products that could replace financial advisors, loan officers, or compliance teams. Focus on deployment timelines, customer impact, and regulatory response."`

**Why this works:**
- Uses the existing intelligence recipe visual treatment (left accent bar, italic, muted bg) — consistent with explore page cards
- The "WATCHING FOR" label + italic prompt text communicates "this is a user-written instruction, not editorial curation"
- Seeing the prompt->brief chain is the "aha moment": "I could describe MY specific concern and get this."

**Compact mode (mobile):** In compact mode, show ONLY the watch prompt block + BOTTOM LINE row (not WHY IT MATTERS). The prompt is more important than the second brief row for communicating the differentiator.

**Modified files:**
- `src/components/marketing/ProductVisual.tsx` — add watch prompt block, update compact mode
- `src/components/marketing/preview/HeroSectionV2.tsx` -> becomes V3: new headline, subheadline, trust line

---

**Mobile Hero Layout:**

Same structure as v2 (compact visual between CTAs and trust line), but compact mode now prioritizes the watch prompt:

```
1. Headline
2. Subheadline
3. CTAs (stacked)
4. Compact ProductVisual (watch prompt + BOTTOM LINE + fade)
5. Trust line
```

**Container specs:**
- Section: `py-16 lg:py-24`
- Inner: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Grid: `grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center`

---

### Section 2: Watch Showcase (renamed from "Intelligence Recipes")

**Purpose:** Show the core differentiator — custom watches described in plain language. The executive must think: "This isn't a feed. I could describe MY specific concern and get structured briefs about it." Curated watches serve as capability examples, not the primary offering.

**Key design changes from v2:**

1. **Section heading renamed:** "Intelligence Recipes" -> "What will you track?"
   - "Intelligence Recipes" sounds like a cooking app — executives don't relate to this metaphor
   - "What will you track?" is a question that invites personalization, putting the user's intent first

2. **Subheading rewritten:** "Pre-configured watches that combine the right sources..." -> "Describe any topic in your own words. We'll monitor it daily and deliver a structured brief."
   - Leads with custom watch value prop, not curated content

3. **Structure inverted: custom-first, examples second.**
   - V2: curated cards grid -> CTA card at bottom
   - V3: Custom watch value prop at top -> "Example watches" label -> curated cards below

4. **CTA card moved to top** and expanded. No longer a small dashed-border card at the bottom — it becomes the section's primary element:
   - Large example prompts (intelligence recipe styled blocks, not tiny italic text)
   - Prominent "Create Your Watch" CTA
   - This is what visitors see FIRST in the section

5. **Curated watches relabeled as "Example watches"** — honest framing as company-created templates showing capability range

**Layout (top to bottom):**

```
+-----------------------------------------------------+
|          "What will you track?"                      |  <- Section heading
|  Describe any topic in your own words.               |  <- Subheading
|  We'll monitor it daily and deliver a                |
|  structured brief.                                   |
|-----------------------------------------------------|
|                                                      |
|  +---------------------------------------------+    |
|  | [Pencil icon]  Create Your Watch             |    |  <- Primary CTA block
|  |                                              |    |
|  | | "Track when major banks announce AI        |    |  <- Example prompt 1
|  | |  products that could replace financial     |    |     (intelligence recipe styling)
|  | |  advisors..."                              |    |
|  |                                              |    |
|  | | "Monitor regulatory changes affecting      |    |  <- Example prompt 2
|  | |  cross-border payments in Southeast        |    |
|  | |  Asia..."                                  |    |
|  |                                              |    |
|  | | "Watch for supply chain disruptions in     |    |  <- Example prompt 3
|  | |  semiconductor manufacturing..."           |    |
|  |                                              |    |
|  |         [Get Started Free]                   |    |
|  +---------------------------------------------+    |
|                                                      |
|  -- Example watches -------------------------------- |  <- Divider label
|                                                      |
|  +----------+  +----------+  +----------+            |  <- Curated watch cards
|  | Card 1   |  | Card 2   |  | Card 3   |           |     (same RecipeCard component)
|  +----------+  +----------+  +----------+            |
+-----------------------------------------------------+
```

**Primary CTA block specs:**
- Container: `max-w-2xl mx-auto mb-12`
- Block: `border border-border rounded-md p-6 sm:p-8 bg-card`
- Icon + heading: `flex items-center gap-2 mb-5` — Pencil icon (`h-5 w-5 text-muted-foreground`) + `text-lg font-semibold`
- Example prompts: Standard intelligence recipe styling — `bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground` — each in a `space-y-3` stack
- CTA: `Button size="lg"` primary, centered, `mt-6`

**"Example watches" divider specs:**
- `text-xs font-medium uppercase tracking-wider text-muted-foreground text-center mt-4 mb-8`
- Horizontal rules on each side: `flex items-center gap-4` with `flex-1 h-px bg-border/50` on each side

**Curated card grid:** Same as v2 — `grid grid-cols-1 md:grid-cols-3 gap-6`
- Uses existing `RecipeCard` component
- Cards link to real `/explore/[id]` pages (unchanged)

**Empty state:** If no curated watches available, hide the "Example watches" divider and grid entirely. The primary CTA block stands alone.

**Specs:**
- Section: `bg-muted/20 py-16 lg:py-24 border-y border-border/30`
- Container: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Heading: `text-2xl font-bold tracking-tight text-center`
- Subheading: `text-base text-muted-foreground text-center max-w-xl mx-auto mt-3`

**Modified file:** `src/components/marketing/preview/RecipeShowcaseV2.tsx` -> becomes V3

---

### Section 3: Credibility + Pricing

**Purpose:** Same as v2 — answer "Can I trust this?" and "What does it cost?"

**Credibility metrics (CHANGED — remove curated watches emphasis):**

| Position | Icon | Metric | Value | Type |
|----------|------|--------|-------|------|
| 1 | Pencil | Setup | "Plain language setup" | Static tagline |
| 2 | FileText | Delivery | "{X}+ briefs delivered" | **Live metric** |
| 3 | Filter | Quality | "Distilled, not aggregated" | Static tagline |
| 4 | UnlockKeyhole | Access | "Free to explore, no card required" | Static tagline |

- **Change from v2:** Position 1 replaces "50+ curated watches" (Eye icon) with "Plain language setup" (Pencil icon). Reinforces differentiator instead of curated content positioning.
- Live metric fallback (count < 100): Show "Decision-ready briefs" instead of live count.
- Layout: `grid grid-cols-2 md:grid-cols-4 gap-6 text-center`
- Metric value: `text-lg font-semibold text-foreground`
- Metric label: `text-sm text-muted-foreground mt-1`

**Pricing sub-section:** No changes from v2.
- Heading: `Start free. Scale when ready.`
- Subheading: `All curated watches are free to follow. Pay only for custom watches and automation.`
- **Reuse:** `PricingTable` component with `currentTier={null}`
- Link below: `See full pricing details ->` -> `/pricing`

**Specs:**
- Section: `py-16 lg:py-24`
- Container: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- Heading: `text-2xl font-bold tracking-tight text-center mt-12`
- Subheading: `text-base text-muted-foreground text-center max-w-xl mx-auto mt-3 mb-10`

**Modified file:** `src/components/marketing/preview/CredibilityPricingV2.tsx` -> becomes V3

---

### Section 4: Final CTA (CHANGED — copy rewrite)

**Purpose:** Same as v2 — the "earned CTA" for scrollers. Uses the product's Decision-First label system. But the copy needs rewriting — v2's staccato fragments feel choppy rather than authoritative.

**Content:**

```
BOTTOM LINE

Describe what matters to your business.
Get a structured brief -- what changed, why it matters,
and what to do next -- delivered before you have to ask.

ACTION NEEDED

[Get Started Free]  [Explore Briefs]
```

**Rationale for rewrite:**
- V2: "One watch. Daily signals. A structured brief before your first meeting. Noise distilled. Risks defined. Actions clear." — 6 fragments, no connective tissue. Reads like a bullet list pretending to be prose.
- V3: Cohesive sentence that mirrors the hero's promise. "Delivered before you have to ask" echoes the headline's "Before you have to look for it." The bottom line SHOULD read like an actual bottom line — a synthesized conclusion, not a feature list.

**Secondary CTA change:** "Explore Curated Briefs" -> "Explore Briefs" (removes "Curated" — consistent with custom-first positioning)

**Specs:**
- Section: `py-16 lg:py-20`
- Container: `max-w-3xl mx-auto px-4 sm:px-6 lg:px-8`
- Block: `bg-muted/50 border border-border/50 rounded-md p-8 sm:p-10`
- "BOTTOM LINE" label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3`
- Body: `text-base sm:text-lg leading-relaxed text-foreground`
- "ACTION NEEDED" label: `text-xs font-semibold uppercase tracking-wider text-highlight mt-6 mb-4`
- CTAs: `flex flex-col sm:flex-row gap-3`
  - Primary: `Button size="lg"` -> `/sign-up`
  - Secondary: `Button variant="outline" size="lg"` -> `/explore`

**Modified file:** `src/components/marketing/FinalCTA.tsx`

---

### Section 5: Footer

**No changes from v2.**

**Existing file:** `src/components/marketing/Footer.tsx`

---

## Files Summary

### Modified files (5)

| File | Changes |
|------|---------|
| `src/components/marketing/ProductVisual.tsx` | Add watch prompt (intelligence recipe block) between header and brief content. Update compact mode: show prompt + BOTTOM LINE only. Add "WATCHING FOR" label. |
| `src/components/marketing/preview/HeroSectionV2.tsx` | New headline, new subheadline, updated trust line (remove "50+ curated watches", add "Plain language setup"). Becomes V3 content. |
| `src/components/marketing/preview/RecipeShowcaseV2.tsx` | Rename heading to "What will you track?". Restructure: CTA block with large example prompts at top, curated cards below as "Example watches". Becomes V3 content. |
| `src/components/marketing/preview/CredibilityPricingV2.tsx` | Replace "50+ curated watches" metric with "Plain language setup". Change icon from Eye to Pencil. Becomes V3 content. |
| `src/components/marketing/FinalCTA.tsx` | Rewrite bottom line copy. Change secondary CTA from "Explore Curated Briefs" to "Explore Briefs". |

### Deleted files (0)

### New files (0)

### Data dependency (same as v2)

| Dependency | Details |
|------------|---------|
| Brief count query | Same as v2. Fetched server-side in `(marketing)/page.tsx`, passed as prop. Cached via ISR (12h). |

---

## Responsive Behavior

| Section | Desktop (lg+) | Tablet (md) | Mobile |
|---------|--------------|-------------|--------|
| Header | Full nav inline | Full nav inline | Hamburger + visible primary CTA |
| Hero | 2 columns (50/50) | 2 columns | **Stacked: text -> CTAs -> compact visual (prompt + BOTTOM LINE + fade) -> trust line** |
| Watch showcase | CTA block centered + 3-col card grid | CTA block centered + 3-col grid | CTA block full-width + 1-col stack |
| Credibility metrics | 4-col row | 4-col row | 2x2 grid |
| Pricing | 4-col (via PricingTable) | 2-col | 1-col stack |
| Final CTA | Centered card, inline buttons | Same | Full-width, stacked buttons |
| Footer | 3-col grid | 3-col | 1-col stack |

---

## Verification Checklist

### Retained from v2:
1. `pnpm tsc --noEmit` — no type errors
2. `pnpm build` — production build succeeds
3. Visit `/` — all 4 sections render with header + footer
4. Mobile viewport — sections stack correctly, hamburger works, CTAs full-width
5. Dark mode — verify landing page renders correctly
6. Auth states — unauthenticated: "Get Started Free" + "Sign In"; authenticated: "Dashboard"
7. Links work — "Get Started Free" -> `/sign-up`, "Explore Briefs" -> `/explore`, example watch cards -> `/explore/[id]`
8. `/pricing` page — still works within (marketing) layout
9. Zero instances of the word "news" on the landing page
10. Zero instances of "AI-powered", "smart", "revolutionary", "comprehensive", "solution", "empower"
11. AI mentioned at most once as mechanism, never as value proposition
12. App name appears correctly in header logo, footer, and page metadata
13. **Design theme conformance:** All cards use `rounded-md`, all shadows <= `shadow-lg`, no decorative transforms, all hover transitions use `duration-150`
14. **Focus indicators:** Tab through all interactive elements — verify `ring-[3px]` focus ring is visible
15. **Reduced motion:** Test with `prefers-reduced-motion: reduce` — verify no animations persist

### V3 new checks:
16. **Hero headline reads:** "Clarity on what matters. Before you have to look for it." (not v2's "Describe what matters. We deliver the signal.")
17. **ProductVisual shows watch prompt:** Intelligence recipe block visible between title/date and BOTTOM LINE content
18. **ProductVisual watch prompt uses standard recipe styling:** `bg-muted border-l-3 border-accent rounded-md` with italic text
19. **Mobile compact visual:** Shows watch prompt + BOTTOM LINE (not WHY IT MATTERS) + fade gradient
20. **Trust line does NOT contain "50+ curated watches"** — replaced with "Plain language setup"
21. **Section 2 heading reads:** "What will you track?" (not "Intelligence Recipes")
22. **Section 2 structure:** CTA block with example prompts appears ABOVE curated watch cards
23. **Section 2 curated label:** "Example watches" divider appears between CTA block and card grid
24. **Example prompts in Section 2:** Use intelligence recipe styling (left accent bar, italic, muted bg) — not tiny italic text
25. **Final CTA copy:** Cohesive prose, no staccato fragments. Contains "before you have to ask."
26. **Secondary CTA reads:** "Explore Briefs" (not "Explore Curated Briefs")
27. **Credibility metric 1:** "Plain language setup" with Pencil icon (not "50+ curated watches" with Eye icon)
28. **Zero instances of "Intelligence Recipes"** anywhere on the page
29. **Zero instances of "curated watches"** in hero section or trust line
30. **Brief count** displayed consistently between hero trust line and credibility metrics strip (when >= 100)
