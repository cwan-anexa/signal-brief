# Landing Page Implementation Plan

## Context

Implement the evidence-based landing page redesign per `docs/design/ux/landing-page-design.md`. The current `src/app/page.tsx` is a placeholder. Replace with a 4-section marketing page under the existing `(marketing)` route group.

**Key findings from codebase analysis:**

1. **PricingTable conformance issue:** `src/components/PricingTable.tsx` uses hardcoded colors (`bg-white`, `text-gray-900`, `border-blue-600`, `rounded-2xl`) instead of design tokens. Must be refactored before reuse on landing page.

2. **`getFeaturedTrackers()` has no limit param:** Returns ALL featured trackers. We'll slice to 3 client-side rather than modifying the repository (small change surface, featured set is ~5-10 items).

3. **No Sheet component:** `src/components/ui/sheet.tsx` doesn't exist. Install via `pnpm dlx shadcn@latest add sheet` for mobile menu.

4. **Existing pricing page** at `src/app/(marketing)/pricing/page.tsx` also uses hardcoded colors (`bg-white`, `text-gray-900`). After this work, it uses the shared marketing layout and design tokens.

5. **No schema or API changes needed.** `getFeaturedTrackers()` does 2 indexed queries with in-memory merge — already optimized.

---

## Files Summary

### Reuse (Read)
| File | Purpose |
|------|---------|
| `src/components/PricingTable.tsx` | Pricing tiers — needs token refactor |
| `src/components/digest/ExecutiveSummary.tsx` | Layout reference for ProductVisual |
| `src/components/explore/ExploreTrackerCard.tsx` | Styling reference for RecipeCard |
| `src/lib/supabase/server.ts` | `createServerClient()` for auth |
| `src/lib/db/repositories/curated-tracker-repository.ts` | `getFeaturedTrackers()` data source |

### Modify (4 files)
| File | Changes |
|------|---------|
| `src/app/page.tsx` | Delete (replaced by `(marketing)/page.tsx`) |
| `src/app/layout.tsx` | Update metadata: title → "SignalBrief", description updated |
| `src/components/PricingTable.tsx` | Replace hardcoded colors with design tokens, `rounded-2xl` → `rounded-md`, add `data-testid` |
| `src/app/(marketing)/pricing/page.tsx` | Remove inline header/wrapper, update to design tokens, inherits marketing layout |

### Create (11 new files)
| File | Type | Purpose |
|------|------|---------|
| `src/app/(marketing)/layout.tsx` | Server | Marketing layout: MarketingHeader + Footer |
| `src/app/(marketing)/page.tsx` | Server | Landing page composition |
| `src/components/marketing/MarketingHeader.tsx` | Client | Auth-aware sticky nav + mobile Sheet menu |
| `src/components/marketing/HeroSection.tsx` | Static | Hero: headline + ProductVisual |
| `src/components/marketing/ProductVisual.tsx` | Static | Hardcoded ExecutiveSummary sample |
| `src/components/marketing/RecipeShowcase.tsx` | Server | 3 featured watches + "describe your own" |
| `src/components/marketing/RecipeShowcaseInput.tsx` | Client | Input + submit for "describe your own" (needs state) |
| `src/components/marketing/RecipeCard.tsx` | Static | Simplified ExploreTrackerCard (no auth) |
| `src/components/marketing/CredibilityPricing.tsx` | Static | Metrics strip + PricingTable |
| `src/components/marketing/FinalCTA.tsx` | Static | Decision-First styled CTA |
| `src/components/marketing/Footer.tsx` | Static | Minimal 3-column footer |

---

## Data & Query Analysis

### Data Source

**Repository function:** `getFeaturedTrackers(supabase)` in `src/lib/db/repositories/curated-tracker-repository.ts`

**Query pattern (2 queries):**
1. `SELECT * FROM trackers WHERE is_curated=true AND is_featured=true ORDER BY created_at DESC` — indexed on `is_curated`, `is_featured`
2. `SELECT * FROM digests WHERE tracker_id IN (...) AND status='completed' ORDER BY created_at DESC` — indexed on `tracker_id`
3. In-memory merge → `TrackerWithDigest[]`

