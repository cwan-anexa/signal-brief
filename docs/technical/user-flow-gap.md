# User Flow Gaps

Identified during user flow mapping exercise (2026-02-17). These gaps represent mismatches between design docs and current implementation that would block E2E golden path tests.

| Gap | Route | Status |
|-----|-------|--------|
| 1 | `/explore` | ✅ Resolved |
| 2 | `/digest` | ✅ Resolved |
| 3 | `/development` | ✅ Resolved |
| 4 | Settings design doc | Open (documentation) |
| 5 | Watch edit flow | Open (verification) |
| 6 | Onboarding redirect | ✅ Resolved |
| 7 | Landing → `/explore` | ✅ Resolved (via Gap 1) |

---

## Gap 1: `/explore` is Protected but Design Says Public

**Issue:** [proxy.ts:52-62](../../src/proxy.ts) lists `/explore(.*)` as a protected route requiring auth. But [explore-page-design.md §Design Principles #1](../design/ux/explore-page-design.md) says: *"Show, don't gate — Anonymous users see 100% of the catalog."* The anonymous user flows cannot work as designed.

**Impact:** Anonymous users clicking "Explore Briefs" from landing page get redirected to `/sign-in` instead of seeing the catalog. This breaks the primary conversion funnel.

**Fix needed:** Remove `/explore(.*)` from `isProtectedRoute` in proxy.ts.

**Status: ✅ RESOLVED** — `/explore`, `/digest`, and `/development` were removed from `isProtectedRoute` in proxy.ts. The comment on line 59-61 confirms these are intentionally public.

**Affected flows:** Landing → Explore (browse), Landing → Recipe card → Brief, Explore → Follow → Sign-in redirect

---

## Gap 2: `/digest` is Protected but Shared Links Need Anonymous Access

**Issue:** [proxy.ts:52-62](../../src/proxy.ts) lists `/digest(.*)` as protected. But [digest-page-design-v2.md §7](../design/ux/digest-page-design-v2.md) specifies anonymous access via shared links with 100% content visible.

**Impact:** Shared brief links redirect anonymous recipients to sign-in instead of showing content.

**Fix needed:** Either remove `/digest(.*)` from `isProtectedRoute`, or add share-token-based bypass logic.

**Status: ✅ RESOLVED** — `/explore`, `/digest`, and `/development` were removed from `isProtectedRoute` in proxy.ts. The comment on line 59-61 confirms these are intentionally public.

**Affected flows:** Shared link → Brief page (anonymous)

---

## Gap 3: `/development` is Protected but Shared Signal Links Need Anonymous Access

**Issue:** [proxy.ts:52-62](../../src/proxy.ts) lists `/development(.*)` as protected. But [signal-detail-page-design-v2.md §7](../design/ux/signal-detail-page-design-v2.md) specifies: *"Anonymous: Visible (100% — show, don't gate)"*.

**Impact:** Shared signal detail links redirect anonymous recipients to sign-in.

**Fix needed:** Either remove `/development(.*)` from `isProtectedRoute`, or add share-token-based bypass logic.

**Status: ✅ RESOLVED** — `/explore`, `/digest`, and `/development` were removed from `isProtectedRoute` in proxy.ts. The comment on line 59-61 confirms these are intentionally public.

**Affected flows:** Shared link → Signal detail (anonymous)

---

## Gap 4: No Settings Page Design Doc

**Issue:** `/settings` is a protected route and is referenced in navigation, but no UX design document exists for the settings page under `docs/design/ux/`. How users navigate there (presumably from app header/sidebar) and what tabs/content it has is not specified in the design docs.

**Impact:** Cannot map settings-related user flows for E2E testing.

**Fix needed:** Create settings page design doc, or document existing implementation.

**Affected flows:** Any flow involving user profile editing, tier management, or preferences outside onboarding

---

## Gap 5: Watch Edit Flow Not Fully Mapped

**Issue:** [watches-design-v3.md §5.2](../design/ux/watches-design-v3.md) mentions "Edit" in card dropdown actions, and [watch-editing-design.md](../design/ux/watch-editing-design.md) exists. The route would be `/watch/[id]/edit`. This flow needs verification against the edit design doc to confirm navigation paths.

**Impact:** Edit flow E2E tests may miss navigation or state transitions.

**Fix needed:** Verify edit flow against watch-editing-design.md and confirm route structure.

---

## Gap 6: Onboarding Redirect for Not-Yet-Onboarded Users

**Issue:** [onboarding-page-design.md §Edge Cases](../design/ux/onboarding-page-design.md) says: *"User on `/trackers` (not onboarded) redirects to `/onboarding`."* However, [proxy.ts](../../src/proxy.ts) only checks `onboarding-complete` cookie for the auth redirect routes (`/`, `/sign-in`, `/sign-up`). It does NOT enforce onboarding redirect when authenticated users access `/trackers` directly.

**Impact:** Users who haven't completed onboarding can access `/trackers` directly and see an empty dashboard with no guidance.

**Fix needed:** Add onboarding check to proxy for all protected app routes (or at minimum `/trackers`), not just auth redirect routes.

**Status: ✅ RESOLVED** — Added onboarding guard in proxy.ts that checks `onboarding-complete` cookie for authenticated users on all protected routes (except `/onboarding` itself). Users without the cookie are redirected to `/onboarding`.

---

## Gap 7: Landing Page Recipe Cards Link to `/explore/[id]` but `/explore` is Protected

**Issue:** [landing-page-design.md §Section 2](../design/ux/landing-page-design.md) says recipe card CTAs go to `/explore/[id]`. Since `/explore(.*)` is protected (Gap 1), anonymous users clicking these cards would be redirected to sign-in.

**Impact:** The recipe showcase "View Latest Brief" CTA — designed to be the "aha moment" — fails for its primary audience (anonymous visitors).

**Fix needed:** Resolving Gap 1 (removing `/explore` from protected routes) fixes this gap as well.

**Status: ✅ RESOLVED** — `/explore`, `/digest`, and `/development` were removed from `isProtectedRoute` in proxy.ts. The comment on line 59-61 confirms these are intentionally public.
