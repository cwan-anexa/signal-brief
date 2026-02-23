# Engineering Plan: E2E Test Suite Fix — Phase 3 (43 Remaining Failures)

**Date:** 2026-02-22
**Branch:** `feat/internal-taxonomy-migration`
**Status:** Planning
**Predecessor:** `docs/engineering/e2e-test-fix-plan.md` (Phase 2 — onboarding cookie fix)

---

## 1. Implementation Overview

After Phase 2 (onboarding cookie + taxonomy text fixes), 59 of 111 tests pass and 43 still fail. This plan fixes the remaining failures, organized by root cause.

**Root Cause Analysis:**

| # | Root Cause | Tests Affected | Fix Type |
|---|-----------|----------------|----------|
| RC1 | **Onboarding redirect loop** — `PATCH /api/profile` doesn't set `onboarding-complete` cookie after completing onboarding | ~5 (onboarding.spec.ts + free-tier F9) | App code fix |
| RC2 | **Cookie consent dialog** — blocks page interaction in anonymous/fresh-context tests | ~3 (digest-page, anonymous-flows) | Test fixture fix |
| RC3 | **Auth URL bugs** — components use `/auth/sign-up`, `/signup` instead of `/sign-up`; tests use `?next=` instead of `?redirect_url=` | ~5 (explore, digest-page, share-page) | App code + test fix |
| RC4 | **Route migration incomplete** — components still link to `/trackers` but tests expect `/briefs` | ~5 (explore, curated-watches, free-tier) | App code fix |
| RC5 | **Taxonomy text mismatches** — stale "tracker"/"digest" text in components and tests | ~8 (free-tier, development-detail, curated-detail, explore) | App code + test fix |
| RC6 | **Strict mode violations (text)** — `getByText()` matches multiple elements due to partial text overlap | ~5 (curated-detail, watch-editing, development-detail) | Test fix |
| RC7 | **Duplicate testid elements** — testids resolve to 2 DOM elements in production build | ~4 (onboarding, watch-editing) | Investigation + fix |
| RC8 | **"Change Schedule" button removed** — automation-slots tests look for UI that no longer exists | ~3 (automation-slots) | Test rewrite |
| RC9 | **Curated detail heading mismatch** — test expects "Latest Brief" heading that doesn't exist | ~2 (curated-tracker-detail) | Test fix |
| RC10 | **Back nav arrow character** — tests assert `"← Back to Brief"` but component uses SVG icon | ~3 (free-tier, development-detail) | Test fix |

---

## 2. Workstream Breakdown

### T1: Fix Onboarding Cookie on Completion (App Code)

**Priority:** CRITICAL — fixes onboarding redirect loop
**Complexity:** Small
**Dependencies:** None

**Root cause:** `PATCH /api/profile` writes `has_completed_onboarding: true` to DB but never sets the `onboarding-complete` HTTP cookie. After completion, middleware redirects to `/onboarding` (no cookie), onboarding page redirects to `/briefs` (DB says complete) → infinite loop.

**File:** `src/app/api/profile/route.ts`

**Changes:**
When `hasCompletedOnboarding: true` is in the request body, set cookie on the response:

```typescript
// After successful profile update, if onboarding was marked complete:
if (validated.data.hasCompletedOnboarding) {
  const response = NextResponse.json(responseBody);
  response.cookies.set("onboarding-complete", "true", {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365, // 1 year
  });
  return response;
}
```

**Tests fixed:** onboarding.spec.ts (2 tests), free-tier F9

**Verification:** `npx playwright test e2e/onboarding.spec.ts`

---

### T2: Dismiss Cookie Consent in Test Fixtures

**Priority:** HIGH — unblocks anonymous tests
**Complexity:** Small
**Dependencies:** None (parallel with T1)

**Root cause:** `CookieConsentBanner` renders on all pages when `localStorage["cookie-consent"]` is absent. Anonymous tests use fresh browser contexts without this key.

**File:** `e2e/fixtures/index.ts`

**Changes:**
1. In `authenticatedUser` fixture, seed `cookie-consent` in localStorage before navigation
2. Create a shared helper or add to existing anonymous test setup

For authenticated fixture, add after `page.goto("/")` but before `loginViaClerk`:
```typescript
await page.evaluate(() => {
  localStorage.setItem("cookie-consent", "accepted");
});
```

For anonymous tests (using `baseTest`), each test needs to seed localStorage after `page.goto()`:
```typescript
await page.goto(url);
await page.evaluate(() => localStorage.setItem("cookie-consent", "accepted"));
```