**Performance assessment:** No N+1 queries. Both queries use indexed columns. Featured tracker set is small (~5-10). No optimization needed.

**Landing page usage:**
- Call `getFeaturedTrackers(supabase)` in a server-side utility
- Slice first 3: `trackers.slice(0, 3)`
- Pass to `RecipeCard` components

**Data fields for RecipeCard:**
| Field | Source | Display |
|-------|--------|---------|
| `tracker.title` | trackers table | Card title |
| `tracker.description` | trackers table | Intelligence recipe block |
| `tracker.template_category` | trackers table | Category badge |
| `tracker.latestDigest?.created_at` | digests table | "Updated {timeAgo}" |
| `tracker.id` | trackers table | Link → `/explore/${id}` |
| `tracker.latestDigest` existence | digests table | "View Latest Brief" vs "Coming Soon" |

**No database schema changes. No new API endpoints. No new repository functions.**

### PricingTable Token Refactor

| Hardcoded Class | Design Token Replacement | Reason |
|-----------------|--------------------------|--------|
| `bg-white` | `bg-card` | Semantic surface token |
| `text-gray-900` | `text-card-foreground` | Semantic text token |
| `text-gray-600` | `text-muted-foreground` | De-emphasized text |
| `text-gray-700` | `text-foreground` | Standard text |
| `border-gray-200` | `border-border` | Standard border |
| `border-blue-600` | `border-primary` | Brand color |
| `bg-blue-600` | `bg-primary` | Brand color |
| `text-white` (on blue) | `text-primary-foreground` | Contrast text on brand |
| `text-green-500` | `text-accent` | Checkmark color |
| `rounded-2xl` | `rounded-md` | Cards use 6px (design theme §5) |
| `shadow-lg` (highlight tier) | `shadow-md` | Cards max shadow-md at hover (design theme §5) |

---

## Workstream Breakdown

### WS1: Foundation — Layout, Header, Footer, Sheet, PricingTable Refactor
**Dependencies:** None
**Files:** 6 created/modified

**Pre-task: Install Sheet component**
```bash
pnpm dlx shadcn@latest add sheet
```

**Task 1: Create `src/app/(marketing)/layout.tsx`**
- Server component
- Fetch auth state: `createServerClient()` → `supabase.auth.getUser()`
- Render: `<MarketingHeader isAuthenticated={!!user} />` + `<main>{children}</main>` + `<Footer />`
- `data-testid="marketing-layout"`

**Task 2: Create `src/components/marketing/MarketingHeader.tsx`**
- `"use client"` — needs Sheet state for mobile menu
- Props: `isAuthenticated: boolean` (resolved in layout server component)
- Sticky: `sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border/40`
- Container: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Desktop nav (hidden on mobile `hidden md:flex`):
  - Logo: `text-lg font-semibold tracking-tight` → link to `/`
  - Nav links: Explore (`/explore`), Pricing (`/pricing`) — `text-sm text-muted-foreground hover:text-foreground transition-colors`
  - Auth buttons:
    - Logged out: "Sign In" (`Button variant="ghost" size="sm"` → `/login`) + "Get Started Free" (`Button size="sm"` → `/signup`)
    - Logged in: "Dashboard" (`Button variant="ghost" size="sm"` → `/feed`)
- Mobile (visible on mobile `flex md:hidden`):
  - Logo + "Get Started Free" button (always visible) + hamburger icon button → opens `Sheet`
  - Sheet content: nav links + auth buttons stacked vertically
  - Hamburger: `aria-label="Open menu"` with `Menu` icon from lucide-react
- `data-testid="marketing-header"`, `data-testid="mobile-menu-trigger"`, `data-testid="marketing-nav"`

