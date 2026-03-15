# Production Hardening Plan

**Date:** 2026-03-14
**Status:** Approved
**Scope:** Fix all Critical, High, and Medium issues before launch. Low items deferred.

---

## 1. Implementation Overview

Systematic hardening of security, observability, data integrity, and operational reliability across the existing codebase. No new features — pure hardening.

**Key challenges:**
- Inconsistent error tracking (Sentry used in 3/39 API routes)
- Missing RLS on 7 database tables
- Background job resilience (email job transaction safety)
- No CI quality gates on PRs

**Dependencies:** All changes are to existing systems. No new external services required.

---

## 2. Findings Registry

### CRITICAL (Must fix before launch)

| ID | Issue | Category | Impact |
|----|-------|----------|--------|
| C1 | **Stripe webhook silent failures** — `src/app/api/webhooks/stripe/route.ts` errors logged to `console.error` only, no Sentry capture | Observability | Payment failures go undetected |
| C2 | **App-level error.tsx missing Sentry** — `src/app/(app)/error.tsx:16` uses `console.error` only | Observability | Route-level errors invisible in monitoring |
| C3 | **RLS missing on 7 tables** — `briefs`, `brief_deliveries`, `shares`, `credit_transactions`, `automation_slots`, `user_brief_subscriptions`, `user_brief_clones` | Security | User data exposed if service key leaks |
| C4 | **Email job transaction safety** — `send-daily-user-emails.ts:123-163` updates profile + deliveries without transaction | Data Integrity | Partial failures cause inconsistent state |

### HIGH (Should fix before launch)

| ID | Issue | Category | Impact |
|----|-------|----------|--------|
| H1 | **34/39 API routes use `console.error`** instead of structured logger + Sentry | Observability | Cannot correlate errors to requests in production |
| H2 | **Missing burst rate limits** on `POST /api/briefs` (LLM title gen) and `POST /api/explore/[id]/ask` (LLM call) | Security | Rapid-fire abuse possible despite credit/tier limits |
| H3 | **No CI/CD quality gates** — no GitHub Actions, no pre-commit hooks | Operations | Bad code can merge to main before Vercel catches it |
| H4 | **No `not-found.tsx`** anywhere — 404s fall through to error boundary | UX | Poor user experience on invalid URLs |
| H5 | **Missing cache headers** on public API endpoints (`/api/explore/featured`, `/api/explore/curated`) | Performance | Every request hits DB unnecessarily |
| H6 | **Email job connection pool risk** — `Promise.all()` on all users without concurrency limit | Reliability | Could exhaust DB connections at 7 AM peak |
| H7 | **Missing database indexes** — `briefs(created_at)`, `brief_deliveries(status='completed')`, `credit_transactions(user_id, action_type, created_at)` | Performance | Queries slow as data grows |

### MEDIUM (Fix before launch)

| ID | Issue | Category | Impact |
|----|-------|----------|--------|
| M1 | **`unsafe-eval` in CSP** — `next.config.ts:53` includes `unsafe-eval` in script-src | Security | Weakened XSS protection; `unsafe-eval` may not be needed by PostHog/Clerk |
| M2 | **PATCH `/api/briefs/[id]` missing Zod validation** — accepts raw body without schema | Security | Invalid data could reach DB |
| M3 | **Error messages leak implementation details** — `explore/[id]/clone/route.ts:132` returns `error.message` | Security | DB schema exposed in error responses |
| M4 | **Inngest functions use `any` types** — 6 files with `{ step: any }` | Code Quality | No compile-time safety on job handlers |
| M5 | **Open Graph / Twitter meta tags missing** — `src/app/layout.tsx` | SEO | No preview cards when links shared |
| M6 | **Rate limit tier cache TTL too short** — `rate-limit.ts:171` at 1000ms | Performance | Redundant tier lookups every second |
| M7 | **GDPR cascading deletes untested** — Clerk `user.deleted` webhook only deletes `profiles` | Compliance | Potential data orphans in other tables |
| M8 | **Sentry `beforeSend` no production filtering** — expected errors (404, rate limits) consume quota | Cost | Sentry quota wasted on noise |

### LOW (Deferred — post-launch)

