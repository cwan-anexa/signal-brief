# Landing Page V3 — Engineering Implementation Plan

## 1. Implementation Overview

**Summary:** Update the existing v2 preview landing page components to implement v3 design — shifting positioning from curated content platform to custom watch platform. All changes are UI/copy-only modifications to 5 existing components.

**Key technical challenges:**
- ProductVisual needs a new intelligence recipe block between header and brief content, with compact mode adjustment
- RecipeShowcaseV2 requires structural inversion (custom-first CTA block with large example prompts at top, curated cards below)
- All changes modify existing preview files in-place (no new files needed)

**Dependencies:** None — purely frontend component changes with no database, API, or backend modifications.

---

## 2. Architecture & Data Model

### Database Changes
None.

### API Changes
None.

### Component Hierarchy (Modified)

| Component | File | Changes |
|-----------|------|---------|
| `HeroSectionV2` | `src/components/marketing/preview/HeroSectionV2.tsx` | New headline, subheadline, trust line |
| `ProductVisual` | `src/components/marketing/ProductVisual.tsx` | Add watch prompt block, update compact mode |
| `RecipeShowcaseV2` | `src/components/marketing/preview/RecipeShowcaseV2.tsx` | Rename heading, restructure to custom-first |
| `CredibilityPricingV2` | `src/components/marketing/preview/CredibilityPricingV2.tsx` | Replace metric #1 icon/label |
| `FinalCTA` | `src/components/marketing/FinalCTA.tsx` | Rewrite copy, rename secondary CTA |

### State Management
No changes — all components are server-rendered with props from `page.tsx`.

### Repository & Actor Pattern Compliance
N/A — no data access or business logic changes.

---

## 3. Code Reuse Analysis

- **Existing components to reuse:** `RecipeCard`, `PricingTable`, `Button` (shadcn/ui), `ProductVisual`
- **Existing patterns to follow:** Intelligence recipe styling (`bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm`) — already used in `RecipeCard.tsx` and will be reused in ProductVisual watch prompt and RecipeShowcase example prompts
- **Existing helpers to reuse:** `formatBriefCount`, `fetchBriefCount`, `fetchFeaturedWatches` — unchanged
- **What's net-new:** Watch prompt block in ProductVisual (new visual element), custom-first CTA block in RecipeShowcase (restructured layout)

---

## 4. Database Performance Assessment

N/A — no database changes.

---

## 5. Workstream Breakdown

### Delta Tasks (Implementing Changes)

