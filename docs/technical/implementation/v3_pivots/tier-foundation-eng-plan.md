# Engineering Plan: Tier Foundation (v3 Pivot — Phase 0)

> **Phase 0 of the v3 workflow pivot — engineering-only foundation.** No UX surface; pure infrastructure to lock the tier architecture in code before downstream redesign phases run.

**Master plan:** [`docs/design/ux/v3-workflow-pivot/00-master-design-plan.md`](../../../design/ux/v3-workflow-pivot/00-master-design-plan.md)
**Strategic doc:** [`docs/design/ux/app-positioning-v3-workflow-pivot.md`](../../../design/ux/app-positioning-v3-workflow-pivot.md)
**Status:** Draft — pending review
**Date:** 2026-04-30

---

## 1. Implementation Overview

**Summary:** Lock the v3 tier architecture in code by (a) rewriting `TIER_LIMITS` and `CREDIT_COSTS` constants, (b) deleting the daily-cron path, (c) migrating the `slot_type` and related CHECK constraints to remove the `'daily'` value, and (d) adding a per-tier daily rate-limit window for AI title generation. No user-facing UI changes; visual UI breakage is accepted tech debt for Phase 1.

**Key technical challenges:**

- Removing fields from `TierLimits` interface causes ~25 TypeScript compile errors at call sites — must patch minimally without doing full Phase-1 UI redesign.
- The daily-cron path has a symbiotic `send-daily-user-emails` cron that must also be unregistered (rename/restructure deferred to Phase 4).
- `slot_type` is implemented as a CHECK constraint on three tables, not a true Postgres enum — migration touches all three.

**Dependencies on existing systems:**

- Upstash rate-limit infrastructure (`src/lib/rate-limit.ts`, `src/lib/rate-limit-config.ts`) — extending with one new tier config.
- Inngest function registration (`src/app/api/inngest/route.ts`) — removing two crons.
- Supabase migration tooling — one new migration touching three tables.
- Profile / credit reservation RPCs — verified cost-parameter-driven, no SQL changes needed.

**New capabilities required:** None. All work is removal, simplification, or extension of existing patterns.

---

## 2. Architecture & Data Model

### Database Changes

#### Migration: drop daily-cadence schema artifacts

Single migration file: `supabase/migrations/<timestamp>_drop_daily_cadence_schema.sql`

```sql
-- 1. profiles: drop daily_slots column
ALTER TABLE profiles DROP COLUMN IF EXISTS daily_slots;

-- 2. automation_slots: replace CHECK to remove 'daily'
ALTER TABLE automation_slots
  DROP CONSTRAINT IF EXISTS automation_slots_slot_type_check;
ALTER TABLE automation_slots
  ADD CONSTRAINT automation_slots_slot_type_check
  CHECK (slot_type IN ('weekly'));
COMMENT ON COLUMN automation_slots.slot_type IS 'Weekly automation cadence (v3: weekly-only)';

-- 3. curated_trackers: replace CHECK on generation_cadence to remove 'daily'
ALTER TABLE curated_trackers
  DROP CONSTRAINT IF EXISTS curated_trackers_generation_cadence_check;
ALTER TABLE curated_trackers
  ADD CONSTRAINT curated_trackers_generation_cadence_check
  CHECK (generation_cadence IN ('weekly'));

-- 4. (Optional cleanup) drop the legacy index that filtered by slot_type
DROP INDEX IF EXISTS idx_automation_slots_active;
CREATE INDEX IF NOT EXISTS idx_automation_slots_active
  ON automation_slots(is_active) WHERE is_active = true;
```

**Rollback strategy:** DB will be wiped before next launch; rollback is "re-run prior migrations." No production data preservation requirement (greenfield, no users — confirmed in master plan §5).

**Performance impact:** Negligible. Dropping a CHECK constraint and re-adding a narrower one is metadata-only. Index recreation is on a small table.

### API Changes

**No new endpoints. No request/response schema changes.** Internal contract: rate-limit middleware applied at `POST /api/briefs` (where title generation happens).

### Repository & Actor Pattern Compliance

- **Repository pattern:** No new repositories. Profile repository (`src/lib/db/repositories/profile-repository.ts`) needs a one-line update if it surfaces `daily_slots` in its return type — verify during Task T1.
- **Actor pattern:** Title-gen rate limit uses existing `Actor` context via `checkRateLimit(actor, 'title_generation', TITLE_GENERATION_RATE_LIMITS)`. Same pattern as existing `share`, `digest`, `ai_assist` resources.
- **Provider abstraction:** Upstash already abstracted behind `getRedisClient()` with in-memory fallback for dev. No changes required.

