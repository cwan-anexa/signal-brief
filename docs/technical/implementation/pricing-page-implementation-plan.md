# Pricing Page + Tier System — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/pricing-page-design.md`](../../design/ux/pricing-page-design.md)
**Supersedes:** existing `/pricing` page (4-variable framing); partial rewrite of `src/lib/tier/limits.ts`
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P0 #7
**Priority:** P0 (launch-blocking — tier source of truth required by Landing v4, Briefs v4, Create/Edit Brief v2, Weekly email, Credit UI, Settings, Brief page addendum)
**Date:** 2026-04-22

---

## 1. Implementation Overview

**Summary:** Rewrite tier model from 4 variables (trackers_max × daily_slots × weekly_slots × credits) to 2 variables (weekly_slots + credits_monthly) + the differentiator "unlimited brief configs". Consolidate tier metadata into a new `src/lib/tiers.ts` source of truth that every upgrade surface reads from. Rewrite `/pricing` page with 4-card comparison, "What's a weekly slot?" explainer strip, FAQ, and final CTA. Create reusable upgrade components: `CapReachedBanner`, `TierGatedTooltip`, `UpgradeModal`, `CancellationDowngradeBanner`.

**Inherited product decisions:**

- No JTBD picker / no profile demographic framing in pricing copy.
- Weekly cadence only — no daily slot concept exposed.

**Dependencies / consumers:**

- `src/lib/tiers.ts` — created here; consumed by ~14 other plans (Landing v4, Briefs v4, Create/Edit Brief v2, Weekly email, Credit UI, Settings, Brief addendum, Signal addendum, Share, Mobile, Explore, Onboarding, Weekly email, Profile).
- Stripe product IDs live on `TIERS` object — Stripe Checkout calls read from here.
- UI tier caps (slot counts, credit amounts) read from `TIERS`.

**Key technical challenges:**

- Existing `TIER_LIMITS` in `src/lib/tier/limits.ts` has v2 values that contradict v3.1 (trackers_max: 25/100, daily_slots present, weekly_slots: 20/85). Must be carefully rewritten.
- `trackers_max` concept retired — replace with `unlimited configs` semantics. Cap remains logical at some safety value (e.g., 500) but UI no longer surfaces it.
- `daily_slots` column on `TierLimits` interface retired — any callers need to be migrated.
- Stripe product IDs need verification — existing values for current tier pricing should be preserved through the rewrite.

---

## 2. Architecture & Data Model

### Database Changes

**No new columns.** `profiles.subscription_tier` continues as the tier identifier.

**Potentially stale data:** users on "pro" with current tier semantics (trackers*max=25, daily_slots=5) need to be mapped to the new model. **Mapping rule:** existing pro users keep Pro tier; the new `weekly_slots: 10` is a regression from `20`, but should be communicated as "10 weekly autopilot briefs + unlimited configs" which is actually an \_improvement* in flexibility. **Decision**: ship new caps as-is; legacy users may have 15-20 active weekly slots — grandfather them (do not force-downgrade), surface notice in Settings. Listed as G1 Gap Task.

### API / Stripe

- `src/lib/stripe/products.ts` (if exists — verify) read from `TIERS.stripeProductId`.
- No new Stripe endpoints; checkout flow unchanged.

### Component Hierarchy

**New files:**

| Component                     | File                                                     | Purpose                                                                                                   |
| ----------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `TIERS` constant              | `src/lib/tiers.ts`                                       | **Source of truth** — tier metadata (price, weekly_slots, credits, features, stripe id, highlighted flag) |
| `PricingHero`                 | `src/components/pricing/PricingHero.tsx`                 | Hero block                                                                                                |
| `TierCard`                    | `src/components/pricing/TierCard.tsx`                    | Reusable tier card (comparison-aware via optional `currentTier` prop)                                     |
| `SlotExplainerStrip`          | `src/components/pricing/SlotExplainerStrip.tsx`          | "What's a weekly slot" explainer                                                                          |
| `PricingFAQ`                  | `src/components/pricing/PricingFAQ.tsx`                  | Accordion FAQ                                                                                             |
| `PricingFinalCTA`             | `src/components/pricing/PricingFinalCTA.tsx`             | Final conversion block                                                                                    |
| `CapReachedBanner`            | `src/components/upgrade/CapReachedBanner.tsx`            | Reusable banner on Briefs page Zone 2 when at cap                                                         |
| `TierGatedTooltip`            | `src/components/upgrade/TierGatedTooltip.tsx`            | Reusable tooltip primitive for disabled tier-gated controls                                               |
| `UpgradeModal`                | `src/components/upgrade/UpgradeModal.tsx`                | Reusable modal triggered from any gated control or banner                                                 |
| `CancellationDowngradeBanner` | `src/components/billing/CancellationDowngradeBanner.tsx` | In Settings cancellation flow                                                                             |

**Modified:**

