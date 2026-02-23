# Engineering Plan: E2E Test Suite Fix — Post-Taxonomy Migration (Phase 2)

**Date:** 2026-02-22
**Branch:** `feat/internal-taxonomy-migration`
**Status:** Planning

---

## 1. Implementation Overview

After the taxonomy migration and initial E2E fixes (testids, text assertions, fixture data, auth fixture URL pattern), 67 of 111 tests still fail. This plan fixes the remaining failures.

**Root Cause Analysis:**

| # | Root Cause | Tests Affected | Fix |
|---|-----------|----------------|-----|
| RC1 | Onboarding redirect — middleware checks `onboarding-complete` cookie, which is never set for test users | ~55 (ALL authenticated tests) | Set cookie in auth fixture |
| RC2 | Onboarding tests break if cookie is set (they NEED unonboarded users) | 3 (onboarding.spec.ts) | New `newUser` fixture |
| RC3 | Share page text: "create your own tracker" → should be "brief" | 2 (share-page.spec.ts) | Test assertion fix |
| RC4 | Other taxonomy text mismatches in share-page expired link | 1 | Test assertion fix |

---

## 2. Architecture & Data Model

No schema or architecture changes. This is a test infrastructure fix only.

**Middleware flow (proxy.ts:164-175):**
```
Authenticated user hits protected route
  → Check cookie "onboarding-complete" === "true"
  → If missing → redirect to /onboarding
  → If present → allow through
```

**Current test flow (BROKEN):**
```
createTestUser() → has_completed_onboarding: false, no cookie
loginViaClerk() → Clerk signs in, triggers middleware
middleware → no cookie → redirect to /onboarding
fixture waitForURL → matches /onboarding ✅
test navigates to /briefs → middleware redirects to /onboarding → timeout ❌
```

**Fixed test flow:**
```
createTestUser() → has_completed_onboarding: true (default)
loginViaClerk() → Clerk signs in
fixture → set "onboarding-complete" cookie via addCookies()
fixture → navigate to / → middleware allows through to /briefs
fixture waitForURL → matches /briefs ✅
```

---

## 3. Workstream Breakdown

### T1: Fix `authenticatedUser` Fixture — Set Onboarding Cookie

**Priority:** CRITICAL — unblocks ~55 tests
**Complexity:** Small
**Dependencies:** None

**File:** `e2e/fixtures/index.ts`

**Changes:**
1. After `loginViaClerk()`, set the `onboarding-complete` cookie via Playwright's `addCookies` API
2. Update profile to `has_completed_onboarding: true` in the database
3. Navigate to "/" (which will now redirect to `/briefs` instead of `/onboarding`)
4. Keep existing `waitForURL` pattern

**Implementation:**
```typescript
// After loginViaClerk:
await loginViaClerk(page, user.email, user.password);

// Set onboarding cookie so middleware allows access to protected routes
await page.context().addCookies([{
  name: "onboarding-complete",
  value: "true",
  domain: "localhost",
  path: "/",
}]);

// Mark onboarding complete in DB (matches cookie state)
await database.updateProfile(user.id, { has_completed_onboarding: true });

// Wait for Clerk's navigation to complete — now redirects to /briefs
await page.waitForURL(/\/(briefs|feed|settings|onboarding)/, {
  timeout: 30000,
});
```

**Also:** Update `createTestUser()` to default `has_completed_onboarding: true` since most tests need onboarded users.

**Verification:** Run any authenticated test (e.g., `trackers.spec.ts`) — should reach `/briefs` instead of timing out on onboarding.

---

### T2: Add `newUser` Fixture for Onboarding Tests

**Priority:** HIGH — enables onboarding tests to work independently
**Complexity:** Small
**Dependencies:** T1

**File:** `e2e/fixtures/index.ts`

**Changes:**
1. Add a `newUser` fixture that creates a user WITHOUT setting the onboarding cookie
2. Profile has `has_completed_onboarding: false` (override the new default)

