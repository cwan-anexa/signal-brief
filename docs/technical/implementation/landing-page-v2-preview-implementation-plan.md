# Engineering Plan: Landing Page V2 (Preview Mode)

## Context

The landing page v2 design (`docs/design/ux/Pending/landing-page-design-v2.md`) introduces 7 changes to the existing landing page: new headline/subheadline, live brief count metric, mobile compact layout, CTA card replacing text input, and example prompts. The user wants v2 implemented as a **preview** so both versions coexist and can be toggled in dev for side-by-side comparison — v1 remains the default production experience.

**Approach: Server-side preview branching in page.tsx** — Read the `preview-mode` cookie server-side (dev-only) to conditionally render v1 or v2 components. Zero changes to v1 components. V2 components are new files in `src/components/marketing/preview/`. Production ISR preserved via dead-code elimination of the dev-only branch.

---

## 1. Implementation Overview

**What's being built:** V2 variants of 3 landing page sections (Hero, RecipeShowcase, CredibilityPricing) behind the existing preview system toggle, plus a `compact` prop on the shared ProductVisual component.

**Key challenges:**
- ISR preservation: `page.tsx` uses `revalidate = 43200`. Reading cookies makes pages dynamic. Solution: dynamic-import `cookies()` inside a `process.env.NODE_ENV === "development"` guard — dead-code eliminated in production builds.
- RecipeShowcase is currently an async server component that fetches its own data. V2 path needs data fetched at page level and passed as props.
- PreviewToolbar not in marketing layout — needs to be added for dev toggling.

**New capabilities:** Live brief count from digests table, compact ProductVisual for mobile, CTA card with example prompts.

---

## 2. Architecture & Data Model

### Database Changes
- **No schema changes.** Brief count uses existing `digests` table: `SELECT COUNT(*) FROM digests WHERE status = 'completed'`.

### API Changes
- **New repository method:** `DigestRepository.getCompletedCount()` — returns total completed digests count.
- **New server utility:** `src/lib/api/fetch-brief-count.ts` — anonymous Supabase client (same pattern as `fetch-featured-watches.ts`) for static-compatible fetching.

### Component Hierarchy
```
page.tsx (server, ISR)
  ├─ [dev+preview OFF] V1 path (unchanged)
  │   ├─ HeroSection
  │   ├─ RecipeShowcase (async, self-fetching)
  │   ├─ CredibilityPricing
  │   └─ FinalCTA
  └─ [dev+preview ON] V2 path
      ├─ HeroSectionV2 (briefCount, compact ProductVisual)
      ├─ RecipeShowcaseV2 (watches prop, CTA card)
      ├─ CredibilityPricingV2 (briefCount)
      └─ FinalCTA (unchanged, reused)
```

### Repository & Actor Pattern Compliance
- Brief count query goes through `DigestRepository` (repository pattern ✅).
- This is a public/anonymous read (landing page) — no Actor context needed (same pattern as `fetchFeaturedWatches` which uses anonymous Supabase client).

---

## 3. Code Reuse Analysis

| Existing Asset | Reused In | How |
|---|---|---|
| `src/lib/preview/feature-flags.ts` | Preview toggling | Existing `preview-mode` cookie mechanism |
| `src/components/preview/PreviewToolbar.tsx` | Marketing layout | Import into marketing layout (dev-only) |
| `src/lib/api/fetch-featured-watches.ts` | Pattern reference | Same anonymous-client pattern for brief count |
| `src/lib/db/repositories/digest-repository.ts` | Brief count query | Add `getCompletedCount()` method |
| `src/components/marketing/ProductVisual.tsx` | HeroSectionV2 | Add optional `compact` prop (backward-compatible) |
| `src/components/marketing/FinalCTA.tsx` | V2 page | Reused unchanged |
| `src/components/marketing/RecipeCard.tsx` | RecipeShowcaseV2 | Reused for recipe grid |

**Net-new components (3):** HeroSectionV2, RecipeShowcaseV2, CredibilityPricingV2 — justified because v1 must remain unchanged for comparison.

---

## 4. Database Performance Assessment

| Query | Complexity | Index | Notes |
|---|---|---|---|
| `SELECT COUNT(*) FROM digests WHERE status = 'completed'` | O(n) full scan | Consider index on `status` if table large | Cached via ISR (12h). Only runs on page render. Negligible cost. |

**Cost estimate:** Low. Single aggregate query, ISR-cached, no N+1 risk.

---

## 5. Workstream Breakdown

### Delta Tasks (V2 Changes)