| Component                              | Changes                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/app/(marketing)/pricing/page.tsx` | Rewrite to compose new sections                                                                               |
| `src/lib/tier/limits.ts`               | **DEPRECATE** — migrate callers to `src/lib/tiers.ts`; keep `CREDIT_COSTS` utility; eventually delete         |
| `src/lib/tier/types.ts`                | Update `TierLimits` interface; drop `daily_slots`; rename `trackers_max` → softer `config_soft_cap` or remove |

**Deleted (cleanup PR after all consumers migrate):**

- `src/lib/tier/limits.ts` — replaced by `src/lib/tiers.ts`
- `src/lib/tier/types.ts` — types move into `tiers.ts`

### State Management

N/A — server-rendered pricing page + client modals with local useState.

### Repository & Actor Pattern Compliance

- No new repo methods.
- Stripe Checkout / Customer Portal flows unchanged (existing `src/lib/stripe/` usage).

---

## 3. Code Reuse Analysis

- Reuses shadcn `Accordion`, `Card`, `Button`, `Dialog` primitives.
- Reuses Stripe Checkout infrastructure.
- New `TIERS` constant consumed by ~14 other plans — single source of truth pattern.
- Net-new: 10 components, 1 constants file, FAQ content.

---

## 4. Database Performance Assessment

N/A — no new queries.

---

## 5. Workstream Breakdown

**T1**: Create `src/lib/tiers.ts` with `TIERS` constant per design §5. Export types + helper functions (`getTier`, `hasFeature`, `canAssignWeeklySlot`, etc.). Unit tests. **Medium.**

> **Canonical numbers (must match `app-positioning-v3-workflow-pivot.md` exactly):**
>
> | Tier     | Price/mo | Weekly slots | Monthly credits | History | Exports              | Team-share   | Priority queue |
> | -------- | -------- | ------------ | --------------- | ------- | -------------------- | ------------ | -------------- |
> | Free     | $0       | 0            | 40 (lifetime)   | 14d     | none                 | no           | no             |
> | Starter  | $7.99    | 2            | 300             | 90d     | none                 | no           | no             |
> | Pro ⭐   | $19.99   | 10           | 1,500           | 365d    | PDF + Markdown       | no           | yes            |
> | Business | $49.99   | 30           | 5,000           | 730d    | PDF + Markdown + CSV | 3 recipients | yes            |
>
> Manual regen cost = **8 credits** (lives in `CREDIT_COSTS`, not `TIERS`).

**T2**: Migrate internal callers of `TIER_LIMITS` from `src/lib/tier/limits.ts` to new `TIERS` + helpers. Keep `CREDIT_COSTS` util. Grep: `TIER_LIMITS`, `canCreateTracker`, `canAssignSlot`, `getTierLimits`. **Medium.** Files: multiple repos + routes + components.

> **Migration strategy — back-compat re-export during downstream rollout:** During T1, re-export the old name from the new module (`export { TIERS as TIER_LIMITS } from './tiers'` with shape adapter) so downstream v3.1 plans (Create Brief v2, Edit Brief v2, Briefs Page v4) can ship in either order. T2 then sweeps the codebase to the new name and removes the back-compat alias as the final step before `src/lib/tier/limits.ts` is deleted.

**T3**: Handle `daily_slots` deprecation — existing callers receive `canAssignWeeklySlot()` (no-op for daily path). Daily-slot branches in API routes removed per Create/Edit Brief v2 plans. **Small** — mostly a grep + replace.

**T4**: Create `PricingHero` + `TierCard` + `SlotExplainerStrip` + `PricingFAQ` + `PricingFinalCTA`. Each with unit tests. **Medium-Large** (content-heavy).

**T5**: Rewrite `src/app/(marketing)/pricing/page.tsx` composing new sections. Metadata title "Pricing — SignalBrief". **Small.**

**T6**: Create `CapReachedBanner` component. **Small.** Consumed by Briefs Page v4 T12.

**T7**: Create `TierGatedTooltip` component. **Small.** Consumed by Brief Page addendum (Export button), Briefs Page v4 (Export dropdown), Signal Detail (Copy citation).

**T8**: Create `UpgradeModal` component. Dynamic benefits list based on `currentTier` → `targetTier`. Integrates with Stripe Checkout session creation. **Medium.**

**T9**: Create `CancellationDowngradeBanner` for Settings. **Small.** Consumed by Settings plan.

**T10**: Analytics — `pricing_page_viewed`, `pricing_tier_clicked`, `upgrade_modal_viewed`, `upgrade_modal_continue_clicked`, `cancellation_downgrade_viewed`, etc. **Small.**

**T11**: E2E tests via `/write-e2e` — /pricing renders all 4 tiers correctly; anonymous CTA → sign-up?tier=X; authenticated CTA → change-plan flow; UpgradeModal triggers from gated control (use mocked Briefs page); Stripe Checkout link validity. **Medium.**

**T12**: Vocabulary sweep — no "topic cap", "daily slot", "premium", "unlock", "limited time" on pricing or upgrade surfaces. **Small.**

**G1** (conditional): Grandfather existing Pro users whose active weekly slot count exceeds new cap of 10. Either: (a) increase their `weekly_slots` manually via admin script, or (b) add `legacy_grandfathered` boolean flag on profiles + bypass cap check. **Medium.**

### Dependency Graph

```
T1 (TIERS) ──→ T2 (migrate callers) ──→ T3 (daily deprecation)
T1 ────────→ T4 (components) ─→ T5 (page compose)
T1 ────────→ T6, T7, T8, T9 (reusable upgrade components)
T5/T6/T7/T8/T9 ─→ T10 (analytics) ─→ T11 (E2E) ─→ T12 (vocab sweep)
G1 runs after T1 — investigate live DB for affected users
```

---

## 6. Testing Strategy

**Unit**: `TIERS` constant shape, helpers; each component; UpgradeModal benefits generator.

**Integration**: Pricing page renders 4 tiers; modal opens + Stripe Checkout URL generated correctly.

**E2E** (T11): 5 flow tests.

Coverage target: >85% on new code.

---

## 7. Migration & Rollout

- Ship T1 first (new constants). T2 migrations land incrementally per consumer (can parallelize across plans).
- `/pricing` page rewrite behind optional feature flag for 24h staged rollout. Default on.
- Stripe product IDs preserved through rewrite — no billing disruption.
- G1 grandfathering decided case-by-case after T1 lands and affected users identified.

---

## 8. Risk Assessment

| Risk                                                                                | Severity | Mitigation                                                                                 |
| ----------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| Drift between `TIERS` and Stripe product configuration                              | High     | T1 includes verification script that reads Stripe products API and asserts matching values |
| Existing Pro users with >10 active weekly briefs lose automation on cap enforcement | High     | G1 grandfather path; surface Settings notice; avoid silent regression                      |
| `daily_slots` code paths missed during T2/T3 migration                              | Medium   | Grep-based verification; unit tests on each consumer plan                                  |
| Upgrade modal opens on unintended clicks                                            | Low      | T11 E2E validates trigger sources                                                          |
| Wrong tier-gated tooltip copy appears for a feature                                 | Low      | Per-feature tooltip content centralized in TIERS.features                                  |

---

## 9. Verification Checklist

- [ ] `src/lib/tiers.ts` exports `TIERS` with 4 entries (free/starter/pro/business)
- [ ] Each tier has: price, cadence, weekly_slots, credits, features{emailDelivery, export, teamShare, history, priorityQueue}, stripeProductId, highlighted flag
- [ ] Canonical values match positioning doc exactly:
  - [ ] Free: $0 / 0 slots / 40 lifetime credits / 14d history / no exports / no team-share / no priority
  - [ ] Starter: $7.99 / 2 slots / 300 credits / 90d history / no exports / no team-share / no priority
  - [ ] Pro: $19.99 / 10 slots / 1500 credits / 365d history / PDF+Markdown / no team-share / priority queue
  - [ ] Business: $49.99 / 30 slots / 5000 credits / 730d history / PDF+Markdown+CSV / 3-recipient team-share / priority queue
- [ ] CSV export gated to Business tier ONLY (not Pro+)
- [ ] Pro tier has `highlighted: true`
- [ ] `CREDIT_COSTS.MANUAL_BRIEF_REGEN === 8`
- [ ] All consumers (~14 plans) migrated from `TIER_LIMITS` to `TIERS`
- [ ] Back-compat alias (`TIER_LIMITS` re-export from `tiers.ts`) exists during T2 sweep, removed at end of T2
- [ ] No `daily_slots` references in new code
- [ ] `/pricing` page renders hero + 4 cards + explainer strip + FAQ + final CTA
- [ ] Pro card shows ⭐ ribbon + primary border
- [ ] "Unlimited configs" row visually emphasized (primary text, not muted)
- [ ] No "topic cap" / "daily slot" / "premium" / "unlock" / "limited time" / "only X spots" language
- [ ] CapReachedBanner renders only at 100% cap (80% is separate escalation per Briefs v4)
- [ ] UpgradeModal shows current vs target benefits clearly
- [ ] CancellationDowngradeBanner lists what user loses (honest scarcity)
- [ ] Anonymous tier CTA → `/sign-up?tier=X`; authenticated → change-plan flow
- [ ] Stripe Checkout session created correctly per tier
- [ ] E2E tests pass
- [ ] `pnpm tsc --noEmit`, `pnpm build`, `pnpm lint` clean

---

## Summary

**12 Delta + 1 conditional Gap Task** implementing v3.1 tier model + pricing page rewrite + reusable upgrade components.

Key creation: **`src/lib/tiers.ts`** — tier source of truth consumed by 14 other v3.1 plans. Legacy `src/lib/tier/limits.ts` deprecated after all consumers migrate.

Renames: `TIER_LIMITS` → `TIERS`; retired concepts: `trackers_max`, `daily_slots`. Kept: `CREDIT_COSTS` utility.

G1 handles Pro users with legacy high weekly-slot counts via grandfathering flag (not forced downgrade).