Alternatively, add a `page` fixture override that auto-seeds this:
```typescript
page: async ({ page }, use) => {
  // Seed cookie consent to prevent banner in all tests
  await page.addInitScript(() => {
    localStorage.setItem("cookie-consent", "accepted");
  });
  await use(page);
},
```

The `addInitScript` approach is best — it runs before any page loads, covering both authenticated and anonymous tests.

**Tests fixed:** digest-page.spec.ts (1), anonymous-flows with cookie consent blocking (~2)

**Verification:** `npx playwright test e2e/digest-page.spec.ts`

---

### T3: Fix Auth URLs in Components

**Priority:** HIGH
**Complexity:** Small
**Dependencies:** None (parallel with T1, T2)

**Root cause:** Multiple components hardcode wrong auth URLs instead of using `routes.signUp()` / `routes.signIn()`.

**Files to fix (app code — use routing constants):**

| File | Current | Correct |
|------|---------|---------|
| `src/components/explore/BottomCTA.tsx:45` | `"/signup?next=/explore"` | `routes.signUpWithNext("/explore")` |
| `src/components/brief-delivery/DigestBottomCTA.tsx:30` | `"/auth/sign-up"` | `routes.signUp()` → `"/sign-up"` |
| `src/components/brief-delivery/DigestPageHeader.tsx:48,53` | `"/auth/sign-up"`, `"/auth/sign-in"` | `"/sign-up"`, `"/sign-in"` |
| `src/components/brief-delivery/InlineCTA.tsx:17` | `"/auth/sign-up"` | `"/sign-up"` |
| `src/app/share/[token]/page.tsx:235,241` | `"/auth/sign-up"`, `"/auth/sign-in"` | `"/sign-up"`, `"/sign-in"` |
| `src/components/PricingTable.tsx:40` | `"/signup"` | `"/sign-up"` |

**Files to fix (E2E test assertions):**

| File | Current | Correct |
|------|---------|---------|
| `e2e/explore.spec.ts:46` | `"/sign-up?next=/explore"` | `"/sign-up?redirect_url=%2Fexplore"` |
| `e2e/explore.spec.ts:62` | `"/sign-up?next=/explore"` | `"/sign-up?redirect_url=%2Fexplore"` |

**Files to fix (unit test assertions):**

| File | Current | Correct |
|------|---------|---------|
| `src/components/explore/__tests__/BottomCTA.test.tsx:27` | `"/signup?next=/explore"` | Match output of `routes.signUpWithNext("/explore")` |
| `src/components/brief-delivery/__tests__/DigestBottomCTA.test.tsx:28` | `"/auth/sign-up"` | `"/sign-up"` |
| `src/components/brief-delivery/__tests__/InlineCTA.test.tsx:26` | `"/auth/sign-up"` | `"/sign-up"` |
| `src/components/brief-delivery/__tests__/DigestPageHeader.test.tsx` | `"/auth/sign-up"`, `"/auth/sign-in"` | `"/sign-up"`, `"/sign-in"` |

**Tests fixed:** explore.spec.ts (2 anonymous), digest-page (href checks)

**Verification:** `pnpm test -- --testPathPattern="BottomCTA|DigestBottomCTA|InlineCTA|DigestPageHeader"` then `npx playwright test e2e/explore.spec.ts`

---

### T4: Fix Route Migration — `/trackers` → `/briefs`

**Priority:** HIGH
**Complexity:** Small
**Dependencies:** None (parallel with T1-T3)

**Root cause:** Some components still link to `/trackers` but E2E tests expect `/briefs` (the new canonical route).

**Files to fix (app code):**

| File | Line | Current | Correct |
|------|------|---------|---------|
| `src/components/explore/FollowingShelf.tsx` | 19 | `href="/trackers"` | `href="/briefs"` or `routes.briefs()` |
| `src/components/explore/BottomCTA.tsx` | 26 | `href="/trackers"` (auth variant) | `href="/briefs"` or `routes.briefs()` |

**Tests fixed:** explore.spec.ts:110 (view all link), explore.spec.ts:142 (auth CTA), curated-watches.spec.ts:77, free-tier-flows.spec.ts:232

**Verification:** `npx playwright test e2e/explore.spec.ts e2e/curated-watches.spec.ts`

---

### T5: Fix Taxonomy Text Mismatches

**Priority:** HIGH
**Complexity:** Small-Medium
**Dependencies:** None (parallel with T1-T4)

