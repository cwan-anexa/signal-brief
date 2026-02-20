# Landing Page Design v2: Stress-Tested Redesign

**Supersedes:** `landing-page-design.md` (v1)
**Design Mode:** Critical Redesign (stress test + alternative exploration)
**Version:** 2.0
**Date:** 2026-02-16
**Status:** Ready for Implementation

---

## Context

V1 landing page was implemented and is functional. This v2 results from a critical stress test that identified 3 high-severity gaps and 5 medium/low improvements. Key findings:

- **Hero headline misleads** — "morning meeting" implies a time cadence the product doesn't guarantee
- **Zero social proof** — no operational metrics proving the system works
- **Recipe input is a broken promise** — typed text gets discarded on sign-up navigation
- **Mobile hero hides the proof** — product visual pushed below fold on mobile

**Reference:** [Core Design Philosophy](core-design-philosophy.md) — vocabulary, naming decisions, design principles, and positioning guidance.

---

## Design Comparison Summary

| Dimension | V1 Approach | V2 Approach | Selection |
|-----------|-------------|-------------|-----------|
| Hero headline | "Clarity before your morning meeting." | "Describe what matters. We deliver the signal." | **V2** |
| Social proof | Feature-value taglines only | Hybrid: keep taglines + add one live metric | **V2** |
| Custom watch input | Text input field (discards on navigation) | CTA card + example prompts (no input field) | **V2** |
| Mobile hero | Text first, visual below fold | Compact text + truncated visual above fold | **V2** |
| Pricing | Full PricingTable on page | (same) | **V1** |
| Page structure | 4 sections | (same 4 sections) | **V1** |

---

## Changes from V1

| # | Change | Section | Why | Trade-off |
|---|--------|---------|-----|-----------|
| 1 | Headline: "Describe what matters. We deliver the signal." | §Hero | Encodes personalization (describe) + transformation (signal). Passes "what is this?" test. Fixes inaccurate "morning meeting" claim. | Less evocative than v1, more functional. Subheadline carries emotional resonance. |
| 2 | Subheadline rewritten to complement new headline | §Hero | Avoid redundancy with "describe" in headline. Focus on outcome + mechanism. | Slight copy change, low risk. |
| 3 | Hero trust line adds one live metric | §Hero | Proves system is alive. "X briefs delivered" is a working-system signal. | Requires server-side count query. Number may be small at early stage. |
| 4 | Mobile hero: compact layout with truncated visual | §Hero | Gets product proof above fold on mobile. ~50% of page goes unseen (Contentsquare 2024). | Visual is truncated (2 rows, not 4). "See full brief" link. |
| 5 | Recipe text input replaced with CTA card | §Showcase | Eliminates broken promise (typed text discarded on nav). CTA card clearly signals "requires account." | Loses interactive typing experience, but that experience was misleading. |
| 6 | Example watch prompts added as inspiration | §Showcase | Shows diverse use cases without editable field. Communicates "create your own" through examples. | More vertical space in section. |
| 7 | Credibility metrics: one tagline replaced with live metric | §Credibility | Hybrid approach: 3 value taglines + 1 real operational metric. Proves the system works. | Requires database query for count. |

---

## Page Structure

Same 4-section structure as v1:

```
0. Marketing Header (sticky, auth-aware) — NO CHANGES
1. ABOVE THE FOLD: Hero with live product sample — UPDATED
2. PROOF: Intelligence recipe showcase — UPDATED
3. CREDIBILITY: Usage metrics + pricing — UPDATED
4. DECISION: Final CTA — NO CHANGES
5. Footer — NO CHANGES
```

---

## Section Design

### Section 0: Marketing Header

**No changes from v1.** Sticky auth-aware nav with mobile Sheet menu.

**Existing file:** `src/components/marketing/MarketingHeader.tsx`

---

### Section 1: Hero (Above the Fold)

**Purpose:** In 5-8 seconds, the executive must understand: (1) what this is (you describe, we deliver), (2) who it's for (decision-makers), (3) what they get (structured briefs), and (4) what to do next.

