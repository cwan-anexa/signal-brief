# Centralized Routing Architecture - Engineering Plan

**Date:** 2026-02-15
**Status:** Planning Complete - Ready for Implementation
**Supersedes:** `centralize-routing-proposal.md` (extends scope beyond auth)

---

## Context

**Problem:** Routing logic is scattered across 3 layers (proxy, server components, client components) with 23+ navigation call sites, 18+ hardcoded route strings, and 5 critical auth bugs documented in `centralize-routing-proposal.md`.

**Scope:** The proposal fixes auth routing (5 issues). This plan **extends** scope to centralize ALL app routing — route definitions, type-safe builders, navigation logic, and security validation.

**Outcome:** Single source of truth for all routes, type-safe navigation, auth bug fixes, proxy simplified by ~33%.

---

## Architecture

### New Module: `src/lib/routing/`

```
src/lib/routing/
├── index.ts              # Public API re-exports
├── constants.ts          # Route paths + classifications (single source of truth)
├── routes.ts             # Type-safe route builders (26+ functions)
├── navigation.ts         # Auth/onboarding destination logic + cookie helpers
├── validation.ts         # Open redirect prevention (allow-list)
├── legacy.ts             # Legacy redirect mappings (/story → /development)
└── __tests__/
    ├── routes.test.ts
    ├── navigation.test.ts
    └── validation.test.ts
```

### Key Design Decisions

1. **Function-based exports** (matches repository pattern in `src/lib/db/repositories/`)
2. **Pure functions** for all decision logic (testable, no side effects)
3. **Edge-compatible** (proxy runs in Edge runtime — no Node.js-only APIs)
4. **Cookie lifecycle** centralized (set/clear onboarding cookie in one place)
5. **Allow-list validation** for `?next` parameter (prevents open redirects)

### Route Classifications

```typescript
// constants.ts - Single source of truth
export const ROUTE_GROUPS = {
  marketing: ["/", "/pricing", "/contact", "/privacy", "/terms"],
  auth: ["/login", "/signup", "/forgot-password", "/reset-password"],
  protected: ["/trackers", "/onboarding", "/settings", "/explore", "/feed",
              "/tracker", "/watch", "/development", "/digest"],
  authRedirect: ["/", "/login", "/signup"], // authenticated users redirected away
};

export const LEGACY_REDIRECTS = { "/story": "/development" };
```

### Route Builders (usage pattern)

```typescript
import { routes } from "@/lib/routing";

// Before (hardcoded strings):
router.push("/trackers");
router.push(`/development/${id}`);
window.location.href = "/login";
redirect("/login");

// After (type-safe):
router.push(routes.trackers());
router.push(routes.development(id));
window.location.href = routes.login();
redirect(routes.login());

// New: destination preservation
routes.loginWithNext("/explore")  // → "/login?next=%2Fexplore"
```

### Navigation Logic (from proposal, centralized)

```typescript
// navigation.ts - All "where should user go?" decisions
getPostAuthDestination(hasCompletedOnboarding, next?)  // → destination path
getPostOnboardingDestination(next?)                     // → destination path
isProtectedPath(pathname)                               // → boolean
shouldRedirectAuthenticated(pathname)                   // → boolean
setOnboardingCookie(response)                           // cookie lifecycle
clearOnboardingCookie(response)                         // CRITICAL: sign-out
hasOnboardingCookie(request)                            // Edge-compatible check
```

### Security: Open Redirect Prevention

```typescript
// validation.ts
isAllowedDestination(path)  // rejects: absolute URLs, protocol-relative, path traversal
// Only allows paths starting with known protected routes
```

---

## Code Reuse

| Existing Pattern | Location | How We Reuse |
|---|---|---|
| Function-based exports | `src/lib/db/repositories/` | Same pattern for routing functions |
| Cookie management | `src/lib/auth/anonymous.ts` | Mirror cookie set/delete pattern |
| Actor discriminated union | `src/lib/auth/get-user.ts` | Inform navigation context types |
| `DatabaseError` class | `src/lib/db/repositories/` | No DB in routing — pure logic only |