**Changes needed:**

**E2E test fixes:**

| File | Line | Current | Correct |
|------|------|---------|---------|
| `e2e/explore.spec.ts` | 141 | `"Create Your Tracker"` | `"Create Your Brief"` |
| `e2e/development-detail.spec.ts` | 149 | `"← Back to Brief"` | Use `toContainText("Back to Brief")` (SVG icon, not `←` char) |
| `e2e/free-tier-flows.spec.ts` | 124 | `"← Back to Brief"` | Use `toContainText("Back to Brief")` |

**Note:** Check all remaining `← ` prefix assertions across E2E tests — the back nav uses a Lucide `<ArrowLeft>` SVG icon which doesn't produce a text `←` character.

**Verification:** `npx playwright test e2e/explore.spec.ts e2e/development-detail.spec.ts e2e/free-tier-flows.spec.ts`

---

### T6: Fix Strict Mode Violations (Text Matching)

**Priority:** MEDIUM
**Complexity:** Small
**Dependencies:** None (parallel)

**Root cause:** `getByText("X")` matches multiple elements when the text appears in both a title and a quoted description/subtitle.

**Fixes — use more specific locators:**

| File | Line | Current | Fix |
|------|------|---------|-----|
| `e2e/curated-tracker-detail.spec.ts` | 41 | `page.getByText(tracker.template_outcome!)` | Add `.first()` or use more specific locator like `page.getByRole("heading").getByText(...)` |
| `e2e/watch-editing.spec.ts` | 33 | `page.getByText("Test Watch")` | `page.getByText("Test Watch", { exact: true })` |

**Verification:** `npx playwright test e2e/curated-tracker-detail.spec.ts e2e/watch-editing.spec.ts`

---

### T7: Investigate & Fix Duplicate Testid Elements

**Priority:** MEDIUM
**Complexity:** Medium (requires investigation)
**Dependencies:** None (parallel)

**Root cause:** In production build, some testids resolve to 2 DOM elements:
- `onboarding-loaded` (2 elements)
- `edit-watch-loaded` (2 elements)

This should NOT happen in production (React Strict Mode double-render only applies in dev). Possible causes:
1. Next.js 16 streaming/suspense creating temporary duplicates
2. Layout component rendering children twice
3. RSC + client hydration creating duplicate client components

**Investigation steps:**
1. Open browser at the failing pages, inspect DOM for duplicate elements
2. Check if suspense boundaries or streaming create transient duplicates
3. Check if `Suspense` fallback renders alongside resolved content

**Likely fix:** Use `.first()` on the locator as a pragmatic workaround, OR add unique testid suffixes if the duplication is intentional (e.g., loading skeleton + loaded content).

**Tests fixed:** onboarding.spec.ts (1 — redirect test), watch-editing.spec.ts (2)

---

### T8: Rewrite Automation Slots Tests

**Priority:** MEDIUM
**Complexity:** Medium-Large
**Dependencies:** T1, T2

**Root cause:** "Change Schedule" button was removed from `StatusTrackerCard`. The slot assignment flow now works differently — need to discover the new trigger mechanism.

**Investigation needed:**
1. How does a user currently access slot assignment? (dropdown menu? settings page? different button?)
2. Is `SlotAssignmentDialog` still used? If so, what triggers it?
3. If the feature UI was removed entirely, these tests should be skipped/deleted

**File:** `e2e/automation-slots.spec.ts`

**Tests affected:** 3 tests (assign daily slot, reassign cadence, remove from slot)

**Approach:** Either rewrite to use the new UI trigger or skip with explanatory comment if the feature is no longer accessible via UI.

---

### T9: Fix Curated Tracker Detail Test Assertions

**Priority:** MEDIUM
**Complexity:** Small
**Dependencies:** T6 (strict mode fixes)

**File:** `e2e/curated-tracker-detail.spec.ts`

**Changes:**
1. Line 115: Remove assertion for `heading({ name: /latest brief/i })` — this heading doesn't exist in the component. Replace with an assertion that matches what actually renders (the tracker title or digest content area).
2. Fix the strict mode violation on `template_outcome` text (from T6).

**Tests fixed:** curated-tracker-detail.spec.ts (2)

---

### T10: Remaining Test Fixes (Sweep)

**Priority:** MEDIUM
**Complexity:** Small-Medium
**Dependencies:** T1-T9

