# Failing E2E Tests Report

**Date:** 2026-02-18
**Suite:** Full E2E test run
**Results:** 47 passed, 42 failed, 5 skipped
**Key Issue:** PostHog fixture rewritten (now working), but E2E suite has multiple systemic issues

---

## Summary by Root Cause

| Category | Count | Fix Type | Priority |
|---|---|---|---|
| **Strict Mode** (2 elements) | 7 | Locator `.first()` | 🟢 High |
| **Test Assertion Mismatch** | 3 | Update expectations | 🟢 High |
| **Share UUID Issue** | 4 | Pass `null` createdBy | 🟢 High |
| **60s Timeouts** | 8 | Parallel load / Clerk UI | 🟡 Medium |
| **Functional Failures** | 20 | Investigate per-test | 🔴 Low |

**Quick Wins:** Fix groups A, B, C first = 14 tests (33% of failures)

---

## A. Strict Mode Violations — Locator resolves to 2 elements

**Root Cause:** Components render in multiple places (main + sidebar, title + quoted text, etc.). Using `getByText()` or `getByTestId()` without specificity triggers strict mode error.

**Fix:** Add `.first()` or use more specific locators like `page.getByRole('main').getByTestId(...)`

| # | File | Line | Test | Expected Locator |
|---|---|---|---|---|
| 1 | `anonymous-flows.spec.ts` | 193 | A4: returning user sign in | `locator('[data-testid="onboarding-loaded"]').first()` |
| 2 | `curated-tracker-detail.spec.ts` | 41 | F10: display tracker details | `getByText(tracker.template_outcome!).first()` |
| 3 | `watch-editing.spec.ts` | 33 | E15: edit page dropdown nav | `getByText('Test Watch').first()` |
| 4 | `watch-editing.spec.ts` | 67 | E15: pre-filled edit form | `getByTestId('edit-watch-loaded').first()` |
| 5 | `watch-editing.spec.ts` | 95 | E15: save changes | `getByTestId('edit-watch-loaded').first()` |
| 6 | `paid-tier-flows.spec.ts` | 183 | P2: cadence daily option | `getByTestId('cadence-daily').first()` |
| 7 | `paid-tier-flows.spec.ts` | 219 | P2: watch form textarea | `locator('[data-testid="watch-for-textarea"]').first()` |

---

## B. Test Assertion Mismatch — Wrong expected value

**Root Cause:** Tests expect old URL query parameter names or navigation destinations that don't match implementation.

**Fix:** Update test assertions to match actual implementation behavior.

| # | File | Line | Test | Issue | Expected → Actual |
|---|---|---|---|---|---|
| 8 | `explore.spec.ts` | 46 | A6: anonymous banner | Query param mismatch | `?next=/explore` → `?redirect_url=%2Fexplore` |
| 9 | `explore.spec.ts` | 57 | A7: bottom CTA signup | Query param mismatch | `?next=/explore` → `?redirect_url=%2Fexplore` |
| 10 | `free-tier-flows.spec.ts` | 90 | F2: signal detail back nav | Back navigation points to wrong page | `"← Back to Brief"` → `"Back to Explore"` |

---

## C. Share UUID Type Mismatch

**Root Cause:** `shares.created_by` is `uuid` type in database schema, but tests pass Clerk user IDs (e.g., `user_39r0MSFPxlLy6GJcXXEYz6g8KF0`) which are strings, not UUIDs.

**Error:** `invalid input syntax for type uuid: "user_39r0MSFPxlLy6GJcXXEYz6g8KF0"`

**Fix:** Pass `null` for `createdBy` parameter in `createShare()` calls (tests verify anonymous share access, not ownership).

**Schema Issue:** Production app may also have this bug — `shareRepo.create()` in `/api/share` passes `actor.userId` (Clerk ID) into a UUID column. Needs migration to change `shares.created_by` to `text` type.

| # | File | Line | Test | Current Code | Fix |
|---|---|---|---|---|---|
| 11 | `share-page.spec.ts` | 41 | E9/E10: shared digest | `createShare(digest.id, testUser.id, null)` | `createShare(digest.id, null, null)` |
| 12 | `share-page.spec.ts` | 113 | E10: dev card nav | `createShare(digest.id, testUser.id, null)` | `createShare(digest.id, null, null)` |
| 13 | `share-page.spec.ts` | 163 | E16: expired link | `createShare(digest.id, testUser.id, null)` | `createShare(digest.id, null, null)` |
| 14 | `share-curated-tracker.spec.ts` | 75 | F8: share link | `createShare(digest.id, authenticatedUser.id, null)` | `createShare(digest.id, null, null)` |

---

## D. 60-Second Timeouts

**Root Cause:** Multiple causes depending on test:
- **Clerk UI sign-up flows** (A2, A3): Need real Clerk sign-up modal to work in browser
- **Automation slots, follow/unfollow** (P1, P2, E20): Parallel test load overwhelming local Supabase
- **Complex API chains** (tracker-create, free-tier F3): Database queries timeout under concurrent load

**Fix:**
- Run subset with `--workers=1` to isolate real bugs from flaky timeouts
- Reduce parallel workers in CI if timeouts are environmental
- Investigate individual tests when run solo

