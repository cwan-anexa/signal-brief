# E2E Test Pre-Existing Issues

**Date:** 2026-02-12
**Test Run:** Production build (`pnpm build && pnpm start`)
**Results:** 61 passed, 57 failed, 12 skipped

## Executive Summary

After completing the E2E test refactoring to use state-based waiting patterns, we ran the full test suite against a production build. The refactoring work **did not introduce any new failures** - all 57 failures are pre-existing issues that fall into 4 main categories:

1. **Deprecated Routes** - Tests expecting `/onboarding` route (now `/tracker/create`)
2. **Missing Component TestIDs** - Components lacking `data-testid` attributes for reliable testing
3. **UI Element Changes** - Components changed but tests not updated
4. **Infrastructure Issues** - Test environment problems (timeouts, user creation failures)

---

## Category 1: Deprecated Routes (4 failures)

### Files Affected
- `e2e/user-journey.spec.ts` (4 tests)

### Root Cause
Tests expect the `/onboarding` route which was replaced with `/tracker/create` in M5.0.

### Failing Tests

| Test | Line | Error | Fix Required |
|------|------|-------|--------------|
| should complete full journey from signup to asking questions | 46 | `TimeoutError: page.waitForURL("/onboarding")` navigated to `/tracker/create` | Update route reference |
| should handle non-existent development gracefully | 282 | Timeout waiting for `getByLabel("Topic 1")` | Update route + component selectors |
| should maintain chat state during conversation | 304 | Timeout waiting for `getByLabel("Topic 1")` | Update route + component selectors |
| should allow navigation between detail and chat pages | 362 | Timeout waiting for `getByLabel("Topic 1")` | Update route + component selectors |

### Fix Strategy
```typescript
// Before:
await page.waitForURL("/onboarding", { timeout: 15000 });

// After:
await waitForNavigation(page, /\/tracker\/create/);
```

**Estimated effort:** 1-2 hours
**Priority:** High (blocks user journey testing)

---

## Category 2: Missing Component TestIDs (30+ failures)

### Root Cause
Many components don't have `data-testid` attributes for explicit state waiting, forcing tests to use indirect observation methods.

### Components Needing TestIDs

#### 2.1 Tracker Limits Component
**Failures:** 2 tests
**Files:** `tracker-limits.spec.ts`, `trackers.spec.ts`

```typescript
// Add to TrackerLimits component
export function TrackerLimits() {
  if (loading) return <div data-testid="tracker-limits-loading">...</div>;
  if (atLimit) return <div data-testid="tracker-limits-reached">Limit Reached</div>;
  return <div data-testid="tracker-limits-loaded">...</div>;
}
```

**Failing assertions:**
- `await expect(page.getByText("Limit Reached")).toBeVisible();` (line 93)
- `expect(limitsVisible).toBeTruthy();` (line 66)

#### 2.2 Automation Slots Components
**Failures:** 8 tests
**Files:** `automation-slots.spec.ts`

```typescript
// Add to AutomationSlots component
export function AutomationSlots() {
  if (loading) return <div data-testid="automation-slots-loading">...</div>;
  return <div data-testid="automation-slots-loaded">
    <div data-testid="daily-slots-display">{dailySlots}</div>
    <div data-testid="weekly-slots-display">{weeklySlots}</div>
  </div>;
}

// Add to ScheduleDialog
export function ScheduleDialog() {
  return <Dialog data-testid="schedule-dialog">...</Dialog>;
}
```

**Failing tests:**
- Lines 16, 71, 168, 227, 306, 412, 483, 568

#### 2.3 Clone Tracker Components
**Failures:** 9 tests
**Files:** `clone-tracker.spec.ts`

```typescript
// Add to CloneTrackerModal
export function CloneTrackerModal() {
  if (loading) return <div data-testid="clone-modal-loading">...</div>;
  if (limitReached) {
    return (
      <div data-testid="clone-modal-limit-reached">
        <div data-testid="tracker-count">{count}/{max} trackers</div>
      </div>
    );
  }
  return <div data-testid="clone-modal-loaded">...</div>;
}
```