| ID | Issue | Category | Notes |
|----|-------|----------|-------|
| L1 | `NEXT_PUBLIC_ENABLE_PREVIEW` defaults to `true` in `.env.local.example` | Config | Change to `false` for production safety |
| L2 | `INTERNAL_API_SECRET` not documented in `.env.local.example` | Documentation | Add with instructions |
| L3 | 5 non-critical TODO comments in codebase | Code Quality | CSP nonces, conversation history, error toast, follower count, cadence schema |
| L4 | No bundle analyzer configured | Performance | Add `@next/bundle-analyzer` for size tracking |
| L5 | Health check only verifies env vars, not service connectivity | Operations | Enhance to ping DB/Redis |
| L6 | E2E tests in CI | Operations | Requires Supabase + Clerk test env in CI (complex setup) |
| L7 | Nonce-based CSP for `unsafe-inline` removal | Security | Next.js middleware approach; complex but eliminates inline script risk |

---

## 3. Architecture & Data Model

### Database Changes

**New migration: RLS policies (C3)**
```sql
-- Enable RLS + add policies for all 7 tables
-- Pattern: users can SELECT/INSERT/UPDATE/DELETE their own rows
-- Curated briefs (owner_user_id IS NULL) readable by all authenticated users
```

**New migration: Missing indexes (H7)**
```sql
CREATE INDEX idx_briefs_owner_created ON briefs(owner_user_id, created_at DESC);
CREATE INDEX idx_brief_deliveries_completed ON brief_deliveries(brief_id, run_date) WHERE status = 'completed';
CREATE INDEX idx_credit_transactions_user_action ON credit_transactions(user_id, action_type, created_at DESC);
```

**Modified migration: Cascading deletes (M7)**
```sql
-- Add ON DELETE CASCADE or explicit cleanup for user-owned data
-- Tables: briefs, user_brief_subscriptions, shares, credit_transactions, automation_slots
```

### API Changes

- No new endpoints
- Modified: 39 API routes (observability standardization)
- Modified: 2 API routes (cache headers)
- Modified: 1 API route (Zod validation for PATCH)

### Component Changes

- New: `src/app/not-found.tsx`, `src/app/(app)/not-found.tsx`
- Modified: `src/app/(app)/error.tsx` (add Sentry)
- Modified: `src/app/layout.tsx` (Open Graph metadata)
- Modified: `next.config.ts` (remove `unsafe-eval` from CSP)

---

## 4. Code Reuse Analysis

- **Existing logger:** `src/lib/logging/logger.ts` — already built, just needs adoption across routes
- **Existing rate-limit infra:** `src/lib/rate-limit.ts` — `BURST_LIMITS` pattern exists, add 2 entries
- **Existing Sentry helpers:** `src/lib/monitoring/sentry.ts` — `setSentryRequestContext()` exists, needs adoption
- **Existing `generateRequestId()`:** Already in use in 3 routes, extend to all

---

## 5. Workstream Breakdown

### Dependency Graph

```
[T1, T2, T3, T9] → T4 → [T5, T6, T7] → T8
```

- **T1-T3, T9**: Independent foundation tasks (parallel)
- **T4**: Observability standardization (largest task, benefits from T1-T3 being done)
- **T5-T7**: Independent polish tasks (parallel)
- **T8**: CI/CD pipeline (last — validates everything passes)

---

### T1: Database Hardening (RLS + Indexes)
**Covers:** C3, H7
**Complexity:** Medium
**Dependencies:** None
**Files:**
- `supabase/migrations/YYYYMMDD_rls_all_tables.sql` (new)
- `supabase/migrations/YYYYMMDD_add_missing_indexes.sql` (new)

**Scope:**
- Enable RLS on 7 tables with appropriate policies:
  - `briefs`: owner can CRUD own rows; all authenticated can SELECT curated (`owner_user_id IS NULL`)
  - `brief_deliveries`: accessible via brief ownership (join through `briefs`)
  - `shares`: creator can CRUD; public can SELECT by token
  - `credit_transactions`: user can SELECT own rows; service role for INSERT
  - `automation_slots`: user can CRUD own rows
  - `user_brief_subscriptions`: user can CRUD own rows
  - `user_brief_clones`: user can CRUD own rows
- Add 3 indexes for query patterns identified in repositories

**Verification:**
- Migration up/down tested locally with `supabase db reset`
- Verify queries still work via anon key (RLS enforced) and service role (bypasses RLS)
- No existing tests should break

---

