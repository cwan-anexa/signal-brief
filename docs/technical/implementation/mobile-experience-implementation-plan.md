# Mobile Experience — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/mobile-experience-design-notes.md`](../../design/ux/mobile-experience-design-notes.md)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P1 #10
**Priority:** P1 (scoped to 4 cross-cutting mobile behaviors; per-page mobile sections handled in their own plans)
**Date:** 2026-04-22

---

## 1. Implementation Overview

**Summary:** Ship 4 cross-cutting mobile behaviors flagged in alignment-tasks §2.12: (1) Briefs page mobile tab strip (already captured in Briefs Page v4 T11), (2) Brief page vertical accordion (already captured in Brief page v2 T10), (3) Export share-sheet integration via `navigator.share`, (4) Ask floating action button + bottom sheet. This plan focuses on the **net-new mobile primitives** not already owned by other plans: `MobileFAB`, `BottomSheet`, `AskBottomSheet`, and `shareFile()` utility.

**Inherited product decisions:**

- No JTBD / demographic reads in mobile flows.

**Dependencies:**

- `src/lib/tiers.ts` from Pricing plan for Export tier gating.
- `CreditExhaustionBanner` from Credit UI plan for in-sheet credit exhaustion display.
- Existing Ask chat panel component (extended here for mobile sheet).

---

## 2. Architecture & Data Model

### Database Changes

None.

### API

None.

### Component Hierarchy

**New files:**