### Constant Rewrite Spec (`src/lib/tier/limits.ts`)

```typescript
export interface TierLimits {
  weekly_slots: number;
  credits_monthly: number;
  lifetime_credits: number; // NEW: replaces "free 40 lifetime" hack
  history_days: number;
  email_delivery: boolean;
  priority_queue: boolean;
}

export const TIER_LIMITS: Record<SubscriptionTier, TierLimits> = {
  free: {
    weekly_slots: 0,
    credits_monthly: 0,
    lifetime_credits: 40,
    history_days: 14,
    email_delivery: false,
    priority_queue: false,
  },
  starter: {
    weekly_slots: 2,
    credits_monthly: 300,
    lifetime_credits: 0,
    history_days: 90,
    email_delivery: true,
    priority_queue: false,
  },
  pro: {
    weekly_slots: 10,
    credits_monthly: 1500,
    lifetime_credits: 0,
    history_days: 365,
    email_delivery: true,
    priority_queue: true,
  },
  business: {
    weekly_slots: 30,
    credits_monthly: 5000,
    lifetime_credits: 0,
    history_days: 730,
    email_delivery: true,
    priority_queue: true,
  },
};

export const CREDIT_COSTS = {
  ask: 1,
  manual_refresh: 8,
  ask_live_web: 10, // web search is the expensive path
} as const;

// Helpers DROPPED:  trackers_max, daily_slots, canCreateTracker, getRemainingSlots().daily,
//                   canAssignSlot('daily', …) branch, getRecommendedUpgradeTier('trackers'|'daily_slots') cases
// Helpers UPDATED:  canAssignSlot becomes canAssignWeeklySlot (only weekly path remains)
//                   getRemainingSlots returns { weekly: { remaining, max } } only
```

### Rate-Limit Config Extension (`src/lib/rate-limit-config.ts`)

Add:

```typescript
export const TITLE_GENERATION_RATE_LIMITS: Record<string, RateLimitTier> = {
  anonymous: { daily: 0 }, // not allowed
  free: { daily: 20 },
  starter: { daily: 100 },
  pro: { daily: 100 },
  business: { daily: 100 },
};
```

`title_generation` is already in `BURST_LIMITS` (3/min) and `REQUIRES_REDIS`. No changes there.

### Files Touched (Summary)

**Created (1):**

- `supabase/migrations/<timestamp>_drop_daily_cadence_schema.sql`

**Deleted (4):**

- `src/inngest/functions/daily-cron.ts`
- `src/inngest/functions/__tests__/daily-cron.test.ts`
- (file rename of `send-daily-user-emails.ts` → deferred to Phase 4)
- `supabase/migrations/20260216000000_create_schema_for_clerk.sql.disabled` is already disabled — leave as-is

**Modified — eng (5):**

- `src/lib/tier/limits.ts` (constant + helper rewrite)
- `src/lib/tier/types.ts` (drop `daily_slots` from `UserProfile`, `ProfileWithUsage`; tighten `AutomationSlot.slot_type` to `'weekly'`)
- `src/lib/rate-limit-config.ts` (add `TITLE_GENERATION_RATE_LIMITS`)
- `src/app/api/inngest/route.ts` (remove `dailyCron` + `sendDailyUserEmails` registrations)
- `src/app/api/briefs/route.ts` (wire title-gen daily rate limit)

**Modified — minimum-viable patches to keep TS green (~10):**

- `src/app/(app)/settings/page.tsx`, `src/components/settings/SettingsContent.tsx` — read `daily_slots` → constant `0`
- `src/app/(app)/brief/create/page.tsx`, `src/app/(app)/brief/[id]/edit/page.tsx` — drop `dailySlotsMax` prop, `trackers_max` cap check (replace with permissive `true`)
- `src/app/(app)/briefs/BriefsContent.tsx`, `src/app/(app)/briefs/types.ts` — `daily_slots_used` → constant `0`
- `src/app/api/briefs/status/route.ts` — drop `daily_automation_slots` field from response, `daily_slots_used` → `0`
- `src/app/api/briefs/route.ts:280`, `src/app/api/briefs/[id]/route.ts:280` — `cadence === "daily"` → always `"weekly_slots"`
- `src/app/api/briefs/[id]/schedule/route.ts:171,174` — drop daily branch
- `src/app/api/webhooks/stripe/route.ts:190,291,350` — remove `daily_slots` field from profile updates (DB column will be gone)
- `src/components/brief-config/SlotAssignmentDialog.tsx` — drop daily branch (component itself stays for Phase 1 redesign)
- `src/components/watch/CadencePicker.tsx` — flag with `// TODO Phase 1` and short-circuit to weekly-only