### T2: Background Job Hardening
**Covers:** C4, H6, M4
**Complexity:** Medium
**Dependencies:** None
**Files:**
- `src/inngest/functions/send-daily-user-emails.ts` (modify)
- `src/inngest/functions/daily-cron.ts` (modify — fix `any` type)
- `src/inngest/functions/generate-digest.ts` (modify — fix `any` type)
- `src/inngest/functions/weekly-cron.ts` (modify — fix `any` type)
- `src/inngest/functions/credit-reset.ts` (modify — fix `any` type)
- `src/inngest/functions/curated-cron.ts` (modify — fix `any` type)

**Scope:**
- **Transaction safety (C4):** Wrap profile update + delivery updates in Supabase RPC transaction or use a saga pattern with compensating actions
- **Concurrency limiting (H6):** Replace `Promise.all()` with batched processing (chunks of 10 users) to prevent connection pool exhaustion
- **Type safety (M4):** Replace `{ step: any }` with proper Inngest `Step` type from `inngest` package in all 6 function files
- Add Sentry `captureException()` to job error handlers (currently `console.error` only)

**Verification:**
- Unit test: transaction rolls back if second update fails
- Manual test: email job with 20+ test users processes in batches
- `pnpm tsc --noEmit` passes (no `any` types remain in Inngest files)

---

### T3: Rate Limiting + Input Validation Gaps
**Covers:** H2, M2, M6
**Complexity:** Small
**Dependencies:** None
**Files:**
- `src/lib/rate-limit.ts` (modify — add burst entries, increase tier cache TTL)
- `src/app/api/briefs/route.ts` (modify — add burst rate limit to POST)
- `src/app/api/explore/[id]/ask/route.ts` (modify — add burst rate limit)
- `src/app/api/briefs/[id]/route.ts` (modify — add Zod schema to PATCH handler)

**Scope:**
- Add burst limits using existing `BURST_LIMITS` pattern:
  - `POST /api/briefs`: 3 creates/minute (matches `title_generation` pattern)
  - `POST /api/explore/[id]/ask`: 5 asks/minute (cheap insurance on top of credit system)
- Add `UpdateBriefSchema` Zod validation to PATCH handler (M2)
- Increase tier cache TTL from 1000ms to 60000ms (M6)

**Note:** Credit system + tier quotas already handle daily/monthly volume control. These burst limits prevent rapid-fire abuse only.

**Verification:**
- Test: rapid requests trigger 429 after burst threshold
- Test: PATCH with invalid body returns 400 with Zod error

---

### T4: Observability Standardization
**Covers:** C1, C2, H1, M8
**Complexity:** Large
**Dependencies:** Benefits from T1-T3 being done (fewer moving parts)
**Files:**
- All 39 API route files in `src/app/api/` (modify)
- `src/app/(app)/error.tsx` (modify — add Sentry capture)
- `src/app/api/webhooks/stripe/route.ts` (modify — critical: add Sentry to payment errors)
- `sentry.server.config.ts` (modify — add `beforeSend` production filter)
- `src/app/actions/digest-actions.ts` (verify — may already be good)

**Scope:**
- **Standardize all 39 routes** with consistent pattern:
  ```typescript
  const requestId = generateRequestId();
  const logger = createLogger("route-name", { requestId });
  setSentryRequestContext(requestId, request);
  // ... in catch block:
  logger.error("Description", { error });
  captureException(error);
  ```
- **Fix Stripe webhook (C1):** Add `captureException()` to all error paths in `handleCheckoutCompleted`, `handleSubscriptionUpdated`, `handleSubscriptionDeleted`. This is the highest-priority single fix — payment failures currently go undetected.
- **Fix app error boundary (C2):** Add `captureException(error)` in `src/app/(app)/error.tsx`
- **Sentry filtering (M8):** Add `beforeSend` filter to drop expected errors:
  ```typescript
  beforeSend(event) {
    // Don't send 404s or rate limit errors to Sentry
    if (event.tags?.status === 404 || event.tags?.status === 429) return null;
    return event;
  }
  ```

**Verification:**
- Trigger error in each category (payment, route, API), verify it appears in Sentry dashboard with request ID
- Verify 404s and 429s do NOT appear in Sentry
- `grep -r "console.error" src/app/api/` returns 0 results

---

### T5: Missing Pages & SEO
**Covers:** H4, M5
**Complexity:** Small
**Dependencies:** None (but logically after T4)
**Files:**
- `src/app/not-found.tsx` (new — global 404)
- `src/app/(app)/not-found.tsx` (new — app-scoped 404 with navigation)
- `src/app/layout.tsx` (modify — add Open Graph + Twitter metadata)