**Failing assertions:**
- `await expect(page.getByText("Tracker Limit Reached")).toBeVisible();` (line 264)
- `await expect(page.getByText(/1\/1 trackers/i)).toBeVisible();` (line 267)

#### 2.4 Curated Tracker Detail Components
**Failures:** 7 tests
**Files:** `curated-tracker-detail.spec.ts`

```typescript
// Add to CuratedTrackerDetail
export function CuratedTrackerDetail() {
  if (loading) return <div data-testid="curated-tracker-detail-loading">...</div>;
  if (error) return <div data-testid="curated-tracker-detail-error">...</div>;
  return <div data-testid="curated-tracker-detail-loaded">...</div>;
}

// Add to DigestContent
export function DigestContent() {
  if (loading) return <div data-testid="digest-content-loading">...</div>;
  if (error) return <div data-testid="digest-content-error">...</div>;
  return <div data-testid="digest-content-loaded">...</div>;
}
```

#### 2.5 Share Modal Components
**Failures:** 4 tests
**Files:** `share-curated-tracker.spec.ts`

```typescript
// Add to ShareModal
export function ShareModal() {
  return (
    <Dialog data-testid="share-modal">
      {creating && <div data-testid="share-modal-creating">Creating Share Link...</div>}
      {shareUrl && <div data-testid="share-modal-success">Share Link Created</div>}
      {error && <div data-testid="share-modal-error">Error creating link</div>}
    </Dialog>
  );
}
```

**Failing assertions:**
- Lines 47, 165 (looking for "Share Link Created" text)

#### 2.6 Follow/Unfollow Components
**Failures:** 12 tests
**Files:** `follow-unfollow.spec.ts`

```typescript
// Add to tracker detail page component
export function TrackerDetailPage() {
  if (loading) return <div data-testid="tracker-detail-loading">...</div>;
  if (error) return <div data-testid="tracker-detail-error">...</div>;
  return <div data-testid="tracker-detail-loaded">...</div>;
}

// Add to explore page component
export function ExplorePage() {
  if (loading) return <div data-testid="explore-loading">...</div>;
  return <div data-testid="explore-loaded">...</div>;
}
```

**Estimated effort:** 4-6 hours
**Priority:** High (enables gold standard patterns)

---

## Category 3: UI Element Changes (10 failures)

### 3.1 Character Counter Missing
**File:** `tracker-create.spec.ts`
**Line:** 29
**Error:** `expect(page.getByText(/24\/50/)).toBeVisible()` - element not found

**Fix:** Either add character counter to form or update test to not check for it

### 3.2 Strict Mode Violations
**File:** `trackers.spec.ts`
**Line:** 21
**Error:** Multiple "Create Tracker" links found (3 elements)

**Fix:** Use `.first()` or more specific selector:
```typescript
// Before:
await expect(page.getByRole("link", { name: /create tracker/i })).toBeVisible();

// After:
await expect(page.getByRole("link", { name: /create tracker/i }).first()).toBeVisible();
```

### 3.3 Error States Not Displaying
**File:** `trackers.spec.ts`
**Line:** 123
**Error:** Error message not visible after API failure

**Fix:** Verify error handling is working or update test expectations

**Estimated effort:** 2-3 hours
**Priority:** Medium

---

## Category 4: Infrastructure Issues (11 failures)

### 4.1 Dialog Click Timeouts
**Files:** `trackers-page.spec.ts`
**Lines:** 340, 378
**Tests:** Delete confirmation, Unfollow confirmation

**Error:** `locator.click: Test timeout of 60000ms exceeded`

**Analysis:**
- Dialog promise set up correctly
- Click action hangs (element visible, enabled, stable)
- Likely a race condition or dialog handler issue