**Modified — docs (1):**

- `CLAUDE.md` (Subscription Tiers section: re-sync to v3 locked numbers)

**Modified — tests (impact in §6).**

---

## 3. Code Reuse Analysis

| Existing surface                                                           | Reuse strategy                                                                                                       |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `checkRateLimit(actor, resource, limitsConfig)` in `src/lib/rate-limit.ts` | Reuse as-is. Title-gen daily limit follows the same pattern as `SHARE_RATE_LIMITS` etc.                              |
| `BURST_LIMITS.title_generation`                                            | Already exists (3/min). No change.                                                                                   |
| `REQUIRES_REDIS.has('title_generation')`                                   | Already set. Fail-closed in production confirmed.                                                                    |
| `Actor` type from `src/lib/auth/get-user.ts`                               | Reuse — title-gen flow already has actor context at the API route.                                                   |
| `atomic_deduct_credits_for_digest` SQL fn                                  | Reuse — cost is a parameter (`p_credits_required`); credit-cost values flow through application-side `CREDIT_COSTS`. |
| `credit_transactions.action_type` CHECK                                    | Reuse — `'ask_live_web'` is a label, no cost encoded; constraint stays.                                              |
| Migration tooling (`supabase migration new`)                               | Reuse — one migration file with 4 statements.                                                                        |

**What's net-new:** The single new construct is `TITLE_GENERATION_RATE_LIMITS` config (~10 lines). Everything else is removal, value updates, or call-site adjustments.

---

## 4. Database Performance Assessment

- **New queries:** None.
- **Modified queries:** `automation_slots` queries that filtered by `slot_type = 'daily'` (now in deleted code paths) or `'weekly'` (unchanged). The narrowed CHECK constraint is metadata; no query plan change.
- **Index changes:** Recreate `idx_automation_slots_active` without the `slot_type` predicate (since only one slot type remains, the predicate adds no selectivity). Single small table; recreation is instant.
- **N+1 risk:** None.
- **Cost estimate:** **Low.** Migration is metadata-only; rate-limit add is one Upstash key per user per day.

---

## 5. Workstream Breakdown

Tasks are sized small/medium per the shared reference. Sequencing matches the master plan:
**T1 (constants) → [T2 (cron deletion), T3 (DB migration), T6 (tests for T1)] → T4 (rate limiter) → T5 (TS-green patches) → T7 (CLAUDE.md sync).**

Parallelism: T2/T3/T6 run after T1, can run together. T4 is independent of T2/T3 but depends on T1 (uses the new tier names). T5 collects all TS errors triggered by T1 — must run after T1 lands. T7 is a doc-only tail task.

---

**Task ID:** T1
**Title:** Rewrite tier limits constants and helpers in `src/lib/tier/limits.ts` and types
**Description:** Apply the spec in §2: drop `trackers_max`, `daily_slots`, `canCreateTracker`, `daily` branches; add `lifetime_credits`; update `CREDIT_COSTS.ask_live_web` 10→4; update `getRemainingSlots` to return `{ weekly }` only; rename `canAssignSlot`'s daily/weekly switch to a weekly-only `canAssignWeeklySlot` (or simplify the existing helper). Update `src/lib/tier/types.ts`: `UserProfile` drops `daily_slots`, `ProfileWithUsage` drops `daily_slots_used`, `AutomationSlot.slot_type` narrows to `'weekly'`.
**Dependencies:** None
**Estimated Complexity:** Small
**Files:**

- `src/lib/tier/limits.ts` (modify)
- `src/lib/tier/types.ts` (modify)
  **Verification:** `pnpm tsc --noEmit` shows the expected ~25 call-site errors (T5 will fix); `src/lib/tier/__tests__/limits.test.ts` updated and passing (T6 covers).

---