**Task ID**: T1
**Title**: Update HeroSectionV2 — headline, subheadline, and trust line (Changes #1, #2, #4)
**Description**:
- Replace headline: `"Describe what matters. We deliver the signal."` → `"Clarity on what matters. Before you have to look for it."`
- Replace subheadline with new copy: `"Describe what matters to your business in plain language. Get a structured daily brief with what changed, why it matters, and what to do next."`
- Update trust line:
  - When count >= 100: `"{X}+ briefs delivered · Plain language setup · Free to start"`
  - Fallback (count < 100): `"Plain language setup · Decision-ready briefs · Free to start"`
  - Remove all references to "50+ curated watches" and "Free to follow"
**Dependencies**: None
**Estimated Complexity**: Small
**Files**: `src/components/marketing/preview/HeroSectionV2.tsx`
**Verification**: Visual check — headline, subheadline, trust line match v3 spec. Zero instances of "curated watches" in hero.

---

**Task ID**: T2
**Title**: Add watch prompt (intelligence recipe block) to ProductVisual (Change #3)
**Description**:
- Add a new block between the header (title + date) and the brief content rows
- Block structure:
  - Label: `"WATCHING FOR"` in `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5`
  - Recipe block: `bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground`
  - Sample text: `"Track when major banks or fintechs announce AI products that could replace financial advisors, loan officers, or compliance teams. Focus on deployment timelines, customer impact, and regulatory response."`
  - Container: `mx-4 mt-3 mb-0`
- **Compact mode change**: Show ONLY watch prompt block + BOTTOM LINE row (remove WHY IT MATTERS from compact). The prompt is more important than the second brief row for communicating the differentiator.
**Dependencies**: None
**Estimated Complexity**: Medium
**Files**: `src/components/marketing/ProductVisual.tsx`
**Verification**: Watch prompt visible in both full and compact modes. Compact shows prompt + BOTTOM LINE only (not WHY IT MATTERS). Standard recipe styling applied.

---

**Task ID**: T3
**Title**: Restructure RecipeShowcaseV2 — custom-first with example watches (Changes #5, #6)
**Description**:
- Rename section heading: `"Intelligence Recipes"` → `"What will you track?"`
- Rename subheading: → `"Describe any topic in your own words. We'll monitor it daily and deliver a structured brief."`
- Restructure layout (top to bottom):
  1. **Primary CTA block** (new, replaces bottom CTA card):
     - Container: `max-w-2xl mx-auto mb-12`
     - Block: `border border-border rounded-md p-6 sm:p-8 bg-card`
     - Icon (Pencil) + heading: `"Create Your Watch"` in `text-lg font-semibold`
     - 3 example prompts in standard intelligence recipe styling (`bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm`), stacked in `space-y-3`
     - CTA: `Button size="lg"` primary, centered, `mt-6` → `/sign-up`
  2. **"Example watches" divider**:
     - `text-xs font-medium uppercase tracking-wider text-muted-foreground text-center`
     - Horizontal rules on each side: `flex items-center gap-4` with `flex-1 h-px bg-border/50`
  3. **Curated card grid** (existing RecipeCard usage, unchanged)
  - Hide "Example watches" divider and grid if no curated watches
- Remove the old bottom CTA card entirely
**Dependencies**: None
**Estimated Complexity**: Medium
**Files**: `src/components/marketing/preview/RecipeShowcaseV2.tsx`
**Verification**: CTA block with 3 recipe-styled example prompts appears above curated cards. "Example watches" divider separates them. Section heading reads "What will you track?". Zero instances of "Intelligence Recipes".

---

**Task ID**: T4
**Title**: Update CredibilityPricingV2 — replace curated watches metric (part of Change #4)
**Description**:
- Replace metric #1: `"50+ curated watches"` (Eye icon) → `"Plain language setup"` (Pencil icon)
- Import `Pencil` from lucide-react, remove `Eye` import
**Dependencies**: None
**Estimated Complexity**: Small
**Files**: `src/components/marketing/preview/CredibilityPricingV2.tsx`
**Verification**: First credibility metric shows Pencil icon with "Plain language setup" label. No Eye icon reference.

---

**Task ID**: T5
**Title**: Rewrite FinalCTA copy (Change #7)
**Description**:
- Replace BOTTOM LINE copy: `"One watch. Daily signals. A structured brief..."` → `"Describe what matters to your business. Get a structured brief — what changed, why it matters, and what to do next — delivered before you have to ask."`
- Replace secondary CTA label: `"Explore Curated Briefs"` → `"Explore Briefs"`
**Dependencies**: None
**Estimated Complexity**: Small
**Files**: `src/components/marketing/FinalCTA.tsx`
**Verification**: Bottom line reads as cohesive prose. Secondary CTA says "Explore Briefs" (no "Curated").

---

### Gap Tasks (Fixing Previous Version Issues)

**Task ID**: G1
**Title**: Fix credibility metric #2 icon (FileText not Mail)
**Description**: Verification found that metric #2 ("Briefs delivered") uses `Mail` icon instead of `FileText` as specified in v2 design. Change import and usage from `Mail` to `FileText`.
**Dependencies**: Can be done alongside T4 (same file)
**Estimated Complexity**: Small
**Files**: `src/components/marketing/preview/CredibilityPricingV2.tsx`
**Verification**: Second credibility metric uses FileText icon.

---

### Dependency Graph

```
[T1, T2, T3, T4+G1, T5] — all parallel, no dependencies
```

All 5 delta tasks + 1 gap task can run in parallel since they modify separate components (T4 and G1 touch the same file but can be combined into a single task).

---

## 6. Testing Strategy

### Unit Tests
No new unit tests needed — these are copy/layout changes to marketing components. Existing test coverage (if any) for these components should still pass after changes.

### E2E Tests
The existing verification checklist in the v3 design doc (30 items) serves as the manual verification list. Key automated checks:
- `pnpm tsc --noEmit` — no type errors
- `pnpm build` — production build succeeds
- Visual verification against v3 checklist items 16-30

No new E2E test files needed — landing page is a marketing page with no interactive state or API calls.

---

## 7. Migration & Rollout Plan

**No migrations needed.** Changes are preview-mode only (development environment). The preview system already handles isolation:
- Preview mode ON → shows v3 content (modified v2 files)
- Preview mode OFF → shows v1 production content
- Production builds → always v1 (preview system disabled)

**Deployment:** When ready to promote, follow standard preview migration:
1. Move preview components to production paths
2. Remove preview branching from `page.tsx`

---

## 8. Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|------------|
| Copy/layout regression in existing sections | Low | Visual review against v3 verification checklist |
| ProductVisual compact mode layout shift | Low | Test on mobile viewport; ensure fade gradient works with new prompt block |
| RecipeShowcase restructure breaks empty state | Low | Verify empty state still works (hide divider + grid when no watches) |

No security, performance, or integration risks — purely static UI changes.

---

## 9. Verification Checklist

**Code Quality**
- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
- [ ] No new files created (all modifications to existing files)

**V3 Design Compliance** (from v3 design doc)
- [ ] Hero headline: "Clarity on what matters. Before you have to look for it."
- [ ] ProductVisual shows watch prompt with standard recipe styling
- [ ] Mobile compact visual: watch prompt + BOTTOM LINE only (not WHY IT MATTERS)
- [ ] Trust line does NOT contain "50+ curated watches"
- [ ] Section 2 heading: "What will you track?"
- [ ] Section 2: CTA block with example prompts ABOVE curated cards
- [ ] "Example watches" divider between CTA block and card grid
- [ ] Example prompts use intelligence recipe styling (left accent bar, italic, muted bg)
- [ ] Final CTA: cohesive prose containing "before you have to ask"
- [ ] Secondary CTA: "Explore Briefs" (not "Explore Curated Briefs")
- [ ] Credibility metric #1: "Plain language setup" with Pencil icon
- [ ] Zero instances of "Intelligence Recipes" on page
- [ ] Zero instances of "curated watches" in hero section or trust line
- [ ] Brief count consistent between hero trust line and credibility metrics
- [ ] Credibility metric #2 uses FileText icon (gap fix)

**Responsive**
- [ ] Mobile viewport: sections stack correctly
- [ ] Dark mode renders correctly

---

## Summary

**5 Delta Tasks** implementing all 7 v3 changes:
- T1: HeroSectionV2 copy + trust line (Changes #1, #2, #4)
- T2: ProductVisual watch prompt (Change #3)
- T3: RecipeShowcaseV2 restructure (Changes #5, #6)
- T4: CredibilityPricingV2 metric (part of Change #4)
- T5: FinalCTA copy rewrite (Change #7)

**1 Gap Task** fixing v2 implementation issue:
- G1: CredibilityPricingV2 icon fix (FileText instead of Mail)

All tasks are parallelizable. Total scope: 5 component files modified, no new files, no database/API changes.