**T1: Brief count data pipeline**
- Add `getCompletedCount()` to `src/lib/db/repositories/digest-repository.ts`
- Create `src/lib/api/fetch-brief-count.ts` (anonymous client, same pattern as `fetch-featured-watches.ts`)
- Fallback: returns 0 on error (page handles display logic)
- **Dependencies:** None
- **Complexity:** Small
- **Files:** `src/lib/db/repositories/digest-repository.ts`, `src/lib/api/fetch-brief-count.ts` (new)
- **Verification:** Call function, verify count matches `SELECT COUNT(*) FROM digests WHERE status = 'completed'`

**T2: ProductVisual compact mode**
- Add optional `compact?: boolean` prop to `src/components/marketing/ProductVisual.tsx`
- When `compact={true}`: show only BOTTOM LINE + WHY IT MATTERS rows, `max-h-[180px] overflow-hidden relative` with bottom fade gradient (`bg-gradient-to-t from-background`), plus "See full brief ↓" link
- When `compact` absent/false: current behavior (all 4 rows)
- **Dependencies:** None
- **Complexity:** Small
- **Files:** `src/components/marketing/ProductVisual.tsx`
- **Verification:** Render with `compact={true}` — only 2 rows visible with fade

**T3: HeroSectionV2 (Changes #1-4)**
- Create `src/components/marketing/preview/HeroSectionV2.tsx` (server component)
- Props: `{ briefCount: number }`
- New headline: "Describe what matters. We deliver the signal."
- New subheadline: "Set up a watch in plain language. Get structured briefs with what changed, why it matters, and what to do next."
- Trust line: `{X}+ briefs delivered · 50+ curated watches · Free to follow` when briefCount >= 100, else v1 fallback text
- Format count: round down to nearest 100 with "+" suffix
- Mobile layout: headline → subheadline → CTAs (stacked) → compact ProductVisual → trust line
- Desktop: 2-column grid (same as v1 but with new copy)
- Render `<ProductVisual compact />` on mobile, `<ProductVisual />` on desktop
- **Dependencies:** T1 (briefCount), T2 (compact prop)
- **Complexity:** Medium
- **Files:** `src/components/marketing/preview/HeroSectionV2.tsx` (new)
- **Verification:** Compare against v2 design spec §Hero. Check mobile layout order.

**T4: RecipeShowcaseV2 (Changes #5-6)**
- Create `src/components/marketing/preview/RecipeShowcaseV2.tsx` (server component)
- Props: `{ watches: TrackerWithDigest[] }`
- Same recipe card grid (reuse `RecipeCard`)
- Remove RecipeShowcaseInput — replace with CTA card below grid:
  - Dashed border card (`border-2 border-dashed border-border/60`), `max-w-sm mx-auto mt-8`
  - Pencil icon + "Create Your Own Watch" heading
  - 3 example prompts in `text-xs text-muted-foreground italic`
  - "Get Started" button → `/sign-up`
- **Dependencies:** None
- **Complexity:** Small
- **Files:** `src/components/marketing/preview/RecipeShowcaseV2.tsx` (new)
- **Verification:** No text input field exists. CTA card shows 3 example prompts.

**T5: CredibilityPricingV2 (Change #7)**
- Create `src/components/marketing/preview/CredibilityPricingV2.tsx` (server component)
- Props: `{ briefCount: number }`
- Replace "Daily briefs, delivered" metric with live `{X}+ briefs delivered`
- Same fallback as hero: if briefCount < 100, show "Daily briefs, delivered" (v1 text)
- Other 3 metrics unchanged. Pricing section unchanged.
- **Dependencies:** T1 (briefCount)
- **Complexity:** Small
- **Files:** `src/components/marketing/preview/CredibilityPricingV2.tsx` (new)
- **Verification:** Live metric displays when count >= 100. Falls back otherwise.

**T6: Preview integration — page.tsx + marketing layout**
- Create `src/lib/preview/server.ts` with `isPreviewMode()` helper:
  ```ts
  import { cookies } from "next/headers";
  export async function isPreviewMode(): Promise<boolean> {
    if (process.env.NODE_ENV !== "development") return false;
    if (process.env.NEXT_PUBLIC_ENABLE_PREVIEW !== "true") return false;
    const cookieStore = await cookies();
    return cookieStore.get("preview-mode")?.value === "true";
  }
  ```
- Update `src/app/(marketing)/page.tsx`:
  - Add dev-only preview branch using dynamic import:
    ```ts
    if (process.env.NODE_ENV === "development") {
      const { isPreviewMode } = await import("@/lib/preview/server");
      if (await isPreviewMode()) {
        const briefCount = await fetchBriefCount();
        const watches = await fetchFeaturedWatches();
        return (
          <div data-testid="landing-page-v2">
            <HeroSectionV2 briefCount={briefCount} />
            <RecipeShowcaseV2 watches={watches} />
            <CredibilityPricingV2 briefCount={briefCount} />
            <FinalCTA />
          </div>
        );
      }
    }
    // v1 path unchanged below
    ```
  - Dynamic imports ensure `cookies()` is never bundled in production → ISR preserved
- Add PreviewToolbar to `src/app/(marketing)/layout.tsx` (dev-only):
  ```tsx
  {process.env.NODE_ENV === "development" &&
   process.env.NEXT_PUBLIC_ENABLE_PREVIEW === "true" &&
    <PreviewToolbar />}
  ```
- **Dependencies:** T1, T3, T4, T5
- **Complexity:** Medium
- **Files:** `src/lib/preview/server.ts` (new), `src/app/(marketing)/page.tsx`, `src/app/(marketing)/layout.tsx`
- **Verification:** Toggle preview in toolbar → landing page swaps between v1 and v2. Production build (`pnpm build`) succeeds with ISR.

### Gap Tasks
No gap tasks. V1 components remain unchanged — existing implementation gaps (auth provider mismatch in marketing layout, credibility metric format) are out of scope for this preview feature.

### Dependency Graph
```
[T1, T2, T4] → T3 → T6
     T1 ─────→ T5 → T6
```
- T1, T2, T4 can run in parallel
- T3 depends on T1 (briefCount) and T2 (compact prop)
- T5 depends on T1 (briefCount)
- T6 depends on T3, T4, T5 (composition)

---

## 6. Testing Strategy

### Unit Tests
- `src/lib/db/repositories/__tests__/digest-repository.test.ts`: Test `getCompletedCount()` — returns count, handles errors
- `src/lib/api/__tests__/fetch-brief-count.test.ts`: Test fallback on error returns 0
- `src/lib/preview/__tests__/server.test.ts`: Test `isPreviewMode()` — returns false in production, reads cookie in dev
- `src/components/marketing/preview/__tests__/HeroSectionV2.test.tsx`: Trust line formats count correctly (1234 → "1,200+"), fallback when < 100
- `src/components/marketing/preview/__tests__/RecipeShowcaseV2.test.tsx`: No input field, CTA card renders with examples
- `src/components/marketing/preview/__tests__/CredibilityPricingV2.test.tsx`: Live metric when count >= 100, fallback otherwise

### E2E Tests
- Not required for dev-only preview feature. The preview system itself is already tested. Manual verification via toggling in dev is sufficient.

---

## 7. Migration & Rollout Plan

- **No database migrations.** Uses existing `digests` table.
- **No feature flags beyond existing preview system.** Toggle via PreviewToolbar `preview-mode` cookie.
- **No breaking changes.** V1 completely untouched (except ProductVisual backward-compatible `compact` prop).
- **Deployment:** Safe to deploy — preview code only activates in `NODE_ENV === "development"`. Production users see unchanged v1.

---

## 8. Risk Assessment

| Risk | Severity | Mitigation |
|---|---|---|
| Dynamic import of `cookies()` not dead-code eliminated in production | Medium | Verify with `pnpm build` — check ISR output for landing page. Fallback: wrap in `typeof window` check. |
| ProductVisual `compact` prop breaks existing v1 rendering | Low | Prop is optional with default `false`. No change to existing behavior. |
| Brief count returns 0 in dev (no digests in dev DB) | Low | Trust line falls back to v1 text when count < 100. |

---

## 9. Verification Checklist

### Code Quality
- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds (ISR for landing page preserved)
- [ ] `pnpm lint` passes
- [ ] No changes to v1 components (except ProductVisual compact prop)

### Preview System
- [ ] `NEXT_PUBLIC_ENABLE_PREVIEW=true` + `pnpm dev` → PreviewToolbar visible on landing page
- [ ] Toggle preview ON → v2 landing page renders (new headline, CTA card, live metric)
- [ ] Toggle preview OFF → v1 landing page renders (unchanged)
- [ ] Production build → v1 only, no preview code in bundle

### V2 Content Checks
- [ ] Hero headline: "Describe what matters. We deliver the signal."
- [ ] Trust line shows brief count when >= 100, falls back to v1 when < 100
- [ ] Mobile: compact ProductVisual (2 rows + fade) between CTAs and trust line
- [ ] No text input in recipe section — CTA card with 3 example prompts instead
- [ ] Credibility metric shows live count when >= 100
- [ ] Zero instances of "news", "AI-powered", "smart", "revolutionary"
- [ ] FinalCTA section unchanged (reused from v1)

### Mobile
- [ ] Mobile hero layout order: headline → subheadline → CTAs → compact visual → trust line
- [ ] CTA card full-width on mobile
