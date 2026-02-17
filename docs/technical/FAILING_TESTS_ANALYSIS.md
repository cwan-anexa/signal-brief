# Failing Unit Tests Analysis

**Date:** 2026-02-17
**Total:** 32 test files, 152 test cases, 14 root cause categories

## Summary Table

| # | Root Cause | Files | Tests | Effort |
|---|-----------|-------|-------|--------|
| 1 | UI text/copy changed, tests not updated | 9 | ~30 | Low |
| 2 | Missing `@jest-environment jsdom` | 1 | 8 | Trivial |
| 3 | New route dependencies not mocked | 4 | ~20 | Medium |
| 4 | Auth migrated Supabase → Clerk, tests use old pattern | 2 | ~22 | Medium |
| 5 | Missing `@react-email/render` mock | 1 | 3 | Low |
| 6 | Rate limiter state leaks between tests | 2 | ~16 | Medium |
| 7 | Missing `useRouter`/`useSearchParams` mock | 3 | ~22 | Low |
| 8 | API endpoint URL renamed, tests mock old URL | 1 | 5 | Low |
| 9 | Protected route list changed | 1 | 1 | Trivial |
| 10 | Interface/type contract changed (locale→geographicFocus) | 1 | 5 | Medium |
| 11 | Wrong error class thrown (`Error` vs `DigestGenerationError`) | 1 | 2 | Trivial (source bug) |
| 12 | Component behavior changed, tests assert old behavior | 3 | ~9 | Medium |
| 13 | Mock shape mismatch (`undefined` vs `null`) | 1 | 1 | Trivial |
| 14 | Redirect status code changed (307→308) | 1 | 1 | Trivial |

---

## Category 1: UI Text/Copy Changed (9 files, ~30 tests)

Component copy was updated but tests still assert old strings.

| File | What Changed |
|------|-------------|
| `src/components/tracker/__tests__/OverviewStats.test.tsx` | `"Custom Trackers"` → `"Trackers"`, `"Daily Automation"` → `"Daily Slots"`, etc. |
| `src/components/tracker/__tests__/StatusTrackerCard.test.tsx` | `"View Latest Brief"` → `"View Brief"`, removed `actionSlot` prop |
| `src/components/tracker/__tests__/StatusTrackerCard-edit.test.tsx` | `"Delete Tracker"` → `"Delete Watch"` |
| `src/components/digest/__tests__/DigestPageHeader.test.tsx` | `"Back to Trackers"` → `"Back to My Watches"` |
| `src/components/development/__tests__/BackNavigation.test.tsx` | `"← Back to Brief"` (literal arrow) → Lucide icon + `"Back to Brief"` |
| `src/components/explore/__tests__/ExploreHeader.test.tsx` | `"Explore Intelligence Briefs"` → `"Explore"`, `/signup` → `/sign-up` |
| `src/components/marketing/__tests__/FinalCTA.test.tsx` | `href="/signup"` → `href="/sign-up"` |
| `src/components/__tests__/DevelopmentCard.test.tsx` | Bullets now prefixed with `"• "` |
| `src/components/explore/__tests__/ExploreTrackerCard.test.tsx` | `.line-clamp-4` class removed from recipe block |

---

## Category 2: Missing `@jest-environment jsdom` (1 file, 8 tests)

Global jest config is `testEnvironment: "node"`. React component tests must opt into jsdom via docblock.

| File | Issue |
|------|-------|
| `src/components/settings/__tests__/ProfileSection.test.tsx` | No jsdom docblock → `ReferenceError: document is not defined` |

**Fix:** Add `/** @jest-environment jsdom */` as the first line.

---

## Category 3: New Route Dependencies Not Mocked (4 files, ~20 tests)

Routes gained new dependencies (e.g., `generateWatchTitle`, `getOrCreateProfile`, first-brief-free logic) that tests don't mock.

| File | Missing Mock |
|------|-------------|
| `src/app/api/trackers/__tests__/route.test.ts` | `generateWatchTitle()` + `getOrCreateProfile()` |
| `src/app/api/trackers/__tests__/route-post-cadence.test.ts` | `getOrCreateProfile()` |
| `src/app/actions/__tests__/digest-actions.test.ts` | Profile mock returns `null` → first-brief-free bypasses credit flow |
| `src/app/actions/__tests__/first-brief-free.test.ts` | Same profile mock issue |

---

## Category 4: Auth Migrated Supabase → Clerk (2 files, ~22 tests)

Tests still mock `supabase.auth.getUser()` but routes now use Clerk's `auth()`.