**Implementation:**
```typescript
newUser: async ({ page }, use) => {
  const user = await createTestUser({ skipOnboarding: true });
  try {
    await page.goto("/");
    await loginViaClerk(page, user.email, user.password);
    // Do NOT set onboarding cookie — user should be redirected to /onboarding
    await page.waitForURL(/\/(onboarding)/, { timeout: 30000 });
    await use(user);
  } finally {
    await page.evaluate(() => { try { localStorage.clear(); } catch {} try { sessionStorage.clear(); } catch {} }).catch(() => {});
    await deleteTestUser(user.id);
  }
},
```

Also update `createTestUser()` to accept options:
```typescript
export async function createTestUser(
  options: { emailPrefix?: string; skipOnboarding?: boolean } = {}
): Promise<TestUser> {
  const { emailPrefix = "test", skipOnboarding = false } = options;
  // ...
  has_completed_onboarding: !skipOnboarding,
  // ...
}
```

---

### T3: Update Onboarding Tests to Use `newUser` Fixture

**Priority:** HIGH
**Complexity:** Small
**Dependencies:** T2

**File:** `e2e/onboarding.spec.ts`

**Changes:**
Replace `authenticatedUser` with `newUser` in all 3 test cases:
- Line 17: `authenticatedUser` → `newUser`
- Line 31: `authenticatedUser` → `newUser` (rename destructured var)
- Line 65: `authenticatedUser` → `newUser` (rename destructured var + db reference)

---

### T4: Fix Share Page Text Assertions

**Priority:** MEDIUM
**Complexity:** Trivial
**Dependencies:** None (parallel with T1-T3)

**File:** `e2e/share-page.spec.ts`

**Changes:**
1. Line 173 (expired link): Check if text assertion matches "create your own brief" — update if needed
2. Line 214 (invalid token): `"create your own tracker"` → `"create your own brief"`

---

### T5: Verify & Fix Remaining Failures

**Priority:** MEDIUM
**Complexity:** Small-Medium
**Dependencies:** T1, T2, T3, T4

After applying T1-T4, run full E2E suite and fix any remaining failures. Expected categories:
- Any other taxonomy text mismatches missed in the initial pass
- Any timing issues from the fixture change
- Curated tracker detail / explore tests (likely fixed by T1 since they were timing out on onboarding)

---

## 4. Dependency Graph

```
T1 (auth fixture) ──→ T2 (newUser fixture) ──→ T3 (onboarding tests)
                                                        ↓
T4 (share text) ────────────────────────────────→ T5 (verify all)
```

T1 and T4 can run in parallel. T2 depends on T1. T3 depends on T2. T5 runs last.

---

## 5. Testing Strategy

**No new tests needed** — this plan fixes existing tests.

**Verification steps:**
1. After T1: Run `pnpm test:e2e -- --grep "should load trackers page"` — should pass
2. After T3: Run `pnpm test:e2e -- --grep "Onboarding"` — should pass
3. After T4: Run `pnpm test:e2e -- --grep "share"` — should pass
4. After T5: Run `pnpm test:e2e` — target: 90+ passing, 0 taxonomy-related failures

---

## 6. Risk Assessment

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| Cookie domain mismatch in CI | Low | Use `localhost` which matches local dev and CI |
| Onboarding tests flaky with new fixture | Low | `newUser` fixture isolates onboarding state cleanly |
| Some tests need unonboarded user besides onboarding.spec | Low | Grep for `onboarding` in all spec files to find any |
| `addCookies` timing — cookie must be set before navigation | Low | Set before any `page.goto()` call |

---

## 7. Files Modified

| File | Action | Task |
|------|--------|------|
| `e2e/fixtures/index.ts` | Add cookie setting, add `newUser` fixture | T1, T2 |
| `e2e/helpers/auth.ts` | Add options param to `createTestUser()` | T1, T2 |
| `e2e/onboarding.spec.ts` | Use `newUser` fixture | T3 |
| `e2e/share-page.spec.ts` | Fix text assertions | T4 |