After applying T1-T9, run full E2E suite and fix any remaining failures. Expected categories:
- Additional text mismatches missed in T5
- Timing issues from fixture changes
- Tests that depend on multiple fixes (e.g., needs both cookie consent + auth URL fix)

---

## 3. Dependency Graph

```
[T1 (onboarding cookie)] ──────────────────────────────────────────┐
[T2 (cookie consent)]    ──────────────────────────────────────────┤
[T3 (auth URLs)]         ──────────────────────────────────────────┤
[T4 (route migration)]   ──────────────────────────────────────────┤──→ T10 (sweep)
[T5 (taxonomy text)]     ──────────────────────────────────────────┤
[T6 (strict mode)]       ──→ T9 (curated detail) ─────────────────┤
[T7 (duplicate testids)] ──────────────────────────────────────────┤
[T8 (automation slots)]  ──────────────────────────────────────────┘
```

T1 through T8 can all run in parallel. T9 depends on T6. T10 runs last after all others complete.

---

## 4. Testing Strategy

**No new tests needed** — this plan fixes existing tests.

**Verification steps:**
1. After T1: `npx playwright test e2e/onboarding.spec.ts` — 3 should pass
2. After T2: `npx playwright test e2e/digest-page.spec.ts` — anonymous tests pass
3. After T3: `npx playwright test e2e/explore.spec.ts` — anonymous tests pass
4. After T4: `npx playwright test e2e/explore.spec.ts e2e/curated-watches.spec.ts` — route assertions pass
5. After T5+T6+T9: `npx playwright test e2e/development-detail.spec.ts e2e/free-tier-flows.spec.ts` — text assertions pass
6. After T10: `pnpm test:e2e` — target: 100+ passing, ≤5 failures (likely T8 automation-slots if feature is removed)

---

## 5. Risk Assessment

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| Cookie set in API response doesn't propagate to middleware | Low | Same-origin cookie with `path: "/"` + `sameSite: "lax"` will be sent on subsequent navigations |
| `addInitScript` for cookie consent conflicts with consent tests | Low | No consent-specific E2E tests exist currently |
| BottomCTA `routes.signUpWithNext()` produces encoded URL that breaks test assertion | Medium | Use exact output of `routes.signUpWithNext()` in test assertion (`%2F` encoding) |
| Automation slots feature removed — 3 tests need deletion not rewrite | Medium | Check with user before deleting tests |
| Duplicate testid root cause is Next.js streaming — `.first()` may be flaky | Medium | Investigate DOM before applying `.first()` workaround |

---

## 6. Files Modified

| File | Action | Task |
|------|--------|------|
| `src/app/api/profile/route.ts` | Set onboarding-complete cookie | T1 |
| `e2e/fixtures/index.ts` | Add cookie consent `addInitScript` | T2 |
| `src/components/explore/BottomCTA.tsx` | Fix auth URL + route | T3, T4 |
| `src/components/brief-delivery/DigestBottomCTA.tsx` | Fix auth URL | T3 |
| `src/components/brief-delivery/DigestPageHeader.tsx` | Fix auth URL | T3 |
| `src/components/brief-delivery/InlineCTA.tsx` | Fix auth URL | T3 |
| `src/app/share/[token]/page.tsx` | Fix auth URL | T3 |
| `src/components/PricingTable.tsx` | Fix auth URL | T3 |
| `src/components/explore/FollowingShelf.tsx` | Fix route `/trackers` → `/briefs` | T4 |
| `e2e/explore.spec.ts` | Fix URL assertions + taxonomy text | T3, T5 |
| `e2e/development-detail.spec.ts` | Fix back-nav arrow assertion | T5 |
| `e2e/free-tier-flows.spec.ts` | Fix back-nav arrow + route assertions | T5, T4 |
| `e2e/curated-tracker-detail.spec.ts` | Fix strict mode + heading assertions | T6, T9 |
| `e2e/watch-editing.spec.ts` | Fix strict mode text match | T6 |
| `e2e/automation-slots.spec.ts` | Rewrite or skip (pending investigation) | T8 |
| `src/components/explore/__tests__/BottomCTA.test.tsx` | Fix URL assertion | T3 |
| `src/components/brief-delivery/__tests__/DigestBottomCTA.test.tsx` | Fix URL assertion | T3 |
| `src/components/brief-delivery/__tests__/InlineCTA.test.tsx` | Fix URL assertion | T3 |
| `src/components/brief-delivery/__tests__/DigestPageHeader.test.tsx` | Fix URL assertion | T3 |