**Scope:**
- **404 pages (H4):** Create user-friendly not-found pages with "Back to Briefs" link and SignalBrief branding
- **Open Graph (M5):** Add to root layout metadata:
  ```typescript
  openGraph: {
    title: "SignalBrief",
    description: "Clarity on what matters. Before the chase.",
    type: "website",
    // og:image if we have one
  },
  twitter: {
    card: "summary",
    title: "SignalBrief",
    description: "Clarity on what matters. Before the chase.",
  }
  ```

**Verification:**
- Visit `/nonexistent-path` — renders 404 page, not error boundary
- Share app URL on Slack/Twitter — preview card shows title + description

---

### T6: API Response Hardening
**Covers:** H5, M3
**Complexity:** Small
**Dependencies:** None (but logically after T4)
**Files:**
- `src/app/api/explore/featured/route.ts` (modify — add Cache-Control)
- `src/app/api/explore/curated/route.ts` (modify — add Cache-Control)
- `src/app/api/explore/[id]/route.ts` (modify — add Cache-Control for public detail)
- `src/app/api/explore/[id]/clone/route.ts` (modify — sanitize error.message)

**Scope:**
- **Cache headers (H5):** Add `Cache-Control: public, s-maxage=3600, stale-while-revalidate=600` to public explore endpoints. These serve curated content that changes at most daily.
- **Error sanitization (M3):** Replace `error: error.message` with generic `error: "An unexpected error occurred"` in client responses. Log the real error server-side via structured logger.

**Verification:**
- `curl -I /api/explore/featured` shows Cache-Control header
- Trigger DB error in clone endpoint — response shows generic message, not SQL details

---

### T7: GDPR Cascading Deletes
**Covers:** M7
**Complexity:** Small
**Dependencies:** T1 (RLS migration should be done first)
**Files:**
- `src/app/api/webhooks/clerk/route.ts` (modify — expand `user.deleted` handler)
- Possibly: `supabase/migrations/YYYYMMDD_cascade_user_deletes.sql` (new — if using DB-level cascades)

**Scope:**
- **Option A (preferred):** Add `ON DELETE CASCADE` foreign keys from user-owned tables to a user identifier, so deleting the profile cascades automatically
- **Option B:** Expand the Clerk webhook `user.deleted` handler to explicitly delete from all user tables:
  - `briefs` (where `owner_user_id = userId`)
  - `user_brief_subscriptions` (where `user_id = userId`)
  - `shares` (where `created_by = userId`)
  - `credit_transactions` (where `user_id = userId`)
  - `automation_slots` (where `user_id = userId`)
  - `user_brief_clones` (where `user_id = userId`)
- Add structured logging for deletion audit trail

**Verification:**
- Create test user → create brief + subscription + share → delete user via Clerk → verify all tables clean
- Check no orphaned rows remain

---

### T8: CI/CD Pipeline
**Covers:** H3
**Complexity:** Small
**Dependencies:** All other tasks (validates everything passes)
**Files:**
- `.github/workflows/ci.yml` (new)
- `.husky/pre-commit` (new)
- `package.json` (modify — add `lint-staged` config + husky prepare script)

**Scope:**

**GitHub Actions CI workflow (`.github/workflows/ci.yml`):**
- Trigger: On pull request to `main`
- Steps: checkout → setup Node 22 → pnpm install (cached) → `pnpm tsc --noEmit` → `pnpm lint` → `pnpm test`
- Cache pnpm store for speed

**Pre-commit hooks:**
- Install husky: `pnpm add -D husky lint-staged`
- `.husky/pre-commit`: runs `npx lint-staged`
- `lint-staged` config in `package.json`:
  ```json
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,md,yml}": ["prettier --write"]
  }
  ```

**Deferred:** E2E tests in CI (L6 — requires Supabase + Clerk test env)

**Verification:**
- Open test PR → GitHub Actions runs and passes
- Commit unlinted file locally → pre-commit hook blocks it

---

### T9: CSP Hardening
**Covers:** M1
**Complexity:** Small
**Dependencies:** None
**Files:**
- `next.config.ts` (modify — remove `unsafe-eval` from script-src)

**Scope:**
- Remove `'unsafe-eval'` from the `script-src` CSP directive
- Test that PostHog, Clerk, and Sentry still function correctly without it
- If any library breaks, add a specific CSP directive for that library instead of blanket `unsafe-eval`
- `unsafe-inline` stays for now (Next.js hydration requirement; nonce-based approach deferred to L7)

