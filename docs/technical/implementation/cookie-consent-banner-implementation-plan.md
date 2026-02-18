# Cookie Consent Banner — Engineering Implementation Plan

## Context

SignalBrief uses PostHog analytics but currently initializes tracking **unconditionally** in `AnalyticsProvider.tsx` with no user consent mechanism. GDPR/ePrivacy require informed consent before setting non-essential cookies. The [cookie-consent-banner-design.md](docs/design/ux/cookie-consent-banner-design.md) specifies a minimal compliance banner with Accept/Decline buttons.

**Goal:** Gate PostHog analytics behind explicit user consent via a fixed bottom banner on first visit.

---

## 1. Implementation Overview

- **What:** Cookie consent banner + consent-gated PostHog initialization
- **Key challenge:** Retrofitting consent into the existing unconditional PostHog init without breaking analytics for users who have already been tracked
- **Dependencies:** PostHog SDK (already installed), existing `AnalyticsProvider`, existing `/privacy#cookies` page
- **No new capabilities required** — PostHog SDK has built-in `opt_in_capturing()` / `opt_out_capturing()` methods

---

## 2. Architecture & Data Model

### Database Changes
**None.** Consent is client-side only (localStorage).

### API Changes
**None.** No server-side consent tracking needed.

### Component Hierarchy

| Component | Action | Location |
|-----------|--------|----------|
| `CookieConsentBanner` | **Create** | `src/components/cookie-consent-banner.tsx` |
| `AnalyticsProvider` | **Modify** | `src/components/AnalyticsProvider.tsx` |
| `RootLayout` | **Modify** | `src/app/layout.tsx` |
| PostHog init config | **Modify** | `src/lib/analytics/posthog.ts` |

### State Management