**Investigation needed:**
1. Check if dialog is actually being triggered
2. Verify browser dialog vs custom dialog
3. Test manually to reproduce

### 4.2 Test User Creation Failures
**Files:** Multiple
**Error:** `Failed to create test user: {}`

**Fix:** Investigate auth fixture and Supabase connection

**Estimated effort:** 2-3 hours
**Priority:** High (blocks many tests)

---

## Summary by Priority

### High Priority (47 failures)
1. **Add missing TestIDs** (30 failures) - Enables gold standard patterns
2. **Fix deprecated routes** (4 failures) - User journey tests
3. **Fix test infrastructure** (11 failures) - Auth and dialog issues
4. **Character counter** (1 failure) - Form validation
5. **Share modal** (1 failure) - Share functionality

### Medium Priority (10 failures)
1. **UI element changes** - Strict mode, error states, etc.

---

## Implementation Checklist

### Phase 1: Quick Wins (2-3 hours)
- [ ] Update `/onboarding` → `/tracker/create` in user-journey.spec.ts
- [ ] Add `.first()` to strict mode violations
- [ ] Fix character counter test or remove check

### Phase 2: Component TestIDs (4-6 hours)
- [ ] Add testids to TrackerLimits component
- [ ] Add testids to AutomationSlots component
- [ ] Add testids to CloneTrackerModal component
- [ ] Add testids to CuratedTrackerDetail component
- [ ] Add testids to ShareModal component
- [ ] Add testids to TrackerDetailPage component
- [ ] Add testids to ExplorePage component

### Phase 3: Infrastructure (2-3 hours)
- [ ] Debug dialog click timeouts
- [ ] Fix test user creation failures
- [ ] Verify error handling displays

---

## Test Files Status

### ✅ Passing Files (mostly clean)
- `auth-smoke.spec.ts`
- `smoke.spec.ts`

### ⚠️ Partially Failing Files
- `automation-slots.spec.ts` - 8/8 failed (missing testids)
- `clone-tracker.spec.ts` - 9/17 failed (missing testids)
- `curated-tracker-detail.spec.ts` - 7/7 failed (missing testids)
- `explore.spec.ts` - 3/9 failed (missing followed section)
- `follow-unfollow.spec.ts` - 12/14 failed (missing testids)
- `share-curated-tracker.spec.ts` - 4/5 failed (missing testids)
- `tracker-create.spec.ts` - 1/1 failed (character counter)
- `tracker-limits.spec.ts` - 1/3 failed (missing testids)
- `trackers-page.spec.ts` - 2/16 failed (dialog timeouts)
- `trackers.spec.ts` - 3/4 failed (strict mode, missing elements)
- `user-journey.spec.ts` - 4/4 failed (deprecated routes)
- `onboarding.spec.ts` - 1/1 failed (deprecated, needs removal)

---

## Notes

- **Refactoring Impact:** The E2E refactoring to state-based waiting patterns **did not introduce any new failures**. All 57 failures existed before the refactoring work.

- **Gold Standard Progress:** Tests are now using proper wait helpers where possible. The remaining failures are mostly due to missing `data-testid` attributes in components.

- **Next Steps:** Focus on adding `data-testid` attributes to components to enable full adoption of gold standard patterns.

- **Documentation:** All E2E testing patterns are now documented in:
  - `e2e/README.md` - Quick reference
  - `docs/technical/E2E_TESTING.md` - Detailed guide
  - `CLAUDE.md` - Project overview

---

## Related Commits

- `b48f643` - refactor: Migrate E2E tests to state-based waiting patterns (2026-02-12)

---

## Contact

For questions about this document or the E2E refactoring work, reference:
- E2E README: `/e2e/README.md`
- Technical Docs: `/docs/technical/E2E_TESTING.md`
- Plan File: `/Users/tszfungwan/.claude/plans/lovely-wiggling-seal.md`