| # | File | Test | Timeout Duration | Likely Cause |
|---|---|---|---|---|
| 15 | `anonymous-flows.spec.ts:79` | A2: sign up → onboarding | 60s (test timeout) | Clerk UI sign-up modal in browser |
| 16 | `anonymous-flows.spec.ts:129` | A3: sign up with description | 60s (test timeout) | Clerk UI sign-up modal in browser |
| 17 | `automation-slots.spec.ts:14` | P1: assign to daily slot | 60s (test timeout) | Supabase query timeout under parallel |
| 18 | `automation-slots.spec.ts:111` | P2: reassign daily → weekly | 60s (test timeout) | Supabase query timeout under parallel |
| 19 | `automation-slots.spec.ts:173` | P2: remove from slot | 60s (test timeout) | Supabase query timeout under parallel |
| 20 | `follow-unfollow.spec.ts:80` | E20: unfollow detail | 60s (test timeout) | Parallel load; passes solo |
| 21 | `free-tier-flows.spec.ts:187` | F3: follow curated | 60s (test timeout) | Parallel load |
| 22 | `tracker-create.spec.ts:16` | F4: create tracker | 60s (test timeout) | Waiting for `tracker-create-loaded` testid |

---

## E. Functional Failures — Feature not working as expected

**Root Cause:** Varies by test — navigation logic, page load states, API failures, dialog visibility, etc.

**Fix:** Investigate per-test when previous groups are resolved.

| # | File | Test | Issue | Duration |
|---|---|---|---|---|
| 23 | `anonymous-flows.spec.ts:402` | A8: shared signal link | Share creation fails (UUID issue cascades) | 651ms |
| 24 | `anonymous-flows.spec.ts:488` | A9: shared brief link | Share creation fails (UUID issue cascades) | 638ms |
| 25 | `curated-tracker-detail.spec.ts:62` | F10: dev detail nav | Navigation not working | 8.1s |
| 26 | `development-detail.spec.ts:120` | E3: back to digest | Back link points to Explore not Digest | 7.7s |
| 27 | `development-detail.spec.ts:163` | E12: Intelligence Assist | AI response not appearing | 33.8s |
| 28 | `development-detail.spec.ts:234` | E14: profile settings | Profile dropdowns not persisting | 7.8s |
| 29 | `digest-page.spec.ts:20` | E3: load digest page | Digest page not loading | 7.6s |
| 30 | `digest-page.spec.ts:130` | F8: share dialog | Share dialog not opening | 7.5s |
| 31 | `free-tier-flows.spec.ts:292` | F4: watch form submit | Form submission failing | 4.7s |
| 32 | `free-tier-flows.spec.ts:344` | F4: cadence gating | Manual-only cadence not showing | 2.7s |
| 33 | `free-tier-flows.spec.ts:378` | F5: Generate Now | Brief generation not triggering | 34.1s |
| 34 | `free-tier-flows.spec.ts:504` | F6: profile dropdowns | Settings page dropdowns | 8.3s |
| 35 | `free-tier-flows.spec.ts:540` | F7: share signal | Share button not working | 8.0s |
| 36 | `free-tier-flows.spec.ts:615` | F8: share brief | Share button not working | 8.2s |
| 37 | `onboarding.spec.ts:30` | E1: complete onboarding | Button click failing at step 2 | 9.4s |
| 38 | `paid-tier-flows.spec.ts:259` | P3: Deepen research | Deep research upgrade not working | 10.7s |
| 39 | `share-curated-tracker.spec.ts:14` | F8: share link creation | "Share Link Created" not visible | 8.3s |
| 40 | `tracker-limits.spec.ts:15` | P2: free tier limit | API returns non-ok response | 2.8s |
| 41 | `trackers.spec.ts:57` | F1: followed empty state | Network error `ERR_NETWORK_IO_SUSPENDED` | 5.3s |
| 42 | `follow-unfollow.spec.ts:29` | E4: follow detail | Passes solo (1 worker), fails in full suite | 34.8s |

---

## Environment & Setup

**Build:** `pnpm build` with `NEXT_PUBLIC_IS_E2E=true`
**Server:** `pnpm start` (production build)
**Database:** Local Supabase (`supabase start`)
**Test Command:** `pnpm test:e2e` (default: `--workers=auto`)

---

## Next Steps

### Phase 1: Quick Wins (Estimated 30 min)
1. Fix strict mode violations (7 tests) — add `.first()` to locators
2. Fix assertion mismatches (3 tests) — update expected values
3. Fix share UUID (4 tests) — pass `null` for createdBy

### Phase 2: Medium Priority (Estimated 2 hours)
1. Reduce parallel workers or fix timeout causes (8 tests)
2. Verify Clerk sign-up flow for A2/A3 tests

### Phase 3: Deep Investigation (Estimated 4+ hours)
1. Investigate remaining functional failures (20 tests)
2. Consider schema change for `shares.created_by` from `uuid` → `text`

---

## Related Issues

- **PostHog:** Fixed in this session — now correctly exposes `window.__posthog` and polls on load
- **Schema Bug:** `shares.created_by uuid` can't store Clerk user IDs — needs migration
- **Parallel Load:** Local Supabase may be hitting statement timeouts under concurrent test load