### Functions Extracted from Proxy

| From `proxy.ts` | To routing service | Lines saved |
|---|---|---|
| `PROTECTED_PATHS` + `isProtectedPath()` | `constants.ts` + `navigation.ts` | ~15 |
| Auth redirect logic (Flow 2) | `navigation.ts` | ~12 |
| Onboarding check (Flow 2b) | `navigation.ts` (removed — delegated) | ~37 |
| Legacy redirects | `legacy.ts` | ~10 |
| Cookie set/check logic | `navigation.ts` | ~14 |

**Proxy reduction:** ~268 → ~180 lines (33%)

---

## Workstreams

### Dependency Graph

```
WS1: Routing Service (no deps)
  ↓
WS2: Sign-Out Fix (WS1)     WS3: Proxy Simplification (WS1)
  ↓                            ↓
  └──────────┬─────────────────┘
             ↓
  ┌──────────┼──────────┬──────────┐
  WS4        WS5        WS6        WS7
  Auth       Client     Server     Legacy
  Forms      Components Components Redirects
  (parallel) (parallel) (parallel) (parallel)
  └──────────┴──────────┴──────────┘
             ↓
  WS8: Testing (all above)
```

### WS1: Create Routing Service (Foundation)

**Risk:** LOW | **New files, no integration yet**

| File | Lines | Description |
|---|---|---|
| `src/lib/routing/index.ts` | ~40 | Public API re-exports |
| `src/lib/routing/constants.ts` | ~60 | All route paths + classifications |
| `src/lib/routing/routes.ts` | ~150 | 26+ route builder functions |
| `src/lib/routing/navigation.ts` | ~180 | Auth/onboarding logic + cookie helpers |
| `src/lib/routing/validation.ts` | ~100 | `isAllowedDestination()` + security checks |
| `src/lib/routing/legacy.ts` | ~50 | `/story` → `/development` mapping |

### WS2: Fix Sign-Out Cookie Pollution (Bug Fix)

**Risk:** LOW | **Files:** `src/app/api/auth/signout/route.ts`

- Import `clearOnboardingCookie` from routing service
- Call before returning response
- Update existing test file: `src/app/api/auth/signout/__tests__/route.test.ts`

### WS3: Simplify Proxy

**Risk:** MEDIUM | **File:** `src/proxy.ts`

- Import routing service functions
- Replace hardcoded constants with `isProtectedPath()`, `shouldRedirectAuthenticated()`
- Delegate Flow 2 to `getPostAuthDestination()` with `?next` support
- Remove Flow 2b (duplicate onboarding check — now handled by Flow 2)
- Use `getLegacyRedirect()` for `/story/*` redirects
- Keep preview routing in proxy (dev-only concern)

### WS4: Update Auth Forms (Destination Preservation)

**Risk:** LOW | **4 files**

| File | Change |
|---|---|
| `src/app/login/login-form.tsx` | Read `?next` from `searchParams`, pass to `window.location.href` |
| `src/app/signup/signup-form.tsx` | Same pattern as login |
| `src/app/auth/callback/route.ts` | Read OAuth `state` param, validate, redirect with `?next` |
| `src/app/(app)/onboarding/OnboardingFlow.tsx` | Use `getPostOnboardingDestination(searchParams.get("next"))` |

**OAuth state preservation** — pass `?next` through OAuth flow via `state` parameter, validate on return.

### WS5: Update Client Components (Type-Safe Routes)

**Risk:** LOW | **~15 files** — replace hardcoded strings with `routes.*()` calls

Key files:
- `src/components/SignOutButton.tsx` → `routes.login()`
- `src/app/(app)/onboarding/FirstWatchStep.tsx` → `routes.explore()`
- `src/app/(app)/tracker/create/CreateTrackerForm.tsx` → `routes.trackers()`
- `src/components/FollowButton.tsx` → `routes.loginWithNext("/explore")`
- + ~11 more files

