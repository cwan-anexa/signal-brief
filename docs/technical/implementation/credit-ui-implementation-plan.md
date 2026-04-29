# Credit UI — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/credit-ui-design.md`](../../design/ux/credit-ui-design.md)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P1 #8
**Priority:** P1 (post-launch polish; credit exhaustion banner is most urgent sub-element)
**Date:** 2026-04-22

---

## 1. Implementation Overview

**Summary:** Convert bare credit numbers to action-count translations ("1,247 credits · ~156 questions or ~155 mid-week regens"). Name use cases at the moment of expense (regenerate button labels cost + use case + reassurance in tooltip). Ship a non-alarming credit-exhaustion banner that preserves the artifact promise ("Your next scheduled brief still arrives Monday"). Create reusable `creditsToActionCount()` helper.

**Inherited product decisions:**

- No JTBD-conditional credit framing.
- No aggressive "out of credits!" alarming.

**Dependencies:**

- `src/lib/tiers.ts` from Pricing plan — reads `CREDIT_COSTS` + tier credit allowances.
- Existing `credit-repository.ts` (`getCreditBalance`, `deductCredits`) — unchanged.
- Upgrade modal from Pricing plan T8 — triggered on credit-pack / upgrade CTAs.

---

## 2. Architecture & Data Model

### Database Changes

None.

### API

No new endpoints. Existing `/api/credits/balance` and `/api/credits/transactions` reused.

### Component Hierarchy

**New components:**

| Component                | File                                                | Purpose                                                     |
| ------------------------ | --------------------------------------------------- | ----------------------------------------------------------- |
| `CreditDisplay`          | `src/components/header/CreditDisplay.tsx`           | Header / nav credit indicator (full + compact variants)     |
| `CreditDetailCard`       | `src/components/account/CreditDetailCard.tsx`       | Account-menu detail block                                   |
| `RegenerateBriefButton`  | `src/components/brief/RegenerateBriefButton.tsx`    | Regen CTA with tooltip + confirmation modal (cost-in-label) |
| `AskInputHelper`         | `src/components/chat/AskInputHelper.tsx`            | "Each question uses 1 credit · N left" below Ask input      |
| `CreditExhaustionBanner` | `src/components/banners/CreditExhaustionBanner.tsx` | Page-level banner with dismissal localStorage persistence   |
| `creditsToActionCount`   | `src/lib/credit-format.ts`                          | Utility: `{ questions, regens, briefs }` counts             |

**Modified:**

| Component                      | Changes                                     |
| ------------------------------ | ------------------------------------------- |
| `AskButton`                    | Add "(1 credit)" in label                   |
| Existing header / account menu | Swap bare credit text for `<CreditDisplay>` |

### State Management

- Credit balance live-updated on action success (existing SWR/polling pattern).
- Banner dismissal: `localStorage` key `credit_banner_dismissed_until` (ISO timestamp); re-show after 24h or credit reset.

### Repository & Actor Pattern Compliance

- No new data access.

---

## 3. Code Reuse Analysis

- Reuses shadcn `Tooltip`, `Dialog`, `Button`, `Alert`.
- Reuses existing credit balance endpoints.
- Net-new: 5 components + 1 utility.

---

## 4. Database Performance Assessment

N/A.

---

## 5. Workstream Breakdown

**T1**: Create `creditsToActionCount()` utility + unit tests. Handles tier-aware reset cadence (lifetime vs monthly). **Small.**

**T2**: Create `CreditDisplay` component (full + compact variants). Reads credits from context/prop; uses T1 helper. **Small.**

**T3**: Create `CreditDetailCard` for account menu surface. **Small.**

**T4**: Create `RegenerateBriefButton` — wraps existing regen action with tooltip + `Dialog` confirmation. Integrates with `hasEnoughCredits()` check and Upgrade modal on insufficient credits. **Medium.**

**T5**: Modify existing `AskButton` to include "(1 credit)" in label. Create `AskInputHelper` for live remaining-credits display inside chat panel. **Small.**