| Component        | File                                      | Purpose                                                                          |
| ---------------- | ----------------------------------------- | -------------------------------------------------------------------------------- |
| `MobileFAB`      | `src/components/shared/MobileFAB.tsx`     | Reusable 56×56px floating action button                                          |
| `BottomSheet`    | `src/components/shared/BottomSheet.tsx`   | Bottom-sheet primitive (verify shadcn `Drawer` isn't sufficient before creating) |
| `AskBottomSheet` | `src/components/brief/AskBottomSheet.tsx` | Mobile-specific Ask UI inside bottom sheet                                       |
| `shareFile`      | `src/lib/mobile/share.ts`                 | Web Share API wrapper with download fallback                                     |

**Modified:**

| Component                         | Changes                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `ExportButton` (Brief page v2 T5) | Add mobile branch: on mobile, generate PDF blob then call `shareFile()` instead of triggering download |
| `AskButton` (Brief page v2 T6)    | On mobile viewport, open `<AskBottomSheet>` instead of the desktop chat panel                          |

### State Management

- FAB visibility: show/hide based on scroll position OR always visible (decide during impl — design says always visible).
- Bottom sheet: open/closed state lives in the parent page.
- Keyboard handling: use `visualViewport` API to reposition bottom sheet when keyboard opens.

### Repository & Actor Pattern Compliance

N/A.

---

## 3. Code Reuse Analysis

- Verify shadcn `Drawer` component supports bottom-sheet UX — if yes, use it instead of new `BottomSheet`.
- Reuses existing Ask chat components (wrapped in new sheet).
- Reuses PDF generation from Brief page v2 T7.
- Net-new: 3-4 components + 1 utility.

---

## 4. Database Performance Assessment

N/A.

---

## 5. Workstream Breakdown

**T1**: Verify shadcn `Drawer` bottom-sheet viability; if insufficient, create `BottomSheet` primitive with drag-to-dismiss + snap points. **Small-Medium.**

**T2**: Create `MobileFAB` — `fixed bottom-6 right-6`, 56×56, tier-neutral (tier gating left to parent callers). aria-label prop. Reduced-motion aware. **Small.**

**T3**: Create `AskBottomSheet` — wraps existing Ask chat, renders in bottom sheet, brief context at top, input stickied above sheet bottom. Handles keyboard via `visualViewport`. **Medium.**

**T4**: Create `src/lib/mobile/share.ts` with `shareFile(file: File, fallback: () => void)`:

```ts
export async function shareFile(file: File, fallback: () => void) {
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return;
    } catch {
      /* user cancelled */
    }
  }
  fallback();
}
```

Unit tests with mocked `navigator.share`. **Small.**

**T5**: Modify `ExportButton` — on mobile (`useMediaQuery('(max-width: 767px)')`), generate PDF blob from `/api/brief/[id]/export` endpoint, construct `File`, call `shareFile()` with download fallback. **Small.**

**T6**: Modify `AskButton` + Brief page composition — on mobile, render `MobileFAB` that opens `AskBottomSheet`; hide desktop Ask button on small viewports. **Small.**

**T7**: Analytics — `mobile_fab_clicked` (page, action), `mobile_share_invoked` (page, format: pdf|markdown), `mobile_tab_changed` (covered by Briefs Page v4 T12). **Small.**

**T8**: E2E tests — iPhone viewport: FAB visible; tap opens bottom sheet; Ask flow works; Export on mobile invokes share (mocked `navigator.share`); keyboard repositions sheet correctly. **Medium.** Note: Playwright `isMobile: true` device emulation.

**T9**: Cross-browser QA — Safari iOS (real device), Chrome Android (real device), Firefox mobile. Verify Web Share API behavior differences. **Medium** (manual QA task).

### Dependency Graph

```
T1 (BottomSheet primitive) ─→ T3 (AskBottomSheet)
T2 (FAB) ───────────────────→ T6 (Ask integration)
T4 (share utility) ─────────→ T5 (Export integration)
T3/T5/T6 ─→ T7 (analytics) ─→ T8 (E2E) ─→ T9 (cross-browser QA)
```

---

## 6. Testing Strategy

Unit: FAB, BottomSheet, AskBottomSheet, shareFile mock coverage.
Integration: Ask sheet full flow (open, type question, submit, receive response).
E2E (T8): Playwright mobile viewport × 4 flows.
Cross-browser (T9): manual QA on iOS Safari + Chrome Android.

Coverage target: >85%.

---

## 7. Migration & Rollout

- Additive; no schema changes.
- Ships as stack post-Brief page v2 (needs ExportButton + AskButton).
- No feature flag needed — progressive enhancement (fallback works everywhere).

---

## 8. Risk Assessment

| Risk                                                 | Severity | Mitigation                                                                          |
| ---------------------------------------------------- | -------- | ----------------------------------------------------------------------------------- |
| Web Share API doesn't support files on some browsers | Medium   | Fallback to download always works; `canShare({files})` feature-detect               |
| Bottom sheet + keyboard interaction broken on iOS    | Medium   | `visualViewport` API + testing; fall back to 50% snap on iOS if issue               |
| FAB obscures content on short viewports              | Low      | Design: FAB bottom-right with safe-area inset; content has `pb-20` to avoid overlap |
| Browser-specific share dialog UX differs             | Low      | Accept per-browser native UX; only wrapper matters                                  |

---

## 9. Verification Checklist

- [ ] MobileFAB 56×56px, `fixed bottom-6 right-6`, respects safe-area
- [ ] BottomSheet opens from bottom, drag-to-dismiss, drag handle at top
- [ ] AskBottomSheet: brief context top, input sticky bottom, keyboard repositions
- [ ] `shareFile()` utility: feature-detects, falls back gracefully
- [ ] ExportButton on mobile invokes `navigator.share()` when supported
- [ ] AskButton hidden on mobile; FAB opens AskBottomSheet
- [ ] Tier gating still enforced (Free Ask shows credit-exhaustion inside sheet)
- [ ] Reduced motion respected on FAB mount + sheet slide
- [ ] All touch targets ≥44px
- [ ] E2E mobile-viewport tests pass
- [ ] Cross-browser QA on iOS Safari + Chrome Android: clean
- [ ] `pnpm tsc --noEmit`, `pnpm build`, `pnpm lint` clean

---

## Summary

**9 tasks** shipping 4 cross-cutting mobile behaviors (FAB + bottom sheet for Ask, share-sheet for Export). Tab strips on Briefs page + vertical accordion on Brief page are owned by their respective plans.

NEW: `MobileFAB`, `BottomSheet` (if shadcn Drawer insufficient), `AskBottomSheet`, `shareFile` utility. Existing `ExportButton` + `AskButton` modified.

Prerequisites: Brief page v2 T5 (ExportButton) + T6 (AskButton); Credit UI plan for exhaustion banner inside Ask sheet.