**Task ID:** T2
**Title:** Delete daily-cron and unregister daily email cron
**Description:** Hard delete `src/inngest/functions/daily-cron.ts` + its test file. In `src/app/api/inngest/route.ts`, remove the `dailyCron` import and registration. **Also remove the `sendDailyUserEmails` import and registration** in the same step — its cron is symbiotic with daily-cron, and the file rename/restructure is deferred to Phase 4. Leave the `send-daily-user-emails.ts` file in place (it just won't run); Phase 4 will rename + rewrite. Verify `weeklyCron` is the only scheduled brief generator via grep.
**Dependencies:** Requires T1 (avoids ordering churn — T1 might rename slot_type narrowing that the cron-test fixture references; combining keeps one CI break window).
**Estimated Complexity:** Small
**Files:**

- `src/inngest/functions/daily-cron.ts` (delete)
- `src/inngest/functions/__tests__/daily-cron.test.ts` (delete)
- `src/app/api/inngest/route.ts` (modify)
  **Verification:** `find src/inngest/functions -name 'daily-cron*'` returns nothing; `pnpm tsc --noEmit` passes for `src/app/api/inngest/route.ts`; Inngest dev server boot logs show only `weeklyCron`, `curatedCron`, `creditReset`, `helloWorld`, `generateBrief`.

---

**Task ID:** T3
**Title:** Add migration to drop daily-cadence schema artifacts
**Description:** Create `supabase/migrations/<timestamp>_drop_daily_cadence_schema.sql` per the spec in §2: drop `profiles.daily_slots`, narrow `automation_slots.slot_type` CHECK to `'weekly'` only, narrow `curated_trackers.generation_cadence` CHECK to `'weekly'` only, recreate `idx_automation_slots_active` without slot-type predicate. Verify locally via `supabase db reset` (greenfield-friendly).
**Dependencies:** Requires T1 (TS types must already be narrowed so DB types stay consistent).
**Estimated Complexity:** Small
**Files:**

- `supabase/migrations/<timestamp>_drop_daily_cadence_schema.sql` (create)
- `src/lib/db/types.ts` (regenerate via `pnpm supabase gen types typescript --local`; verify `automation_slots.Row.slot_type` is `'weekly'` literal, no `daily_slots` on `profiles.Row`)
  **Verification:** `supabase db reset` succeeds; `pnpm tsc --noEmit` shows generated types are narrow; manual SQL `INSERT INTO automation_slots(slot_type) VALUES ('daily')` rejected by CHECK.

---

**Task ID:** T4
**Title:** Wire title-generation daily rate limit (Upstash)
**Description:** Add `TITLE_GENERATION_RATE_LIMITS` to `src/lib/rate-limit-config.ts` (anonymous 0 / free 20 / starter+ 100 daily). In `src/app/api/briefs/route.ts`, before invoking `ai.generateTitle(...)`, call `checkRateLimit(actor, 'title_generation', TITLE_GENERATION_RATE_LIMITS)`. If `exceeded`, return 429 with `RATE_LIMITED` ApiError. Anonymous users (actorType === 'anon') already short-circuited by `daily: 0` (returns exceeded). The existing `checkBurstLimit('title_generation')` call (3/min) stays in place — keep both layers.
**Dependencies:** Requires T1 (uses tier names) and T3 (only after types are clean).
**Estimated Complexity:** Small
**Files:**

- `src/lib/rate-limit-config.ts` (modify — add config + export)
- `src/app/api/briefs/route.ts` (modify — wire daily check)
  **Verification:** Unit test in `src/lib/__tests__/rate-limit.test.ts` covering free=20, starter=100, anon=0; integration test (T6) hits the API endpoint 21 times as a free user, asserts 21st returns 429.

---

**Task ID:** T5
**Title:** Apply minimum-viable TS-green patches to call sites
**Description:** Patch the ~10 files listed in §2's "minimum-viable patches" subsection. **Goal:** make `pnpm tsc --noEmit` and `pnpm lint` pass. **Anti-goal:** don't redesign UI, don't rename components, don't rewrite tests beyond what compilation forces. Drop `daily_slots` reads → literal `0`; drop `trackers_max` reads → drop the cap check entirely (now unlimited); drop `cadence === 'daily'` branches → always take the weekly path; drop `daily_automation_slots` from API responses (keep response shape compatible — see if frontend reads it; if yes, omit cleanly). Add `// TODO Phase 1: redesign per UX plan` comments at the top of `SlotAssignmentDialog.tsx`, `CadencePicker.tsx`, `OverviewStats.tsx`, `WatchesHeader.tsx`.
**Dependencies:** Requires T1, T3 (types must be final before cleanup).
**Estimated Complexity:** Medium
**Files (~10):** Listed in §2.
**Verification:** `pnpm tsc --noEmit` clean; `pnpm lint` clean; `pnpm build` succeeds; Playwright smoke (`pnpm test:e2e:smoke` if it exists, otherwise local manual `pnpm dev` + load `/briefs`) doesn't error in console (visual breakage is accepted).

---

**Task ID:** T6
**Title:** Update unit/integration tests broken by T1–T5
**Description:** Audit test files that reference removed fields. Categorize:

- **Delete entirely (3 files expected):** `src/inngest/functions/__tests__/daily-cron.test.ts` (handled by T2); any stripe-webhook test cases that exclusively assert `daily_slots`-related branches; any `OverviewStats` test cases that assert daily-slot rendering (the component will be rewritten in Phase 1; tests for it should be marked `.skip` with a `// TODO Phase 1` comment, not deleted, since the component still mounts).
- **Update (≥10 files):** `src/lib/tier/__tests__/limits.test.ts`, `src/app/api/webhooks/stripe/__tests__/route.test.ts` (drop `daily_slots: N` from mock factories — there are ~9 occurrences), `src/app/api/briefs/status/__tests__/route.test.ts` (`daily_slots_used: 0` already; just confirm it stays a literal), `src/components/brief-config/__tests__/OverviewStats.test.tsx` (`daily_slots_used` → drop), `src/lib/__tests__/rate-limit.test.ts` (add title-gen cases per T4).
- **Pruning rule:** if a test only asserted CSS classes or "renders without crashing" for a daily-slot UI affordance, delete it (per shared reference).

Use the shared factories in `src/test-utils/` to update mock domain objects (`makeProfile`, `makeSlot` if they exist) so changes propagate.
**Dependencies:** Requires T1, T3, T4, T5.
**Estimated Complexity:** Medium
**Files:** ≥10 test files (audited list emerges during execution).
**Verification:** `pnpm test` green; coverage ≥80% on `src/lib/tier/limits.ts` and `src/lib/rate-limit*.ts`; no `daily_slots` / `trackers_max` references survive in non-skipped tests.

---

**Task ID:** T7
**Title:** Sync CLAUDE.md "Subscription Tiers & Email Delivery" section to v3 locked numbers
**Description:** Update the section to reflect the locked tier table (slots, credits, email delivery, exports, history). Drop any mention of daily cadence. Add a one-line pointer to `docs/design/ux/v3-workflow-pivot/00-master-design-plan.md` for the redesign progress. Keep the nomenclature note (Brief / Signal) intact.
**Dependencies:** Requires T1 (so the doc reflects shipped code, not aspirational).
**Estimated Complexity:** Small
**Files:**

- `CLAUDE.md` (modify)
  **Verification:** Section renders correctly in markdown preview; numbers match `src/lib/tier/limits.ts`; old daily-cron / Pro-daily-bundle copy is gone.

---

### Dependency Graph

```
T1 → [T2, T3, T6 partial] → T4 → T5 → T6 final → T7
```

T2 and T3 run after T1 in parallel. T6 has two passes: scaffold immediately after T1 to scope the test impact, finalize after T5. T4 is small enough to bundle with T5 in execution if desired.

---

## 6. Testing Strategy

### Unit & Integration Tests (Jest)

- **Coverage target:** >80% on `src/lib/tier/limits.ts` (rewritten) and `src/lib/rate-limit-config.ts` (extended).
- **Unit tests for T1 (`limits.test.ts`):**
  - `TIER_LIMITS` matches the v3 locked table exactly.
  - `CREDIT_COSTS` matches `{ ask: 1, manual_refresh: 8, ask_live_web: 10 }`.
  - `canAssignWeeklySlot` returns expected results at boundary cases.
  - `getRecommendedUpgradeTier` works for `'weekly_slots' | 'credits'` cases.
  - Negative tests: assert removed helpers are not in the export surface (`expect(canCreateTracker).toBeUndefined()` style — TS guards this anyway, but a runtime check protects against accidental re-introduction).
- **Unit tests for T4 (rate-limit):**
  - Free actor hits 21 attempts in 24h → 21st rejected.
  - Pro actor hits 101 attempts in 24h → 101st rejected.
  - Anonymous actor → first attempt rejected (daily=0).
  - Redis unavailable + production env → fail-closed (rejected).
  - Redis unavailable + dev env → falls back to in-memory (allowed up to limit).
- **Integration test (`src/integration/title-gen-rate-limit.test.ts` — new):**
  - Wire `POST /api/briefs` with mocked Clerk + real in-memory rate-limit. Hit endpoint 21 times as free user; assert 429 on 21st with `RATE_LIMITED` code.
  - Mock only external boundaries (Clerk, OpenAI title-gen, Supabase profile read). Use shared factories.

### E2E Tests (Playwright)

**No new E2E tests in Phase 0.** Rationale: Phase 0 has no user-visible behavior change. The title-gen rate limit is a backend gate that fires only after 20+ rapid creates in a day — not a happy-path user journey. Phase 1 (which surfaces tier limits to the user via UI) will add E2E coverage for tier enforcement.

If T5's TS-green patches accidentally break an existing E2E test (e.g., a test that asserts the count "0 daily / 2 weekly" in the watches header), update via `/write-e2e` skill conventions (data-testid + `waitForComponentLoad`) — but the assertion change is typically just dropping the daily count.

### Test Data

- No new fixtures required.
- Shared factories in `src/test-utils/` (`makeProfile`, `makeSlot`) need updating in T6 to drop the `daily_slots` field — single line edit per factory.

---

## 7. Migration & Rollout Plan

### Database Migrations

- **Order:** Single migration file (T3). Internal statement order: drop column, replace CHECKs, recreate index. Each statement is independent.
- **Rollback:** Greenfield + `supabase db reset` is the rollback. No production rows to preserve.
- **Zero-downtime:** Not applicable (no users).

### Feature Flags

**None.** The pivot is a clean replacement, not a phased exposure. The rate-limit addition is enforced immediately for all tiers.

### Breaking Changes

- **API:** `GET /api/briefs/status` response loses `tier_limits.daily_automation_slots` and `daily_slots_used` fields. Frontend reads these in T5 and is patched to zero/omit; no external API consumers.
- **Schema:** `profiles.daily_slots` column removed; `slot_type='daily'` no longer accepted. Greenfield ⇒ no impact.
- **Internal types:** `TierLimits` interface narrowed; `UserProfile` narrowed; `AutomationSlot.slot_type` narrowed. T5 patches all callers.

### Deployment Steps

1. Apply DB migration (T3) — production env wipes confirmed greenfield.
2. Deploy app (T1, T2, T4, T5 bundled — same deploy).
3. Smoke test: load `/briefs`, verify no console errors; create a brief config to exercise title-gen + new rate limit; verify Inngest dashboard shows daily-cron and send-daily-user-emails as gone.
4. Update CLAUDE.md (T7) — typically the same PR.

### Rollback Plan

- App rollback: revert to prior deploy. `daily_slots` column will be missing → app will crash. So rollback requires also re-running the previous DB migrations. **Practical rule:** treat this deploy as one-way. Confirm staging-equivalent passes before production deploy.

---

## 8. Risk Assessment

### Technical Risks

| Risk                                                                                | Likelihood | Severity | Mitigation                                                                                                                                                                            |
| ----------------------------------------------------------------------------------- | ---------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TS errors after T1 cascade beyond the audited ~25 sites                             | Medium     | Low      | T5 runs `pnpm tsc --noEmit` iteratively; the master plan §1 grep already enumerated touch-points. Budget +2h for stragglers.                                                          |
| Inngest registration breakage (typo in route.ts) takes down all crons               | Low        | High     | Verify Inngest dev server boot logs after T2; integration smoke confirms `weeklyCron` runs.                                                                                           |
| Supabase migration breaks in CI due to pgx parser bug (memory note)                 | Low        | Medium   | Migration uses simple ALTER TABLE statements (no PL/pgSQL); the pgx bug only affects PL/pgSQL functions. Safe.                                                                        |
| Title-gen rate limit too aggressive for power user (20/day Free)                    | Low        | Low      | Strategic doc §4.7 sized this for 10× normal create rate. If launch data shows abuse-vs-legitimate-mix issues, tune via `TITLE_GENERATION_RATE_LIMITS` constant — single-line change. |
| Hidden call site references `daily_slots` outside `src/` (e.g., scripts, docs, MDX) | Medium     | Low      | Final grep across the entire repo before merge: `rg -n 'daily_slots\|trackers_max'`. Doc-only references are safe to ignore (or queue for Phase 4 doc cleanup).                       |
| `send-daily-user-emails.ts` still mounted in code but unregistered drifts further   | Low        | Low      | Add a banner comment at top of the file: `// DEFERRED: unregistered in Phase 0; rename + rewrite in Phase 4 (master plan E1).`                                                        |

### Security Considerations

- **Rate limiting:** New title-gen daily limit reduces abuse surface (per strategic doc §4.7). Fail-closed in production preserves the bound under Upstash outage.
- **No new attack surfaces:** Removal of `trackers_max` enforcement does not introduce new ones; the credit system remains the bound on COGS-impacting actions (manual brief regen at 8cr).
- **No user-input changes:** Existing Zod validation on `POST /api/briefs` body unchanged.

### Logic Gaps to Watch

- The credit reservation system already uses cost-as-parameter — verified `atomic_deduct_credits_for_digest` and `reserve_credits` take credits as input. Cost change is application-side. **One thing to double-check during T1:** any place in `src/app/actions/intelligence-assist-actions.ts` that hardcodes `10` for live-web cost (it should reference `CREDIT_COSTS.ask_live_web`). Grep shows it imports `CREDIT_COSTS` and reads `[creditAction]` — safe.

---

## 9. Verification Checklist

**Code Quality**

- [ ] `pnpm tsc --noEmit` passes after T1+T5
- [ ] `pnpm lint` passes
- [ ] `TIER_LIMITS` matches the v3 locked table byte-for-byte
- [ ] `CREDIT_COSTS.ask_live_web === 10`
- [ ] No `daily_slots`, `trackers_max`, `canCreateTracker` references survive in `src/`
- [ ] No `slot_type === 'daily'` references survive in `src/`
- [ ] Repository pattern preserved (no direct Supabase access added)
- [ ] Actor pattern preserved (rate limit uses `Actor` context)

**Testing**

- [ ] `src/lib/tier/__tests__/limits.test.ts` updated and passing
- [ ] `src/lib/__tests__/rate-limit.test.ts` covers title-gen cases
- [ ] `src/integration/title-gen-rate-limit.test.ts` exists and passes
- [ ] All test files referencing dropped fields updated (≥10 files audited)
- [ ] `pnpm test` green; coverage ≥80% on rewritten files
- [ ] No skipped tests added without `// TODO Phase 1` comment

**Database**

- [ ] Migration applies cleanly via `supabase db reset`
- [ ] `INSERT INTO automation_slots(slot_type) VALUES ('daily')` rejected by CHECK
- [ ] `profiles.daily_slots` column removed
- [ ] `idx_automation_slots_active` recreated without slot_type predicate
- [ ] Generated types in `src/lib/db/types.ts` reflect the narrowed schema

**Inngest**

- [ ] `daily-cron.ts` and its test deleted
- [ ] `dailyCron` and `sendDailyUserEmails` removed from `src/app/api/inngest/route.ts`
- [ ] Inngest dev server boots with only: `weeklyCron`, `curatedCron`, `creditReset`, `generateBrief`, `helloWorld`
- [ ] `send-daily-user-emails.ts` carries a deferred-to-Phase-4 banner comment

**Rate Limiting**

- [ ] `TITLE_GENERATION_RATE_LIMITS` exported with correct values
- [ ] `POST /api/briefs` calls `checkRateLimit(...,'title_generation', TITLE_GENERATION_RATE_LIMITS)` before AI title gen
- [ ] Existing `checkBurstLimit` still wired (both layers in effect)
- [ ] Free user hitting 21 creates in a day receives 429 `RATE_LIMITED`

**Documentation**

- [ ] `CLAUDE.md` "Subscription Tiers" section reflects v3 locked numbers
- [ ] CLAUDE.md links to master plan
- [ ] No daily-cadence copy survives in CLAUDE.md

**Deployment**

- [ ] Migration runs in deploy env before app deploy
- [ ] Smoke test on production: `/briefs` loads, brief create works, Inngest console shows expected crons only
- [ ] Sentry/PostHog show no new error spike post-deploy