- **Consent state:** `localStorage` key `cookie-consent` with values `"accepted"` | `"declined"`
- **PostHog opt-out default:** Add `opt_out_capturing_by_default: true` to PostHog init config — this is the safest approach (PostHog initializes but doesn't capture until explicitly opted in)
- **Consent flow:**
  1. PostHog always initializes (needed for `opt_in_capturing()` API)
  2. On init, check `cookie-consent` in localStorage
  3. If `"accepted"` → call `posthog.opt_in_capturing()`
  4. If `"declined"` or absent → PostHog stays opted out (no cookies set, no events sent)

### Repository & Actor Pattern Compliance
**N/A** — No database operations, no server-side logic. Pure client-side feature.

---

## 3. Code Reuse Analysis

| What | Reuse |
|------|-------|
| `Button` from shadcn/ui | Yes — `variant="default"` for Accept, `variant="secondary"` for Decline |
| `initPostHog()` from `src/lib/analytics/posthog.ts` | Yes — extend with consent check |
| PostHog SDK `opt_in_capturing()` / `opt_out_capturing()` | Yes — built-in methods |
| `/privacy#cookies` page | Yes — already exists, "Learn more" links to it |
| `cn()` utility | Yes — conditional classNames |
| Existing `CookieWarning` component | **No reuse** — solves different problem (blocked cookies detection) |

**Net-new code:**
- `CookieConsentBanner` component (~80 LOC)
- Consent utility functions in `posthog.ts` (~20 LOC)
- Minor modifications to `AnalyticsProvider` (~5 LOC)

---

## 4. Database Performance Assessment

**N/A** — No database operations.

---

## 5. Workstream Breakdown

### Task T1: Add consent utilities to PostHog module
**Description:** Modify `src/lib/analytics/posthog.ts`:
1. Add `opt_out_capturing_by_default: true` to `posthog.init()` config
2. Export new functions:
   - `getAnalyticsConsent(): "accepted" | "declined" | null` — reads `cookie-consent` from localStorage
   - `setAnalyticsConsent(value: "accepted" | "declined"): void` — writes localStorage + calls `posthog.opt_in_capturing()` or `posthog.opt_out_capturing()`
3. Export consent from `src/lib/analytics/index.ts`

**Dependencies:** None
**Complexity:** Small
**Files:**
  - `src/lib/analytics/posthog.ts` (modify)
  - `src/lib/analytics/index.ts` (modify — add exports)
**Verification:** Unit test — consent functions read/write localStorage correctly, call PostHog SDK methods

### Task T2: Make AnalyticsProvider consent-aware
**Description:** Modify `src/components/AnalyticsProvider.tsx`:
1. After `initPostHog()`, check `getAnalyticsConsent()`
2. If `"accepted"` → call `posthog.opt_in_capturing()` (for returning users with prior consent)
3. If null or `"declined"` → do nothing (PostHog stays opted out by default)

**Dependencies:** T1
**Complexity:** Small
**Files:**
  - `src/components/AnalyticsProvider.tsx` (modify)
**Verification:** PostHog does not send events when consent is absent; sends events after consent accepted

### Task T3: Create CookieConsentBanner component
**Description:** New client component per design spec:
- Fixed bottom bar, `z-50`, `bg-card border-t shadow-lg`
- Text: "We use cookies to analyze site usage and improve your experience."
- "Learn more" link → `/privacy#cookies`
- Two equal-weight buttons: "Decline" (`variant="secondary"`) and "Accept All" (`variant="default"`)
- Desktop: horizontal layout. Mobile (<md): stacked full-width buttons
- Touch targets: `h-9` desktop, `h-11` mobile
- `role="dialog"` + `aria-label="Cookie consent"`
- On Accept: call `setAnalyticsConsent("accepted")`, hide banner
- On Decline: call `setAnalyticsConsent("declined")`, hide banner
- Only renders when `getAnalyticsConsent()` returns `null`
- Uses `useState` + `useEffect` to avoid SSR hydration mismatch (read localStorage in effect)

**Dependencies:** T1
**Complexity:** Small-Medium
**Files:**
  - `src/components/cookie-consent-banner.tsx` (create)
**Verification:** Banner appears on first visit, disappears after action, persists across navigations until actioned

### Task T4: Wire banner into root layout
**Description:** Add `<CookieConsentBanner />` to `src/app/layout.tsx` inside `<ThemeProvider>`, after `{children}` alongside `<PreviewToolbar />`.

**Dependencies:** T3
**Complexity:** Small
**Files:**
  - `src/app/layout.tsx` (modify)
**Verification:** Banner visible on any page when no consent cookie exists

### Task T5: Unit tests — invoke `/write-unit-test` skill
**Description:** Unit tests for consent utilities and banner component:
1. `posthog.ts` consent functions: localStorage read/write, PostHog SDK method calls
2. `CookieConsentBanner`: renders when no consent, hides when consent exists, Accept/Decline behavior

The `/write-unit-test` skill will: evaluate test necessity, apply project conventions, prune trivial tests.

**Dependencies:** T1, T3
**Complexity:** Small
**Files:**
  - `src/lib/analytics/__tests__/consent.test.ts` (create)
  - `src/components/__tests__/cookie-consent-banner.test.tsx` (create)
**Verification:** All unit tests pass

### Task T6: E2E test — invoke `/write-e2e` skill
**Description:** E2E test covering:
- Banner appears on first visit (no consent)
- "Accept All" hides banner, PostHog starts capturing
- "Decline" hides banner, PostHog does not capture
- Banner does NOT appear on return visit (consent cookie exists)
- "Learn more" navigates to `/privacy#cookies`

The `/write-e2e` skill will: check flow coverage, enforce user type matrix, apply gold standard patterns.

**Dependencies:** T4, T5
**Complexity:** Medium
**Files:**
  - `e2e/cookie-consent.spec.ts` (create)
  - `src/components/cookie-consent-banner.tsx` (add `data-testid` states: `cookie-consent-loading`, `cookie-consent-loaded`)
**Verification:** E2E tests pass

### Dependency Graph

```
T1 → [T2, T3] → T4 → T5 → T6
      (parallel)
```

- **T1** first (consent utilities)
- **T2 + T3** in parallel (AnalyticsProvider + Banner component)
- **T4** after T3 (wire into layout)
- **T5** after T1 + T3 (unit tests)
- **T6** after T4 + T5 (E2E tests)

---

## 6. Testing Strategy

### Unit Tests (via `/write-unit-test` skill)
- Consent utility functions (localStorage mock, PostHog SDK mock)
- Banner component rendering (no consent → shows, has consent → hidden)
- Button click handlers (Accept → sets accepted, Decline → sets declined)

### E2E Tests (via `/write-e2e` skill)
- Anonymous user first visit: banner visible
- Accept flow: banner disappears, analytics active
- Decline flow: banner disappears, analytics inactive
- Return visit: no banner
- Add `data-testid="cookie-consent-loaded"` to banner for gold standard waiting

---

## 7. Migration & Rollout Plan

**No database migrations.** Pure frontend change.

**Rollout:**
1. Deploy code — all existing users have no `cookie-consent` localStorage key
2. PostHog switches to `opt_out_capturing_by_default: true` — stops tracking until consent
3. Banner appears for all users on next visit
4. Users who accept resume being tracked; those who decline are never tracked

**Breaking change:** Existing users will temporarily stop being tracked until they accept the banner. This is the correct GDPR-compliant behavior — prior tracking without consent was non-compliant.

**Rollback:** Revert the `opt_out_capturing_by_default` change in PostHog config to restore unconditional tracking (not recommended for compliance reasons).

---

## 8. Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|------------|
| Analytics gap during rollout (users haven't consented yet) | Medium | Expected and GDPR-correct. Most users accept quickly. |
| SSR hydration mismatch (localStorage not available on server) | Low | Use `useEffect` to read consent state client-side only; render nothing on server |
| Banner z-index conflicts with other fixed elements | Low | Use `z-50` (same tier as other overlays); test visually |
| Consent cookie expiry (1 year per GDPR) | Low | PostHog handles this internally via `persistence_type: "localStorage"` — our consent key has no expiry in localStorage (effectively permanent until cleared). Acceptable for MVP; can add expiry logic later if needed. |

---

## 9. Verification Checklist

- [ ] Banner appears on first visit (no consent in localStorage)
- [ ] Banner does NOT appear on return visit (consent exists)
- [ ] "Accept All" sets `cookie-consent = "accepted"` and banner disappears
- [ ] "Decline" sets `cookie-consent = "declined"` and banner disappears
- [ ] PostHog is NOT capturing events when consent absent or declined
- [ ] PostHog captures events after "Accept All"
- [ ] "Learn more" links to `/privacy#cookies`
- [ ] Both buttons have equal visual weight
- [ ] Banner persists across page navigations until actioned
- [ ] Mobile: buttons full-width, 44px touch targets
- [ ] `role="dialog"` + `aria-label="Cookie consent"` present
- [ ] Keyboard accessible (Tab to buttons, Enter to activate)
- [ ] No SSR hydration errors
- [ ] Unit tests pass
- [ ] E2E tests pass
- [ ] `pnpm build` succeeds with no type errors
- [ ] `pnpm lint` passes