### WS6: Update Server Components (Type-Safe Routes)

**Risk:** LOW | **5 files** — replace `redirect("/path")` with `redirect(routes.path())`

- `src/app/(app)/onboarding/page.tsx` (2 redirects)
- `src/app/(app)/settings/page.tsx` (1 redirect)
- `src/app/(app)/watch/[id]/edit/page.tsx` (2 redirects)
- `src/app/reset-password/page.tsx` (1 navigation)

### WS7: Legacy Redirects

**Risk:** LOW | Already extracted in WS1/WS3 — verify working.

### WS8: Comprehensive Testing

**Risk:** MEDIUM | **Depends on all workstreams**

**Unit tests** (~75 tests):
- `routes.test.ts` — all builder functions, parameter encoding, edge cases
- `navigation.test.ts` — `getPostAuthDestination()`, `getPostOnboardingDestination()`, cookie helpers
- `validation.test.ts` — allow-list, malicious URLs, path traversal, edge cases

**E2E tests** (3 new in `e2e/auth.spec.ts`):
1. **Destination preservation (email login):** `/explore` → login → onboarding → `/explore`
2. **Cross-account fix:** User A signs out → User B signs up → onboarding required
3. **Legacy redirect:** `/story/123` → `/development/123`

---

## Migration & Rollout

| Phase | Workstreams | Risk | Rollback |
|---|---|---|---|
| 1: Foundation | WS1 + WS2 | LOW | Remove imports, revert signout |
| 2: Core Change | WS3 | MEDIUM | `git revert` proxy commit |
| 3: Components | WS4-7 (parallel) | LOW | Revert individual files |
| 4: Validation | WS8 | LOW | Tests only |

**Phase 2 monitoring:** Watch for redirect loops and 500 errors in proxy for 24h post-deploy.

---

## Risk Assessment

| Risk | Severity | Mitigation |
|---|---|---|
| Proxy redirect loops | HIGH | Unit tests for all flows, E2E coverage, 24h monitoring |
| OAuth state malformed | MEDIUM | try/catch with fallback to default destination |
| Missed hardcoded routes | LOW | `grep` check for remaining string literals |
| Open redirect vulnerability | HIGH | `isAllowedDestination()` allow-list, reject absolute/protocol-relative URLs |

---

## Verification Checklist

**Auth flows:**
- [ ] Email login respects `?next` parameter
- [ ] Email signup respects `?next` parameter
- [ ] OAuth login preserves destination via state
- [ ] Sign-out clears onboarding cookie (cross-account fix)
- [ ] New user in same browser → onboarding required

**Route safety:**
- [ ] `?next=https://evil.com` → rejected, uses default
- [ ] `?next=//evil.com` → rejected
- [ ] `?next=/../etc/passwd` → rejected
- [ ] `?next=/trackers` → accepted

**Type safety:**
- [ ] No hardcoded route strings remain (grep verification)
- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds

**Tests:**
- [ ] ~75 unit tests pass for routing service
- [ ] 3 new E2E tests pass
- [ ] All existing E2E tests pass (no regressions)

---

## Security Benefits

**Centralization reduces attack surface:**

| Aspect | Before (Scattered) | After (Centralized) |
|---|---|---|
| Open redirect validation | None — `?next` set but never validated | Single `isAllowedDestination()` function with allow-list |
| Cookie lifecycle | No clear owner, sign-out bug | `setOnboardingCookie()` / `clearOnboardingCookie()` owned |
| New feature risk | Developer might add unvalidated navigation | Validation built into helpers, type-safe |
| Audit surface | Review entire codebase (23+ call sites) | Review one module (`src/lib/routing/`) |

**The centralized validation eliminates 23+ potential injection points** and replaces them with 1 well-tested security boundary.