| File | Issue |
|------|-------|
| `src/app/api/explore/__tests__/explore-api.test.ts` | All explore API routes (clone, ask, follow, unfollow, followed) |
| `src/lib/supabase/__tests__/server.test.ts` | `auth()` called lazily inside fetch callback, not during `createServerClient()` |

---

## Category 5: Missing `@react-email/render` Mock (1 file, 3 tests)

| File | Issue |
|------|-------|
| `src/app/api/dev/send-test-email/__tests__/route.test.ts` | `render(DigestEmail(...))` fails in Node env |

---

## Category 6: Rate Limiter State Leaks Between Tests (2 files, ~16 tests)

In-memory rate limiter state not properly isolated between test cases.

| File | Issue |
|------|-------|
| `src/lib/__tests__/rate-limit.test.ts` | `tierCache` not cleared in `beforeEach` |
| `src/app/api/contact/__tests__/route.test.ts` | Real rate limiter not mocked; success test consumes attempts → subsequent tests get 429 |

---

## Category 7: Missing Router/Navigation Mocks (3 files, ~22 tests)

| File | Missing Mock |
|------|-------------|
| `src/app/(app)/onboarding/__tests__/OnboardingFlow.test.tsx` | `useSearchParams` not in `next/navigation` mock |
| `src/app/(app)/watch/[id]/edit/__tests__/EditWatchContent.test.tsx` | `useRouter` not set up |
| `src/app/(app)/development/[id]/__tests__/DevelopmentDetailContent.test.tsx` | Child `IntelligenceAssist` calls `useRouter` |

---

## Category 8: API Endpoint Renamed (1 file, 5 tests)

| File | Issue |
|------|-------|
| `src/app/(app)/explore/__tests__/ExploreContent.test.tsx` | Tests mock `/api/explore/featured` + `/templates` → component fetches `/api/explore/curated` |

---

## Category 9: Protected Route List Changed (1 file, 1 test)

| File | Issue |
|------|-------|
| `src/lib/routing/__tests__/navigation.test.ts` | `/tracker/create` moved to `LEGACY_REDIRECTS`, no longer in protected list |

---

## Category 10: Interface Contract Changed (1 file, 5 tests)

| File | Issue |
|------|-------|
| `src/lib/ai/prompts/__tests__/digest.test.ts` | Tests pass `locale: LocaleInfo` object but source uses `geographicFocus: string` |

---

## Category 11: Wrong Error Class — Source Bug (1 file, 2 tests)

| File | Issue |
|------|-------|
| `src/lib/services/__tests__/digest-generation-service.test.ts` | Source throws `new Error()` instead of `new DigestGenerationError()` |

**Note:** This is a source code bug, not a test bug. The service should throw `DigestGenerationError`.

---

## Category 12: Component Behavior Changed (3 files, ~9 tests)

| File | Issue |
|------|-------|
| `src/app/(app)/onboarding/__tests__/SuccessState.test.tsx` | Input no longer reverts on rename error (stays editable for retry) |
| `src/components/__tests__/FollowButton.test.tsx` | Button starts in `"Loading..."` idle state; tests query by `name: /follow/i` immediately |
| `src/app/(app)/explore/[id]/__tests__/CuratedTrackerDetail.test.tsx` | Same FollowButton idle issue + clone is a link not button for unauth |

---

## Category 13: Mock Shape Mismatch (1 file, 1 test)

| File | Issue |
|------|-------|
| `src/lib/db/repositories/__tests__/credit-repository.test.ts` | Expects `p_metadata: null` but receives `p_metadata: undefined` |

---

## Category 14: Redirect Status Code Changed (1 file, 1 test)

| File | Issue |
|------|-------|
| `src/__tests__/proxy.test.ts` | Some routes return 308 instead of expected 307 |

---

## Recommended Fix Priority

1. **Trivial fixes** (Categories 2, 9, 11, 13, 14) — 5 files, ~13 tests. One-line or few-line changes.
2. **Text/copy alignment** (Category 1) — 9 files, ~30 tests. Mechanical updates to match current component output.
3. **Mock additions** (Categories 3, 5, 7) — 8 files, ~45 tests. Add missing mocks for new dependencies/hooks.
4. **Auth migration** (Category 4) — 2 files, ~22 tests. Rewrite auth mocking from Supabase to Clerk pattern.
5. **State isolation & behavior** (Categories 6, 8, 10, 12) — 7 files, ~35 tests. Require understanding current behavior and rewriting test logic.