**Verification:**
- App loads without CSP violation errors in browser console
- PostHog events still fire
- Clerk sign-in/sign-up still works
- Sentry error capture still works

---

## 6. Testing Strategy

### Unit & Integration Tests

| Task | Tests Needed |
|------|-------------|
| T1 (RLS) | Verify queries work with anon key after RLS enabled; test curated brief visibility |
| T2 (Jobs) | Unit test transaction rollback; test batch processing with mock users |
| T3 (Rate limit) | Test burst limit triggers 429; test Zod validation rejects bad input |
| T4 (Observability) | Verify Sentry captures in test mode; verify request ID propagation |
| T7 (GDPR) | Integration test: create user data → delete → verify cleanup |

### E2E Tests

No new E2E tests in this plan. Existing E2E tests should continue to pass (regression check only).

---

## 7. Migration & Rollout Plan

### Deployment Sequence

1. **Database migrations first** (T1, T7): Deploy RLS + indexes + cascades
2. **Application code** (T2, T3, T4, T5, T6, T9): Deploy all code changes together
3. **CI/CD last** (T8): Add after all code changes are merged

### Rollback Strategy

- **RLS (T1):** Migration down script disables RLS on each table
- **Indexes (T1):** Drop index statements in down migration
- **Code changes (T2-T9):** Git revert — no schema dependencies
- **CI/CD (T8):** Delete workflow file + uninstall husky

### Zero-Downtime Considerations

- RLS policies are additive — existing queries through service role client are unaffected
- Indexes are created concurrently (`CREATE INDEX CONCURRENTLY`) to avoid table locks
- No breaking API changes

---

## 8. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| RLS breaks existing queries using anon key | Medium | High | Test all repository methods with both client types before deploying |
| T4 touches 39 files — merge conflicts | Medium | Low | Mechanical change (pattern replacement); merge in one PR |
| Removing `unsafe-eval` breaks 3rd-party SDK | Low | Medium | Test in staging first; easy to revert |
| Pre-commit hooks slow down developer workflow | Low | Low | `lint-staged` only checks changed files; fast |
| Email job concurrency change affects delivery timing | Low | Medium | Monitor delivery latency for first week |

---

## 9. Verification Checklist

### Security
- [ ] RLS policies on all 7 tables (C3)
- [ ] Burst rate limits on `POST /api/briefs` and `POST /api/explore/[id]/ask` (H2)
- [ ] Zod validation on PATCH `/api/briefs/[id]` (M2)
- [ ] Error messages sanitized — no DB details to client (M3)
- [ ] GDPR cascading deletes verified end-to-end (M7)
- [ ] `unsafe-eval` removed from CSP (M1)

### Observability
- [ ] All 39 API routes use structured logger (H1)
- [ ] Sentry captures in all error paths, especially Stripe webhook (C1)
- [ ] App error boundary captures to Sentry (C2)
- [ ] Request IDs propagated in all routes (H1)
- [ ] Sentry filters 404/429 in `beforeSend` (M8)

### Reliability
- [ ] Email job uses transactions for multi-table updates (C4)
- [ ] Email job limits concurrency to 10 parallel users (H6)
- [ ] Cache-Control headers on public API endpoints (H5)
- [ ] Inngest functions properly typed — no `any` (M4)
- [ ] Tier cache TTL increased to 60s (M6)

### UX & SEO
- [ ] 404 pages render on invalid URLs (H4)
- [ ] Open Graph + Twitter meta tags present (M5)

### Operations
- [ ] GitHub Actions CI runs on PRs: type-check + lint + test (H3)
- [ ] Pre-commit hooks enforce lint + format (H3)
- [ ] `pnpm build` succeeds with all changes
- [ ] `pnpm tsc --noEmit` passes
- [ ] All existing tests still pass

### Deferred Items (Low — post-launch)
- [ ] L1: Change `.env.local.example` preview default to `false`
- [ ] L2: Document `INTERNAL_API_SECRET` in `.env.local.example`
- [ ] L3: Address 5 non-critical TODO comments
- [ ] L4: Add `@next/bundle-analyzer`
- [ ] L5: Enhance health check to ping DB/Redis
- [ ] L6: E2E tests in CI (requires test env setup)
- [ ] L7: Nonce-based CSP to eliminate `unsafe-inline`
