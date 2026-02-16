# Engineering Plan: Digest Page v2 (Preview-First)

## Context

The digest page v1 design was stress-tested and 3 targeted improvements survived validation:
1. **ACTION rows only on HIGH IMPACT cards** — reduces action fatigue (Hick's Law)
2. **Purpose-built mobile compact view** — shows 5-6 items vs 1-2 full cards on mobile
3. **Reduced card height for medium/low items** — consequence of #1

**Strategy**: Implement all v2 changes as a **preview page** using the existing preview system, so you can toggle between v1 (production) and v2 (preview) side-by-side in dev mode.

**Verification report**: v1 implementation is 95% spec-compliant. No functional gaps found. 4 minor cosmetic gaps (CSS variable vs Tailwind utility, text logo, share button mobile layout, bullet truncation) — none affect v2 work.

---

## 1. Implementation Overview

- Create preview versions of 2 modified components (`DigestDevelopmentCard`, `DigestDevelopmentList`)
- Create preview digest page at `src/app/(app)/preview/digest/[id]/page.tsx`
- Register `/digest` in `PREVIEW_ROUTES` so middleware routes to preview when toggled
- No database changes, no API changes, no schema changes — purely component-level rendering

**Key challenges**: Mobile compact view requires a new rendering mode for `<768px` that shows title + 2-line significance + source count + chevron instead of full cards.

---

## 2. Architecture & Data Model

### Database Changes
None.

### API Changes
None.

### Component Hierarchy

**New components (in `src/components/preview/digest/`):**
- `DigestDevelopmentCardV2.tsx` — Modified card: hides ACTION row when `importance !== "high"`
- `DigestMobileListItem.tsx` — New compact mobile list item (title + 2-line significance + source count + chevron)
- `DigestDevelopmentListV2.tsx` — Orchestrator: renders full cards on desktop (>=768px), compact items on mobile (<768px)

**New preview page:**
- `src/app/(app)/preview/digest/[id]/page.tsx` — Reuses production data fetching, swaps in v2 components

**Modified files:**
- `src/proxy.ts` — Add `/digest` to `PREVIEW_ROUTES`

**Reused (unchanged):**
- `DigestContent.tsx`, `DigestContentBody.tsx`, `DigestPageHeader.tsx`, `ExecutiveSummary.tsx`, `DigestBottomCTA.tsx`, `InlineCTA.tsx`, `DigestEmptyState.tsx`
- All data fetching, types, contracts

### State Management
No changes. Same `DigestResponse` data, same `DigestViewContext`.

### Repository & Actor Pattern Compliance
N/A — no data layer changes. All changes are component-level rendering.

---

## 3. Code Reuse Analysis

- **Reuse `DigestDevelopmentCard`** as base — v2 card is identical except it conditionally hides ACTION row based on importance. The preview card accepts same props + adds `showAction?: boolean` (default: true for backward compat).
- **Reuse `DigestDevelopmentList`** logic — grouping, inline CTA placement, section headers all stay the same. V2 list wraps with responsive switching.
- **Reuse production digest page** data fetching — preview page imports same fetch logic, just renders with v2 components.
- **Reuse `InlineCTA`** — unchanged, same placement logic.
- **Net-new**: `DigestMobileListItem` (compact mobile item is a genuinely new component with different layout)

---

## 4. Database Performance Assessment
N/A — no database changes.

---

## 5. Workstream Breakdown

### Delta Tasks (Implementing v2 Changes)

**Task ID**: T1
**Title**: Create preview `DigestDevelopmentCardV2` component
**Description**: Copy `DigestDevelopmentCard` to `src/components/preview/digest/DigestDevelopmentCardV2.tsx`. Add `showAction?: boolean` prop (defaults to `true`). When `showAction` is `false`, skip rendering the ACTION row. This is the only change from v1 card.
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
  - `src/components/preview/digest/DigestDevelopmentCardV2.tsx` (create)
**Verification**: Card renders without ACTION row when `showAction={false}`, identical to v1 when `showAction={true}`

---

**Task ID**: T2
**Title**: Create `DigestMobileListItem` compact component
**Description**: New component for mobile (<768px) rendering. Renders:
- Title: `text-sm font-medium text-foreground`, single line truncate
- Source count: `text-xs text-muted-foreground`, right-aligned
- Significance preview: `text-xs text-muted-foreground`, 2 lines max (`line-clamp-2`)
- Chevron: `ChevronRight size-4 text-muted-foreground`
- High-impact accent: `border-l-4 border-highlight`
- Taps navigate to `/development/[id]?digestId=[digestId]`
- Item height ~72px, meets 44px WCAG tap target
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
  - `src/components/preview/digest/DigestMobileListItem.tsx` (create)
**Verification**: Compact item renders title + 2-line significance + source count + chevron, navigates on tap

---

**Task ID**: T3
**Title**: Create preview `DigestDevelopmentListV2` with responsive switching
**Description**: New list component that:
- Desktop (>=768px): Renders same grouped layout as v1, but passes `showAction={importance === "high"}` to `DigestDevelopmentCardV2` — HIGH IMPACT cards get ACTION, UPDATES cards don't
- Mobile (<768px): Renders `DigestMobileListItem` for each development in a compact list
- Uses `useMediaQuery` hook or Tailwind's `hidden md:block` / `block md:hidden` pattern for responsive switching (prefer CSS-based approach for SSR safety)
- Preserves inline CTA placement logic for anonymous users (both mobile and desktop)
- Preserves section headers (HIGH IMPACT / UPDATES) at both breakpoints
**Dependencies**: T1, T2
**Estimated Complexity**: Medium
**Files**:
  - `src/components/preview/digest/DigestDevelopmentListV2.tsx` (create)
**Verification**: Desktop shows full cards (ACTION only on high-impact), mobile shows compact list items

---

**Task ID**: T4
**Title**: Create preview digest page + register route
**Description**:
1. Create `src/app/(app)/preview/digest/[id]/page.tsx` — Same data fetching as production page, but renders a modified `DigestContent` that uses `DigestDevelopmentListV2` instead of `DigestDevelopmentList`.
2. Create `src/components/preview/digest/DigestContentBodyV2.tsx` — identical to `DigestContentBody` but imports `DigestDevelopmentListV2`.
3. Create `src/components/preview/digest/DigestContentV2.tsx` — identical to `DigestContent` but imports `DigestContentBodyV2`.
4. Add `/digest` to `PREVIEW_ROUTES` in `src/proxy.ts` (line 41).
5. Add `export const dynamic = 'force-dynamic'` to preview page.
**Dependencies**: T3
**Estimated Complexity**: Medium
**Files**:
  - `src/app/(app)/preview/digest/[id]/page.tsx` (create)
  - `src/components/preview/digest/DigestContentV2.tsx` (create)
  - `src/components/preview/digest/DigestContentBodyV2.tsx` (create)
  - `src/proxy.ts` (modify — add `/digest` to PREVIEW_ROUTES)
**Verification**: Toggle preview mode → navigate to `/digest/[id]` → see v2 layout. Toggle off → see v1.

---

### Gap Tasks
No gaps detected in v1 implementation. No gap tasks needed.

### Dependency Graph
```
[T1, T2] → T3 → T4
```
T1 and T2 are independent (card and mobile item). T3 composes them into the list. T4 wires everything into the preview page.

---

## 6. Testing Strategy

### Unit Tests
- **DigestDevelopmentCardV2**: Test ACTION row renders when `showAction={true}`, hidden when `showAction={false}`
- **DigestMobileListItem**: Test renders title, significance (truncated), source count, chevron, high-impact border
- **DigestDevelopmentListV2**: Test desktop renders cards with correct `showAction` per importance, mobile renders compact items

### E2E Tests
Not required for preview components (development-only, auto-disabled in production). Manual testing via preview toggle is sufficient.

### Manual Test Plan
1. Enable preview mode in toolbar (gear icon)
2. Navigate to a digest with mixed importance items (high + medium/low)
3. **Desktop verification**:
   - HIGH IMPACT cards show title + significance + ACTION row + amber left border
   - UPDATES cards show title + significance only (NO ACTION row, no left border)
   - Card heights differ (high ~120-150px, updates ~85-100px)
4. **Mobile verification** (resize to <768px or use DevTools):
   - Compact list items: title (1 line) + significance (2 lines) + source count + chevron
   - High-impact items have amber left border
   - Tap navigates to detail page
   - 5-6 items visible after header + summary
5. Toggle preview OFF → confirm v1 layout restored (ACTION on all cards, no mobile compact view)

---

## 7. Migration & Rollout Plan

### Preview Phase (This Plan)
- All v2 changes live in `src/components/preview/digest/` and `src/app/(app)/preview/digest/`
- Zero impact on production — preview system auto-disabled outside development
- Toggle between v1/v2 via toolbar

### Production Migration (Future — After Approval)
When v2 design is approved:
1. Move v2 components from `src/components/preview/digest/` to `src/components/digest/`
2. Replace production `DigestDevelopmentCard` with V2 version
3. Replace production `DigestDevelopmentList` with V2 version
4. Remove preview page and preview route
5. Clean up `src/components/preview/digest/`

---

## 8. Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|------------|
| CSS responsive switching flicker on SSR | Low | Use CSS-based `hidden md:block` / `block md:hidden` instead of JS `useMediaQuery` |
| Inline CTA position incorrect on mobile compact view | Low | Reuse same placement logic (after 2nd item) |
| Preview routing not matching dynamic `/digest/[id]` | Low | Verified: middleware uses `pathname.startsWith('/digest/')` which matches dynamic segments |

---

## 9. Verification Checklist

**Code Quality**
- [ ] Preview components in `src/components/preview/digest/` (not touching production)
- [ ] TypeScript strict mode passes (`pnpm tsc --noEmit`)
- [ ] Build succeeds (`pnpm build`)

**v2 Design Compliance**
- [ ] HIGH IMPACT cards: title + source badge + significance + ACTION row + amber left border
- [ ] UPDATES cards: title + source badge + significance only — NO ACTION row, no left border accent
- [ ] Mobile (<768px): Compact headline items (title + 2-line significance + source count + chevron)
- [ ] Mobile tap → direct navigation to detail page (no expand/collapse)
- [ ] High-impact mobile items have `border-l-4 border-highlight`
- [ ] Section headers (HIGH IMPACT / UPDATES) render at both breakpoints
- [ ] Inline CTA placement unchanged for anonymous users
- [ ] 72px item height on mobile (exceeds 44px WCAG minimum)

**Preview System**
- [ ] `/digest` added to `PREVIEW_ROUTES` in `src/proxy.ts`
- [ ] Preview page at `src/app/(app)/preview/digest/[id]/page.tsx`
- [ ] Toggle preview ON → see v2 at `/digest/[id]`
- [ ] Toggle preview OFF → see v1 at `/digest/[id]`
- [ ] Yellow preview banner visible when in preview mode