**Layout:** Two-zone — left text (50%), right product sample (50%). On mobile: see Mobile section below.

**Copy:**

- **Headline:** `Describe what matters. We deliver the signal.`
  - Class: `text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]`
  - **Theme exception:** Hero headline intentionally exceeds app typography scale (`text-2xl` page title) — marketing hero requires larger display type for conversion impact.
  - **Rationale:** First sentence = user personalization (you describe). Second = product transformation (we deliver signal). Uses brand keyword "signal." 8 words, passes "what is this?" test.

- **Subheadline:** `Set up a watch in plain language. Get structured briefs with what changed, why it matters, and what to do next.`
  - Class: `text-base sm:text-lg text-muted-foreground leading-relaxed max-w-lg mt-5`
  - **Change from v1:** Removes "Describe what matters to your business" (now in headline). Leads with "Set up a watch" to name the product concept. Rest names the Decision-First framework output.

- **CTAs:**
  - `Get Started Free` → `/sign-up` — `Button size="lg"` primary
  - `Explore Briefs` → `/explore` — `Button variant="outline" size="lg"`
  - Layout: `flex flex-col sm:flex-row gap-3 mt-8`

- **Trust line (CHANGED):** `{X}+ briefs delivered · 50+ curated watches · Free to follow`
  - Class: `text-sm text-muted-foreground mt-6 flex flex-wrap items-center gap-x-2`
  - **Change:** Replace "No credit card" with live count of briefs delivered (e.g., "1,200+ briefs delivered"). Proves the system is operational.
  - **Implementation:** Server component fetches `COUNT(*)` from `digests` table. Cache with ISR (same 12h revalidation). Format: round down to nearest 100 with "+" suffix (e.g., "1,200+").
  - **Fallback:** If count < 100, show "50+ curated watches · Free to follow · No credit card" (original v1 trust line).

**Product Visual:** Same as v1. Static ExecutiveSummary with hardcoded sample data.

- Existing file: `src/components/marketing/ProductVisual.tsx`
- No changes to the desktop visual.

**Mobile Hero Layout (CHANGED):**

On mobile (`< lg`), the hero currently stacks text → visual, pushing the product visual below the fold. V2 changes this:

- **Headline + subheadline:** Same as desktop but with `text-3xl` (not larger)
- **CTAs:** Stacked vertically (`flex-col gap-2 w-full`)
- **Product visual:** Show a **compact preview** — only the first 2 rows of the ExecutiveSummary (BOTTOM LINE + WHY IT MATTERS), with a subtle "See full brief ↓" link at the bottom
  - Compact visual: `max-h-[180px] overflow-hidden relative` with a fade gradient at the bottom
  - The visual should be positioned BETWEEN the CTAs and the trust line (not after everything)
  - This way, text + CTAs + visual preview all fit above the fold on most mobile screens
- **Trust line:** Moves below the compact visual

**Mobile layout order:**
```
1. Headline
2. Subheadline
3. CTAs (stacked)
4. Compact ProductVisual (2 rows + fade)
5. Trust line
```

**Container specs:**
- Section: `py-16 lg:py-24`
- Inner: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Grid: `grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center`

**Modified file:** `src/components/marketing/HeroSection.tsx`
**Modified file:** `src/components/marketing/ProductVisual.tsx` (add `compact` prop for mobile)

---

### Section 2: Watch Showcase (The "Aha Moment")

**Purpose:** Same as v1 — show the core differentiator (natural language watch prompts). But fix two problems: (1) replace the broken text input, (2) add example prompts for inspiration.

**Key design changes:**

1. **Remove the text input entirely.** The "describe your own" `<input>` field is a broken promise — whatever the user types is discarded when they navigate to sign-up. This violates executive trust expectations.

