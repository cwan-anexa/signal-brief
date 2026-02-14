# Landing Page Design & Implementation Plan

**Version:** 1.0
**Date:** 2026-02-13
**Status:** Ready for Implementation

## Context

The landing page redesigns from evidence-based first principles for the target audience: C-suite executives, company decision-makers, and SMB owner-operators.

**Critical design principle:** The landing page must practice **"Decision Over Noise"** in its own design — mirroring our core product values. This means fewer sections, each earning its place through evidence.

**Reference:** [Core Design Philosophy](core-design-philosophy.md) — vocabulary, naming decisions, design principles, and positioning guidance.

---

## Page Structure: The Intelligence Brief About the Product

The landing page is structured as an intelligence brief itself — practicing what we preach. The executive's decision chain drives the section order, not a generic SaaS template:

```
0. Marketing Header (sticky, auth-aware)
1. ABOVE THE FOLD: "What is this + why should I care?" — Hero with live product sample
2. PROOF: "Show me it's real." — Intelligence recipe showcase (the "aha moment")
3. CREDIBILITY: "Can I trust this?" — Usage metrics + pricing transparency
4. DECISION: "What do I do?" — Final CTA
5. Footer
```

**4 sections, not 8.** Every section removed is noise eliminated. No "How It Works" tutorial (executives don't want to learn your process). No "Features" grid (that's a comparison checklist, not persuasion). No testimonials section (we don't have credible ones yet — fake ones destroy executive trust instantly).

---

## Section Design

### Section 0: Marketing Header

**Purpose:** Navigation + auth CTAs. Must not distract from the hero.

**Specs:**
- `sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border/40`
- Logo: `text-lg font-semibold tracking-tight` link to `/`
- Nav: `text-sm text-muted-foreground hover:text-foreground transition-colors`
- Primary CTA: `Button size="sm"` (primary)
- Sign In: `Button variant="ghost" size="sm"`
- Mobile: `Sheet` component for hamburger; "Get Started Free" stays visible outside the sheet
- Auth-aware: authenticated users see "Dashboard" instead of Sign In/Get Started

**New: `src/components/marketing/MarketingHeader.tsx`**
- Server component that checks auth via `createServerClient`
- Client wrapper for mobile menu state only

---

### Section 1: Hero (Above the Fold — Must Carry the Full Argument)

**Purpose:** In 5-8 seconds, the executive must understand: (1) what this is, (2) who it's for, (3) what they get, and (4) what to do next. The product visual proves the claim by showing ACTUAL OUTPUT.

**Layout:** Two-zone — left text (50%), right product sample (50%). On mobile: stacked.

**Copy:**

- **Headline:** `Clarity before your morning meeting.`
  - Class: `text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]`
  - **Theme exception:** Hero headline intentionally exceeds app typography scale (`text-2xl` page title) — marketing hero requires larger display type for conversion impact.

- **Subheadline:** `Describe what matters to your business. Get structured briefs that surface what changed, why it matters, and what to do next.`
  - Class: `text-base sm:text-lg text-muted-foreground leading-relaxed max-w-lg mt-5`

- **CTAs:**
  - `Get Started Free` → `/signup` — `Button size="lg"` primary
  - `Explore Briefs` → `/explore` — `Button variant="outline" size="lg"`
  - Layout: `flex flex-col sm:flex-row gap-3 mt-8`

- **Trust line:** `50+ curated watches · Free to follow · No credit card`
  - Class: `text-sm text-muted-foreground mt-6 flex flex-wrap items-center gap-x-2`

**Product Visual:**

**New: `src/components/marketing/ProductVisual.tsx`**

This is NOT a screenshot. It's the actual `ExecutiveSummary` component rendered with hardcoded sample data. This proves the product is real and shows executives exactly what they'd receive.

- Reuse the same layout pattern from `src/components/digest/ExecutiveSummary.tsx`: the 4 labeled rows (BOTTOM LINE, WHY IT MATTERS, ACTION NEEDED, WATCH FOR)
- Wrapped in: `shadow-lg border border-border rounded-md overflow-hidden bg-card` (design theme: `shadow-lg` max, `rounded-md` for cards)
- Mini header bar: watch title + date — `px-4 pt-3 pb-2 border-b border-border/50`
  - Title: `text-sm font-semibold` — "AI Disruption in Financial Services"
  - Date: `text-xs text-muted-foreground` — "Friday, February 14, 2026 · 6:00 AM"
- No decorative transforms — design principle #1: "No decorative elements. Every pixel earns its place."

**Container specs:**
- Section: `py-16 lg:py-24`
- Inner: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Grid: `grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center`

**New: `src/components/marketing/HeroSection.tsx`**

---

### Section 2: Watch Showcase (The "Aha Moment")

**Purpose:** Show the core differentiator — natural language watch prompts. The executive must think: "This isn't a feed. I could describe MY specific concern and get structured briefs about it."

**Key design decisions:**

1. **These cards link to real `/explore` pages** — not mockups. The "View Latest Brief" buttons go to `/explore/[id]`. This lets executives experience the product before signing up (our "show, don't gate" principle).

2. **The "or describe your own" input** is a text field with placeholder `"Watch for..."` and a "Get Started" button. It links to `/signup` with the watch description as a query param for post-signup prefill.

3. **Cards are simplified `ExploreTrackerCard`** — same intelligence recipe block styling (`bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm`), same metrics row, same CTA. But static — no FollowButton (requires auth).

**Specs:**
- Section: `bg-muted/20 py-16 lg:py-24 border-y border-border/30`
- Container: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Heading: `text-2xl font-bold tracking-tight text-center` (design theme: page title scale)
- Subheading: `text-base text-muted-foreground text-center max-w-xl mx-auto mt-3`
- Grid: `grid grid-cols-1 md:grid-cols-3 gap-6 mt-12`
- Recipe cards: `rounded-md shadow-sm hover:shadow-md transition-shadow duration-150` (design theme: card specs)
- "or describe your own" divider: `text-xs font-medium uppercase tracking-wider text-muted-foreground text-center mt-10 mb-6` with horizontal rules on each side
- Input row: `flex gap-3 max-w-2xl mx-auto` — Input (`flex-1 h-11 rounded-md`) + Button (`shrink-0`)

**New files:**
- `src/components/marketing/RecipeShowcase.tsx` — Section wrapper
- `src/components/marketing/RecipeCard.tsx` — Static simplified ExploreTrackerCard

---

### Section 3: Credibility + Pricing (Trust Through Transparency)

**Purpose:** Answer "Can I trust this?" and "What does it cost?" in one section. Transparent pricing is the single biggest B2B trust signal (Unbounce 2025).

**Credibility metrics (top strip):**

4 metrics, evenly spaced, horizontally:

| Metric | Value | Why it works |
|--------|-------|-------------|
| Watches | "50+ curated watches" | Quantifies the content universe |
| Delivery | "Daily briefs, delivered" | Time compression promise |
| Quality | "Distilled, not aggregated" | Differentiator: we do the thinking |
| Access | "Free to explore, no card required" | Friction removal |

- Layout: `grid grid-cols-2 md:grid-cols-4 gap-6 text-center`
- Metric value: `text-lg font-semibold text-foreground`
- Metric label: `text-sm text-muted-foreground mt-1`

**Pricing sub-section:**

- Heading: `Start free. Scale when ready.`
- Subheading: `All curated watches are free to follow. Pay only for custom watches and automation.`
- **Reuse:** `PricingTable` component with `currentTier={null}` — direct import, no wrapper needed
- Link below: `See full pricing details →` → `/pricing`

**Specs:**
- Section: `py-16 lg:py-24`
- Container: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- Heading: `text-2xl font-bold tracking-tight text-center mt-12`
- Subheading: `text-base text-muted-foreground text-center max-w-xl mx-auto mt-3 mb-10`

**New: `src/components/marketing/CredibilityPricing.tsx`**

---

### Section 4: Final CTA (Closing the Decision Loop)

**Purpose:** The "earned CTA" for the ~50% who scroll past the fold. Restates the value proposition in a single breath. References the product's own framework — this IS the Bottom Line of the landing page.

**Key design decision:** The CTA block USES the product's own Decision-First label system (BOTTOM LINE, ACTION NEEDED). This is meta-communication: the landing page practices what the product delivers.

**Content:**

```
BOTTOM LINE

One watch. Daily signals. A structured brief
before your first meeting. Noise distilled.
Risks defined. Actions clear.

ACTION NEEDED

[Get Started Free]  [Explore Curated Briefs]
```

**Specs:**
- Section: `py-16 lg:py-20`
- Container: `max-w-3xl mx-auto px-4 sm:px-6 lg:px-8`
- Block: `bg-muted/50 border border-border/50 rounded-md p-8 sm:p-10` (design theme: containers use `rounded-md`)
- "BOTTOM LINE" label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3`
- Body: `text-base sm:text-lg leading-relaxed text-foreground`
- "ACTION NEEDED" label: `text-xs font-semibold uppercase tracking-wider text-highlight mt-6 mb-4`
- CTAs: `flex flex-col sm:flex-row gap-3`
  - Primary: `Button size="lg"` → `/signup`
  - Secondary: `Button variant="outline" size="lg"` → `/explore`

**New: `src/components/marketing/FinalCTA.tsx`**

---

### Section 5: Footer

**Purpose:** Standard links, brand mark. Minimal — executives don't browse footers, but absence signals amateur build.

**Content:**

```
[Logo]          [Product]         [Legal]
                Explore Briefs    Privacy Policy
                Pricing           Terms of Service

© 2026 SignalBrief. All rights reserved.
```

**Specs:**
- `border-t border-border py-12`
- `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- `grid grid-cols-1 sm:grid-cols-3 gap-8`
- Links: `text-sm text-muted-foreground hover:text-foreground transition-colors`
- Copyright: `text-xs text-muted-foreground mt-8 pt-8 border-t border-border/50`
- Deliberately sparse — only real links

**New: `src/components/marketing/Footer.tsx`**

---

## Files Summary

### New files (10)

| File | Purpose |
|------|---------|
| `src/app/(marketing)/layout.tsx` | Marketing layout (MarketingHeader + Footer) |
| `src/app/(marketing)/page.tsx` | Landing page (4 sections composed) |
| `src/components/marketing/MarketingHeader.tsx` | Sticky auth-aware nav with mobile Sheet menu |
| `src/components/marketing/HeroSection.tsx` | Hero: headline + product visual |
| `src/components/marketing/ProductVisual.tsx` | Static ExecutiveSummary with sample data |
| `src/components/marketing/RecipeShowcase.tsx` | Intelligence recipe section + "describe your own" input |
| `src/components/marketing/RecipeCard.tsx` | Static simplified ExploreTrackerCard |
| `src/components/marketing/CredibilityPricing.tsx` | Metrics strip + PricingTable |
| `src/components/marketing/FinalCTA.tsx` | Decision-First styled closing CTA |
| `src/components/marketing/Footer.tsx` | Minimal site footer |

### Modified files (2)

| File | Changes |
|------|---------|
| `src/app/page.tsx` | Remove (replaced by `(marketing)/page.tsx`) |
| `src/app/layout.tsx` | Update metadata title to `SignalBrief` and description for SEO |

---

## Responsive Behavior

| Section | Desktop (lg+) | Tablet (md) | Mobile |
|---------|--------------|-------------|--------|
| Header | Full nav inline | Full nav inline | Hamburger + visible primary CTA |
| Hero | 2 columns (50/50) | 2 columns | Stacked (text → visual) |
| Recipes | 3-col grid + centered input | 3-col grid | 1-col stack, full-width input |
| Credibility metrics | 4-col row | 4-col row | 2x2 grid |
| Pricing | 4-col (via PricingTable) | 2-col | 1-col stack |
| Final CTA | Centered card, inline buttons | Same | Full-width, stacked buttons |
| Footer | 3-col grid | 3-col | 1-col stack |

---

## Implementation Order

1. **Layout infrastructure** — `(marketing)/layout.tsx`, MarketingHeader, Footer
2. **Hero** — HeroSection + ProductVisual (highest impact, must be perfect)
3. **Recipe Showcase** — RecipeShowcase + RecipeCard + "describe your own" input
4. **Credibility + Pricing** — CredibilityPricing with PricingTable reuse
5. **Final CTA** — FinalCTA with Decision-First labels
6. **Page composition** — Wire sections into `(marketing)/page.tsx`, remove old `page.tsx`, update layout.tsx metadata
7. **Polish** — Mobile testing, responsive edge cases, dark mode check across all 3 palettes

---

## Verification Checklist

1. `pnpm tsc --noEmit` — no type errors
2. `pnpm build` — production build succeeds
3. Visit `/` — all 4 sections render with header + footer
4. Mobile viewport — all sections stack correctly, hamburger works, CTAs are full-width
5. Dark mode — verify landing page renders correctly in dark mode
6. Auth states — unauthenticated: "Get Started Free" + "Sign In"; authenticated: "Dashboard"
7. Links work — "Get Started Free" → `/signup`, "Explore Briefs" → `/explore`, recipe card CTAs → `/explore/[id]`
8. `/pricing` page — still works within new (marketing) layout
9. "Describe your own" input → `/signup?description={input}` with URL encoding
10. Zero instances of the word "news" on the landing page
11. Zero instances of "AI-powered", "smart", "revolutionary", "comprehensive", "solution", "empower"
12. AI mentioned at most once as mechanism, never as value proposition
13. App name appears correctly in header logo, footer, and page metadata
14. **Design theme conformance:** All cards use `rounded-md`, all shadows ≤ `shadow-lg`, no decorative transforms, all hover transitions use `duration-150`
15. **Focus indicators:** Tab through all interactive elements — verify `ring-[3px]` focus ring is visible
16. **Reduced motion:** Test with DevTools `Rendering > Emulate prefers-reduced-motion: reduce` — verify no animations persist