**Task 3: Create `src/components/marketing/Footer.tsx`**
- `border-t border-border py-12`
- Container: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Grid: `grid grid-cols-1 sm:grid-cols-3 gap-8`
  - Col 1: Logo "SignalBrief" — `text-lg font-semibold`
  - Col 2: "Product" heading + links: "Explore Briefs" → `/explore`, "Pricing" → `/pricing`
  - Col 3: "Legal" heading + links: "Privacy Policy" → `/privacy`, "Terms of Service" → `/terms`
- Column headings: `text-sm font-semibold text-foreground mb-3`
- Links: `text-sm text-muted-foreground hover:text-foreground transition-colors` in `space-y-2`
- Copyright: `text-xs text-muted-foreground mt-8 pt-8 border-t border-border/50` — "© 2026 SignalBrief. All rights reserved."
- `data-testid="marketing-footer"`

**Task 4: Refactor `src/components/PricingTable.tsx`**
- Replace all hardcoded colors per token table above
- `rounded-2xl` → `rounded-md` on tier cards
- `shadow-lg` → `shadow-md` on highlighted tier
- Add `data-testid="pricing-tier-{tierKey}"` to each tier card div
- "Recommended" badge: `bg-blue-600` → `bg-primary`, `text-white` → `text-primary-foreground`, `rounded-full` stays (count/pill badges use `rounded-full` per design theme §6)

**Task 5: Update `src/app/(marketing)/pricing/page.tsx`**
- Remove `bg-white` wrapper → remove entirely (layout provides structure)
- Remove inline `<h1>` and `<p>` header — simplify to just content
- Replace `text-gray-900` / `text-gray-600` with `text-foreground` / `text-muted-foreground`
- Update metadata title: "Pricing - SignalBrief"
- Page now inherits MarketingHeader + Footer from shared layout

---

### WS2: Hero Section
**Dependencies:** None (parallel with WS1)
**Files:** 2 created

**Task 1: Create `src/components/marketing/ProductVisual.tsx`**
- Static component, no props
- Hardcoded sample data
- Wrapper: `shadow-lg border border-border rounded-md overflow-hidden bg-card`
- Mini header bar with watch title and date
- 4 labeled rows: BOTTOM LINE, WHY IT MATTERS, ACTION NEEDED, WATCH FOR
- ACTION NEEDED label uses `text-highlight` (amber/gold)
- `data-testid="product-visual"`, `data-testid="product-visual-header"`

**Task 2: Create `src/components/marketing/HeroSection.tsx`**
- Section: `py-16 lg:py-24`
- 2-column grid (text left, ProductVisual right)
- Headline: `text-3xl sm:text-4xl lg:text-5xl` — "Clarity before your morning meeting."
- Subheadline, 2 CTAs, trust line
- `data-testid="hero-section"`, `data-testid="hero-headline"`, `data-testid="hero-cta-primary"`, `data-testid="hero-cta-secondary"`

---

### WS3: Recipe Showcase
**Dependencies:** None (parallel with WS1/WS2)
**Files:** 3 created

**Task 1: Create `src/lib/api/fetch-featured-watches.ts`**
- Server-side async function `fetchFeaturedWatches()`
- Calls `getFeaturedTrackers(supabase)`
- Returns `trackers.slice(0, 3)` (limit to 3)
- Wraps in try/catch → returns `[]` on failure

**Task 2: Create `src/components/marketing/RecipeCard.tsx`**
- Props: `{ tracker: TrackerWithDigest }`
- Card: `rounded-md shadow-sm hover:shadow-md transition-shadow duration-150`
- Intelligence recipe block: `bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground`
- Metrics row with timestamp and count
- CTA: "View Latest Brief" or "Coming Soon"
- `data-testid="recipe-card"`, etc.

**Task 3: Create `src/components/marketing/RecipeShowcase.tsx` + `RecipeShowcaseInput.tsx`**
- RecipeShowcase: Server component, fetches data, renders 3 cards + input
- RecipeShowcaseInput: Client component with `useState` for input value
- Input submits to `/signup?description={encoded}`
- `data-testid="recipe-showcase"`, `data-testid="recipe-showcase-input"`, `data-testid="recipe-showcase-submit"`