**T6**: Create `CreditExhaustionBanner` with dismissal persistence. Render on `/briefs`, `/brief/[id]`, `/signal/[id]`, `/brief/[id]/edit` when `credits_remaining === 0`. **Medium.**

**T7**: Swap header / account menu to use new `CreditDisplay`. **Small.**

**T8**: Vocabulary sweep — ban "use", "consume", "burn", "out of credits", "limit", "quota" in credit UI surfaces. Replace with "uses" (neutral) and workflow-positive phrasing. **Small.**

**T9**: Analytics — `credit_balance_viewed`, `regen_clicked`, `ask_clicked`, `exhaustion_banner_shown/dismissed/upgrade_clicked`. **Small.**

**T10**: E2E tests — action-count appears in header; compact variant on mobile; regen button tooltip shows use case; confirmation modal blocks submit when credits < 8; exhaustion banner appears/dismisses/respects 24h; free vs paid variants. **Medium.**

### Dependency Graph

```
T1 (utility) ──→ T2 (CreditDisplay) ─→ T7 (swap in)
T1 ───────────→ T3 (Detail)
T1 ───────────→ T4 (RegenerateButton)
T1 ───────────→ T5 (Ask)
T1 ───────────→ T6 (Exhaustion banner)
T7/T4/T5/T6 → T9 (analytics) → T10 (E2E) → T8 (vocab)
```

---

## 6. Testing Strategy

Unit: utility (T1), each component (T2-T6).
Integration: banner dismissal persistence; regen modal flow.
E2E (T10): 6 flows.

Coverage target: >85%.

---

## 7. Migration & Rollout

- Ships as a stack post-Pricing plan (needs `src/lib/tiers.ts`).
- No feature flag needed — swap is additive + non-breaking.
- Banner uses localStorage; respects privacy.

---

## 8. Risk Assessment

| Risk                                                                                   | Severity | Mitigation                                                                |
| -------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------- |
| Action-count math misleading for edge cases (mixed spend between questions and regens) | Low      | Design is explicit "~X or ~Y"; not additive                               |
| Exhaustion banner dismissal breaks across logout                                       | Low      | localStorage is per-device; acceptable                                    |
| Regen confirmation modal UX too many clicks                                            | Low      | Inline Cost-in-label provides fast-path; confirmation only adds one modal |
| Ask helper live-count desync during rapid questions                                    | Medium   | Debounce fetch; optimistic decrement                                      |

---

## 9. Verification Checklist

- [ ] Header shows "N credits · ~X questions or ~Y mid-week regens" at ≥md viewport
- [ ] Header shows compact "N credits" at <md; tooltip shows translation
- [ ] Account menu detail card shows per-action breakdown
- [ ] Free variant: "Lifetime allowance — upgrade for monthly resets"
- [ ] Regen button label includes "(8 credits)"
- [ ] Regen tooltip names use case + reassures scheduled delivery
- [ ] Regen confirmation modal cost explicit in confirm CTA
- [ ] Regen disabled when credits < 8; click opens Upgrade modal
- [ ] Ask button label includes "(1 credit)"
- [ ] Ask helper shows remaining credits, updates per question
- [ ] Exhaustion banner renders only when credits === 0
- [ ] Banner tone informational (muted, no red/amber)
- [ ] Banner preserves scheduled-delivery reassurance
- [ ] Banner dismissal persists 24h
- [ ] No "out of credits", "burn", "consume", "exhausted", "limit", "quota" in UI
- [ ] E2E flows pass
- [ ] `pnpm tsc --noEmit`, `pnpm build`, `pnpm lint` clean

---

## Summary

**10 tasks** replacing bare credit numbers with action-count translation + shipping non-alarming exhaustion banner.

Renames / NEW: `CreditDisplay`, `CreditDetailCard`, `RegenerateBriefButton`, `AskInputHelper`, `CreditExhaustionBanner`, `creditsToActionCount` utility. `AskButton` modified.

Prerequisites: Pricing plan T1 (`src/lib/tiers.ts`); Upgrade modal from Pricing T8.