2. **Replace with a CTA card.** After the 3 recipe cards, show a styled card centered below the grid with:
   - `+` icon (or Pencil icon from lucide)
   - Heading: `Create Your Own Watch`
   - 3-4 example prompts in `text-xs text-muted-foreground italic` showing diverse use cases:
     - "Track when major banks announce AI products that could replace financial advisors..."
     - "Monitor regulatory changes affecting cross-border payments in Southeast Asia..."
     - "Watch for supply chain disruptions in semiconductor manufacturing..."
   - CTA button: `Get Started` → `/sign-up` — `Button variant="outline" size="sm"`
   - Card styling: `border-2 border-dashed border-border/60 rounded-md p-6` (dashed border signals "create new" — Notion, Linear, Figma precedent)

3. **Recipe cards grid:** Keep `lg:grid-cols-3` grid for the 3 cards, then CTA card full-width centered below at `max-w-sm mx-auto mt-8`

**Section heading:** Same as v1 — "Intelligence Recipes"
**Section subheading:** Same as v1

**Specs:**
- Section: `bg-muted/20 py-16 lg:py-24 border-y border-border/30`
- Container: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Heading: `text-2xl font-bold tracking-tight text-center`
- Subheading: `text-base text-muted-foreground text-center max-w-xl mx-auto mt-3`
- Grid: `grid grid-cols-1 md:grid-cols-3 gap-6 mt-12`

**Modified files:**
- `src/components/marketing/RecipeShowcase.tsx` — remove RecipeShowcaseInput import, add CTA card
- **Delete:** `src/components/marketing/RecipeShowcaseInput.tsx` — no longer needed

---

### Section 3: Credibility + Pricing (Trust Through Transparency)

**Purpose:** Same as v1 — answer "Can I trust this?" and "What does it cost?" Pricing stays as full PricingTable.

**Credibility metrics (CHANGED — hybrid approach):**

Replace one tagline with a live operational metric. Keep 3 taglines for value messaging + 1 real number for proof.

| Position | Icon | Metric | Value | Type |
|----------|------|--------|-------|------|
| 1 | Eye | Watches | "50+ curated watches" | Static tagline |
| 2 | FileText | Delivery | "{X}+ briefs delivered" | **Live metric** |
| 3 | Filter | Quality | "Distilled, not aggregated" | Static tagline |
| 4 | UnlockKeyhole | Access | "Free to explore, no card required" | Static tagline |