---

### WS4: Credibility + Pricing, Final CTA, Page Assembly
**Dependencies:** WS1 must be complete
**Files:** 3 created, 2 modified

**Task 1: Create `src/components/marketing/CredibilityPricing.tsx`**
- Metrics strip: 4 items in 2x2 grid (mobile) or 4-col (desktop)
- Pricing heading + subheading
- `<PricingTable currentTier={null} />`
- Link to `/pricing`
- `data-testid="credibility-pricing"`, `data-testid="pricing-table-wrapper"`

**Task 2: Create `src/components/marketing/FinalCTA.tsx`**
- Block: `bg-muted/50 border border-border/50 rounded-md p-8 sm:p-10`
- "BOTTOM LINE" and "ACTION NEEDED" labels
- 2 CTAs
- `data-testid="final-cta"`, `data-testid="final-cta-primary"`, `data-testid="final-cta-secondary"`

**Task 3: Create `src/app/(marketing)/page.tsx`**
- Server component, composes all sections
- `data-testid="landing-page"`

**Task 4: Delete `src/app/page.tsx`**

**Task 5: Update `src/app/layout.tsx`**
- Metadata title → "SignalBrief"
- Description updated

---

### WS5: E2E Test Suite
**Dependencies:** WS1-WS4 complete
**File:** `e2e/landing-page.spec.ts`

**Test Cases (10):**
1. Landing page loads all sections
2. Hero section displays headline and CTAs
3. Recipe showcase displays featured watches
4. Describe-your-own input navigates to signup
5. Header shows auth buttons when logged out
6. Header shows dashboard when logged in
7. Mobile menu opens and closes
8. Pricing table renders 4 tiers
9. Final CTA displays Decision-First labels
10. Footer renders all links

---

## Design Theme Conformance Checklist

| Rule | Spec | Applies To |
|------|------|-----------|
| Card radius | `rounded-md` (6px) | RecipeCard, ProductVisual, FinalCTA block, PricingTable tiers |
| Button radius | `rounded-lg` (8px) | All `<Button>` instances |
| Card shadow rest | `shadow-sm` | RecipeCard |
| Card shadow hover | `shadow-md` + `transition-shadow duration-150` | RecipeCard |
| Max shadow | `shadow-lg` | ProductVisual only |
| Hover transitions | `duration-150` | All interactive hover effects |
| Intelligence recipe | `bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground` | RecipeCard recipe block |
| Focus indicators | `focus-visible:ring-[3px] focus-visible:ring-ring/50` | All interactive |
| No decorative transforms | No `rotate`, `skew`, `perspective` | ProductVisual |
| Semantic colors only | No `gray-*`, `blue-*`, `green-*` | All new components + PricingTable refactor |
| Hero headline exception | `text-3xl sm:text-4xl lg:text-5xl` | Hero only |
| Footer links | `hover:text-foreground transition-colors` | Footer nav links |

---

## Verification Steps

### 1. Type Check
```bash
pnpm tsc --noEmit
```

### 2. Unit Tests
```bash
pnpm test src/components/marketing
pnpm test src/components/__tests__/PricingTable
```

### 3. Production Build
```bash
pnpm build
```

### 4. E2E Tests
```bash
pnpm test:e2e e2e/landing-page.spec.ts
```

### 5. Visual Verification
- `/` → all 4 sections + header + footer render
- Mobile viewport → stacked layout, hamburger works
- Dark mode → all sections render correctly
- Auth states → header changes for logged in / logged out
- Recipe cards → link to real `/explore/[id]` pages
- "Describe your own" → `/signup?description={text}`
- `/pricing` → works within marketing layout
- Tab navigation → focus rings visible

### 6. Banned Words Check
- Zero instances of "news" on landing page
- Zero instances of: "AI-powered", "smart", "revolutionary", "comprehensive", "solution", "empower"
- AI mentioned at most once as mechanism
- App name "SignalBrief" in header, footer, metadata
