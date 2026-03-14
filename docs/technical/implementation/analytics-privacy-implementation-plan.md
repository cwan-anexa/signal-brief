# Engineering Plan: GDPR-Compliant Analytics Consent + Privacy Settings Toggle

**Status:** Approved
**Date:** 2026-03-14
**Design Reference:** `docs/design/ux/analytics-privacy-setting-design.md`

---

## 1. Implementation Overview

**What:** Fix the analytics consent system to be genuinely GDPR/ePrivacy compliant (don't initialize PostHog until consent is given), then add a "Privacy" toggle in Settings for ongoing consent management.

**Two problems being solved:**
1. **Compliance fix:** PostHog currently initializes on every page load regardless of consent, setting cookies before the user agrees. This violates ePrivacy Directive.
2. **Settings toggle:** Users who accepted via the cookie banner have no way to revoke consent (GDPR Art. 7(3)).

**Key technical challenge:** PostHog is currently initialized eagerly in `AnalyticsProvider` on mount. It must become consent-gated — only initialized after `getAnalyticsConsent() === "accepted"`.

**Dependencies:** PostHog JS SDK, existing consent utilities, cookie consent banner, settings page.

---

## 2. Architecture & Data Model

### Database Changes
**None.** Consent is purely client-side (`localStorage` + PostHog SDK).

### API Changes
**None.**

### Component & Module Changes

| File | Action | What changes |
|------|--------|-------------|
| `src/lib/analytics/posthog.ts` | **Modify** | Add `initPostHogIfConsented()`, add `revokeAnalyticsConsent()` with cookie cleanup, add try/catch on localStorage |
| `src/components/AnalyticsProvider.tsx` | **Modify** | Replace eager `initPostHog()` with consent-gated `initPostHogIfConsented()`, listen for consent changes |
| `src/components/cookie-consent-banner.tsx` | **Modify** | Accept → init PostHog immediately; Decline → ensure PostHog never inits |
| `src/components/settings/PrivacySection.tsx` | **Create** | Toggle component for ongoing consent control |
| `src/components/settings/SettingsContent.tsx` | **Modify** | Insert Privacy card between Email and Profile |

### State Management
- **Consent source of truth:** `localStorage["cookie-consent"]`
- **PostHog initialization:** Only when consent is `"accepted"`
- **Consent revocation:** `posthog.reset()` clears all PostHog cookies/localStorage, then PostHog is not re-initialized

### Architectural Change: Consent-Gated Initialization

**Before (broken):**
```
App mounts → initPostHog() always → PostHog sets cookies → check consent → opt in/out
```

**After (compliant):**
```
App mounts → check consent → if "accepted" → initPostHog() + opt_in
                           → if null/declined → PostHog never touches the browser
```

**On consent revocation (toggle OFF or future banner change):**
```
User revokes → posthog.reset() (clears cookies/storage) → PostHog not re-initialized until next accept
```

### Repository & Actor Pattern Compliance
**N/A** — no database access, no business logic service.

---

## 3. Code Reuse Analysis

| Category | Reuse |
|----------|-------|
| **Consent utilities** | Extend existing `getAnalyticsConsent()`, `setAnalyticsConsent()` in `posthog.ts` |
| **Component pattern** | `EmailPreferencesSection` layout for `PrivacySection` |
| **UI primitives** | `Switch`, `Label`, `Card` from shadcn/ui |
| **Cookie banner** | Existing component — modify handlers, keep UI |

**Net-new:**
- `revokeAnalyticsConsent()` function (~10 LOC)
- `initPostHogIfConsented()` function (~5 LOC)
- `PrivacySection.tsx` component (~40 LOC)
- Try/catch wrappers on localStorage access (~10 LOC)

---

## 4. Database Performance Assessment

**N/A** — no database operations.

---

## 5. Workstream Breakdown

### Task T1: Make PostHog initialization consent-gated

**Description:** Refactor `posthog.ts` and `AnalyticsProvider.tsx` so PostHog is only initialized when consent is `"accepted"`. Add `revokeAnalyticsConsent()` that calls `posthog.reset()` to clear all PostHog cookies/localStorage. Add try/catch guards on all `localStorage` access.

**Dependencies:** None
**Estimated Complexity:** Medium
**Files:**
- `src/lib/analytics/posthog.ts` (modify)
  - Add `initPostHogIfConsented()`: checks consent, only calls `initPostHog()` + `opt_in_capturing()` if `"accepted"`
  - Add `revokeAnalyticsConsent()`: calls `posthog.reset()` if loaded (clears all PostHog cookies/storage), sets localStorage to `"declined"`
  - Modify `setAnalyticsConsent("accepted")`: now also calls `initPostHog()` + `opt_in_capturing()` (initializes on accept)
  - Modify `setAnalyticsConsent("declined")`: delegates to `revokeAnalyticsConsent()`
  - Wrap all `localStorage.getItem`/`setItem` in try/catch (returns `null` / no-ops on `SecurityError`)
  - Export new functions from `index.ts`
- `src/components/AnalyticsProvider.tsx` (modify)
  - Replace `initPostHog()` + manual opt-in check with `initPostHogIfConsented()`
  - Result: if consent is null or declined, PostHog never initializes — zero cookies

**Verification:**
- No consent → PostHog not initialized, no cookies set
- Accept → PostHog initialized, tracking works
- Revoke → `posthog.reset()` called, cookies cleared
- localStorage blocked → no crashes, graceful degradation

---

### Task T2: Update cookie consent banner handlers

**Description:** Ensure banner "Accept All" triggers PostHog initialization immediately, and "Decline" ensures PostHog is never initialized. The banner UI stays the same.

**Dependencies:** T1
**Estimated Complexity:** Small
**Files:**
- `src/components/cookie-consent-banner.tsx` (modify)
  - `handleAccept()`: calls `setAnalyticsConsent("accepted")` (which now also inits PostHog — handled in T1)
  - `handleDecline()`: calls `setAnalyticsConsent("declined")` (which now calls `revokeAnalyticsConsent()` — handled in T1)
  - No UI changes needed — the handlers already call the right functions, T1 makes those functions do the right things

**Verification:** Accept → PostHog initializes immediately. Decline → PostHog stays uninitialized. Banner behavior unchanged.

**Note:** This task may require zero code changes if T1's `setAnalyticsConsent` refactor handles everything. Verify and confirm.

---

### Task T3: Create PrivacySection settings component

**Description:** Create `PrivacySection.tsx` following `EmailPreferencesSection` pattern. Toggle reads from `getAnalyticsConsent()`, toggles via `setAnalyticsConsent()`.

**Dependencies:** T1
**Estimated Complexity:** Small
**Files:**
- `src/components/settings/PrivacySection.tsx` (create)

**Component spec:**
- `"use client"` component
- `useState<boolean>` initialized from `getAnalyticsConsent() === "accepted"`
- Toggle ON → `setAnalyticsConsent("accepted")` (inits PostHog)
- Toggle OFF → `setAnalyticsConsent("declined")` (revokes, clears cookies)
- Layout: `flex items-center justify-between gap-4`
- Label: "Usage analytics", Description: "Help improve SignalBrief by sharing anonymous usage data. No personal information is collected."
- "Learn more" link → `/privacy#cookies`
- `data-testid="privacy-section-loaded"`, `data-testid="analytics-toggle"`

**Verification:** Toggle renders, changes consent state, no type errors

---

### Task T4: Integrate PrivacySection into SettingsContent

**Description:** Import and add Privacy card in Preferences tab between Email and Profile sections.

**Dependencies:** T3
**Estimated Complexity:** Small
**Files:**
- `src/components/settings/SettingsContent.tsx` (modify — ~10 lines inserted after line 169)

**Verification:** Privacy card visible in correct position

---

### Task T5: Update unit tests

**Description:** Update existing consent tests and add new ones for consent-gated initialization and revocation.

**Dependencies:** T1, T3
**Estimated Complexity:** Medium
**Files:**
- `src/lib/analytics/__tests__/consent.test.ts` (modify — update existing tests, add new cases)
- `src/lib/analytics/__tests__/posthog.test.ts` (modify — add consent-gated init tests)
- `src/components/settings/__tests__/PrivacySection.test.tsx` (create)

**New test cases for consent.test.ts:**
- `setAnalyticsConsent("declined")` calls `posthog.reset()` when loaded
- `setAnalyticsConsent("accepted")` calls `initPostHog()` + `opt_in_capturing()`
- `getAnalyticsConsent()` returns `null` when localStorage throws `SecurityError`
- `setAnalyticsConsent()` no-ops when localStorage throws `SecurityError`

**New test cases for posthog.test.ts:**
- `initPostHogIfConsented()` does NOT init when consent is null
- `initPostHogIfConsented()` does NOT init when consent is "declined"
- `initPostHogIfConsented()` inits + opts in when consent is "accepted"

**PrivacySection tests:**
- Renders toggle ON when consent is "accepted"
- Renders toggle OFF when consent is "declined" or null
- Toggle ON calls `setAnalyticsConsent("accepted")`
- Toggle OFF calls `setAnalyticsConsent("declined")`
- "Learn more" link href is `/privacy#cookies`

**Verification:** All tests pass

---

### Task T6: E2E test — invoke `/write-e2e` skill

**Description:** E2E test for analytics privacy toggle on settings page and cookie banner consent flow.
The `/write-e2e` skill will: check flow coverage, enforce gold standard patterns.

**Dependencies:** T1, T2, T3, T4
**Estimated Complexity:** Small
**Files:**
- E2E spec file (create or extend existing)

**Verification:** E2E test passes against production build

---

### Dependency Graph

```
T1 → [T2, T3, T5]
T3 → T4
[T1, T2, T3, T4] → T6

Parallel after T1: T2, T3, T5 can all run in parallel
T4 runs after T3
T6 runs last
```

---

## 6. Testing Strategy

### Unit Tests (Jest)
- **Consent utilities:** Verify consent-gated init, revocation with `posthog.reset()`, localStorage error handling
- **PrivacySection:** Verify toggle reflects and changes consent state
- **Existing tests:** Update to reflect new behavior (e.g., `setAnalyticsConsent("declined")` now calls `reset()`)
- Mock `posthog` module, mock `localStorage` for SecurityError scenarios

### E2E Tests (Playwright)
- Settings → Preferences → Privacy toggle visible and functional
- Gold standard: `data-testid` + `waitForComponentLoad`

### Test Data
- No external services beyond authenticated user fixture
- Purely client-side — no DB fixtures needed

---

## 7. Migration & Rollout Plan

**No database migrations.** Purely client-side changes.

**Behavioral change:** Users who previously accepted analytics and reload the page will still have PostHog initialize (their `localStorage["cookie-consent"]` is `"accepted"`). No disruption.

**Edge case:** Users who previously declined but had PostHog cookies set (from the old eager-init bug) won't get those cookies cleaned up until they interact with the toggle. This is acceptable — the cookies are inert since PostHog won't re-initialize for declined users.

**Rollback:** Revert commit. No data cleanup needed.

---

## 8. Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|------------|
| PostHog events lost during consent-gated transition | Low | Only affects users who haven't consented — we shouldn't be tracking them anyway |
| `posthog.reset()` clears distinct_id on revocation | Low | Expected — user identity reset is part of consent revocation. Re-identified on next opt-in. |
| `initPostHog()` called multiple times (accept → revoke → accept) | Low | `initPostHog()` already guards with `if (posthog.__loaded) return` |
| localStorage SecurityError in strict privacy browsers | Low | Try/catch returns `null` / no-ops — PostHog stays uninitialized (correct for privacy-strict users) |
| Cookie banner shows every visit when localStorage blocked | Low | Acceptable UX for users who block storage — matches their privacy expectations |

---

## 9. Verification Checklist

**GDPR/ePrivacy Compliance:**
- [ ] PostHog NOT initialized when consent is null (first visit)
- [ ] PostHog NOT initialized when consent is "declined"
- [ ] PostHog initialized ONLY when consent is "accepted"
- [ ] No PostHog cookies set before consent
- [ ] `posthog.reset()` called on consent revocation (clears all PostHog cookies/storage)
- [ ] Banner "Accept All" → PostHog initializes immediately
- [ ] Banner "Decline" → PostHog never initializes

**Settings Toggle:**
- [ ] Privacy card in Preferences tab between Email and Profile
- [ ] Toggle reads initial state from `getAnalyticsConsent()`
- [ ] Toggle ON → inits PostHog, starts tracking
- [ ] Toggle OFF → revokes consent, clears PostHog cookies
- [ ] Label: "Usage analytics", description present, "Learn more" → `/privacy#cookies`

**Resilience:**
- [ ] localStorage `SecurityError` → graceful degradation (no crashes)
- [ ] SSR → no crashes (`typeof window` guards)
- [ ] PostHog not loaded → consent functions still persist to localStorage

**Code Quality:**
- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
- [ ] All unit tests pass (existing updated + new added)
- [ ] `data-testid` attributes on new components