- The live metric uses the same server-side count as the hero trust line (share the data, don't fetch twice)
- Layout: `grid grid-cols-2 md:grid-cols-4 gap-6 text-center`
- Metric value: `text-lg font-semibold text-foreground`
- Metric label: `text-sm text-muted-foreground mt-1`

**Pricing sub-section:** No changes from v1.
- Heading: `Start free. Scale when ready.`
- Subheading: `All curated watches are free to follow. Pay only for custom watches and automation.`
- **Reuse:** `PricingTable` component with `currentTier={null}`
- Link below: `See full pricing details →` → `/pricing`

**Specs:**
- Section: `py-16 lg:py-24`
- Container: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- Heading: `text-2xl font-bold tracking-tight text-center mt-12`
- Subheading: `text-base text-muted-foreground text-center max-w-xl mx-auto mt-3 mb-10`

**Modified file:** `src/components/marketing/CredibilityPricing.tsx` (accept `briefCount` prop)

---

### Section 4: Final CTA (Closing the Decision Loop)

**No changes from v1.** The Decision-First styled closing CTA (BOTTOM LINE + ACTION NEEDED labels) is one of v1's strongest elements — meta-communication at its best.

**Existing file:** `src/components/marketing/FinalCTA.tsx`

---

### Section 5: Footer

**No changes from v1.**

**Existing file:** `src/components/marketing/Footer.tsx`

---

## Files Summary

### Modified files (4)

| File | Changes |
|------|---------|
| `src/components/marketing/HeroSection.tsx` | New headline, new subheadline, updated trust line with live count, mobile layout reorder with compact visual |
| `src/components/marketing/ProductVisual.tsx` | Add `compact` prop: when true, show only BOTTOM LINE + WHY IT MATTERS rows with bottom fade gradient |
| `src/components/marketing/RecipeShowcase.tsx` | Remove RecipeShowcaseInput. Add CTA card with example prompts. |
| `src/components/marketing/CredibilityPricing.tsx` | Replace "Daily briefs, delivered" metric with live brief count |

### Deleted files (1)

| File | Why |
|------|-----|
| `src/components/marketing/RecipeShowcaseInput.tsx` | Text input replaced by CTA card (broken promise fix) |

### New files (0)

No new files needed — all changes modify existing components.

### Data dependency (1)

| Dependency | Details |
|------------|---------|
| Brief count query | `SELECT COUNT(*) FROM digests` (or similar). Fetched server-side in `(marketing)/page.tsx`, passed as prop to HeroSection and CredibilityPricing. Cached via ISR (12h). Fallback: hide metric if count < 100. |

### Modified files (additional, for data flow)

| File | Changes |
|------|---------|
| `src/app/(marketing)/page.tsx` | Fetch brief count server-side, pass as prop to HeroSection and CredibilityPricing |

---

## Responsive Behavior

| Section | Desktop (lg+) | Tablet (md) | Mobile |
|---------|--------------|-------------|--------|
| Header | Full nav inline | Full nav inline | Hamburger + visible primary CTA |
| Hero | 2 columns (50/50) | 2 columns | **Stacked: text → CTAs → compact visual → trust line** |
| Recipes | 3-col grid + CTA card below | 3-col grid + CTA card below | 1-col stack + CTA card |
| Credibility metrics | 4-col row | 4-col row | 2x2 grid |
| Pricing | 4-col (via PricingTable) | 2-col | 1-col stack |
| Final CTA | Centered card, inline buttons | Same | Full-width, stacked buttons |
| Footer | 3-col grid | 3-col | 1-col stack |

---

## Verification Checklist

### V1 checks retained:
1. `pnpm tsc --noEmit` — no type errors
2. `pnpm build` — production build succeeds
3. Visit `/` — all 4 sections render with header + footer
4. Mobile viewport — sections stack correctly, hamburger works, CTAs full-width
5. Dark mode — verify landing page renders correctly in dark mode
6. Auth states — unauthenticated: "Get Started Free" + "Sign In"; authenticated: "Dashboard"
7. Links work — "Get Started Free" → `/sign-up`, "Explore Briefs" → `/explore`, recipe card CTAs → `/explore/[id]`
8. `/pricing` page — still works within new (marketing) layout
9. Zero instances of the word "news" on the landing page
10. Zero instances of "AI-powered", "smart", "revolutionary", "comprehensive", "solution", "empower"
11. AI mentioned at most once as mechanism, never as value proposition
12. App name appears correctly in header logo, footer, and page metadata
13. **Design theme conformance:** All cards use `rounded-md`, all shadows ≤ `shadow-lg`, no decorative transforms, all hover transitions use `duration-150`
14. **Focus indicators:** Tab through all interactive elements — verify `ring-[3px]` focus ring is visible
15. **Reduced motion:** Test with DevTools `Rendering > Emulate prefers-reduced-motion: reduce` — verify no animations persist

### V2 new checks:
16. **Hero headline reads:** "Describe what matters. We deliver the signal." (not old "Clarity before your morning meeting")
17. **Trust line shows live metric** when brief count ≥ 100 (e.g., "1,200+ briefs delivered")
18. **Trust line falls back** when brief count < 100 (shows "50+ curated watches · Free to follow · No credit card")
19. **Mobile hero:** compact ProductVisual (2 rows + fade) visible above fold on iPhone 14/15 viewport
20. **No text input** in recipe showcase section — replaced by CTA card
21. **CTA card** shows 3-4 example prompts in italic, links to `/sign-up`
22. **"Describe your own" input field** no longer exists anywhere on the page
23. **Brief count** displayed consistently between hero trust line and credibility metrics strip
24. **Old headline "Clarity before your morning meeting"** appears zero times on the page
